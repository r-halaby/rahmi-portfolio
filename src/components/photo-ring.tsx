"use client";

import { animate } from "framer-motion";
import { Inter } from "next/font/google";
import Link from "next/link";
import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// The rahmi.design home ring, rebuilt with CSS 3D transforms instead of WebGL.
//
// Geometry copies the original Framer component ("CMS 3D Image Wheel"):
// a camera 2000 back and 1000 up, looking at the origin with a 44deg vertical FOV;
// cards 120x90 (radius 4) standing radially around a ring whose radius is
// 38% of the visible size. CSS `perspective` is the same pinhole projection, so
// with the scale set from the FOV the layout matches the WebGL version.
//
// Motion also matches: a 2-turn intro spin over 2s, then the ring rests; drag
// or scroll spins it and it eases to a stop. The camera drifts with the pointer.

const inter = Inter({ subsets: ["latin"], weight: "600", display: "swap" });

export type RingCard = {
  key: string;
  slug: string;
  title: string;
  client: string | null;
  src: string; // card-size image
  previewSrc: string; // large image for the hover preview
};

// --- Original component settings -------------------------------------------
const CAMERA_DISTANCE = 2000;
const CAMERA_HEIGHT = 1000;
const FOV_DEG = 44;
const PADDING = 0.12;
const CARD_W = 120;
const CARD_H = 90;
const CARD_RADIUS = 4;
const HOVER_LIFT = 60;
// The original is set to yPosition 0 but reads it as `yPosition || 100`, so the
// ring actually sits 100 units up. Keep that so it lines up with rahmi.design.
const Y_POSITION = 100;
const PARALLAX_X = 100;
const PARALLAX_Y = 200;
const INTRO_TURNS = 2;
const INTRO_SECONDS = 2;
const INTRO_EASE: [number, number, number, number] = [0.44, 0, 0.56, 1];
const MAX_CARDS = 100;

// Derived. All lengths are in CSS via --vmin (min(100vw, 100dvh)) and dvh, so the
// server render already has the final layout (no layout shift).
const CAM_DIST = Math.hypot(CAMERA_DISTANCE, CAMERA_HEIGHT);
const VISIBLE_H = 2 * CAM_DIST * Math.tan((FOV_DEG * Math.PI) / 360); // world units at the origin
const CARD_SCALE_DIVISOR = 400 * Math.SQRT2 * 2 * Math.tan((75 * Math.PI) / 360); // from the original
const RING_RADIUS_FRAC = (1 - 2 * PADDING) / 2; // of vmin
const PERSPECTIVE_DVH = (CAM_DIST / VISIBLE_H) * 100; // camera distance in dvh
const PX_PER_WORLD_DVH = 100 / VISIBLE_H; // 1 world unit in dvh

const cardLen = (n: number) => `calc(var(--vmin) * ${n / CARD_SCALE_DIVISOR})`;

/** Repeat the images so the ring stays dense, like the original's "Item Repeat". */
export function fillRing<T>(items: T[], max = MAX_CARDS): T[] {
  if (items.length === 0) return [];
  const repeat = Math.max(1, Math.floor(max / items.length));
  const out: T[] = [];
  for (let r = 0; r < repeat; r++) out.push(...items);
  return out.slice(0, max);
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// Frame-rate independent version of the original's per-frame lerp factor.
const ease = (perFrame: number, dt: number) => 1 - Math.pow(1 - perFrame, dt * 60);

export function PhotoRing({ cards: input }: { cards: RingCard[] }) {
  const cards = useMemo(() => fillRing(input), [input]);
  const count = cards.length;

  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Index into `cards`: the same image repeats round the ring, so compare by position.
  const [hoveredIndex, setHoveredIndex] = useState(-1);
  const hovered = hoveredIndex >= 0 ? cards[hoveredIndex] ?? null : null;
  const lastPointer = useRef({ x: 0, y: 0 });
  const [introDone, setIntroDone] = useState(false);

  const state = useRef({
    target: 0,
    current: 0,
    intro: 0,
    pointer: { x: 0, y: 0 },
    cam: { x: 0, y: CAMERA_HEIGHT, z: CAMERA_DISTANCE },
    down: false,
    lastX: 0,
    dragDistance: 0,
    reduced: false,
    needsFrame: true,
  });

  const writeTransform = useCallback(() => {
    const s = state.current;
    const scene = sceneRef.current;
    if (!scene) return;
    const r = Math.hypot(s.cam.x, s.cam.y, s.cam.z);
    const elevation = Math.asin(s.cam.y / r);
    const azimuth = Math.atan2(s.cam.x, s.cam.z);
    const dolly = (CAM_DIST - r) * PX_PER_WORLD_DVH;
    const rot = s.current + s.intro;
    scene.style.transform =
      `translateZ(${dolly.toFixed(3)}dvh) rotateX(${(-elevation).toFixed(5)}rad) ` +
      `rotateY(${(-azimuth).toFixed(5)}rad) rotateY(${rot.toFixed(5)}rad)`;
  }, []);

  // Animation loop: only does work while something is still moving.
  useEffect(() => {
    const s = state.current;
    s.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      let moving = s.needsFrame;
      s.needsFrame = false;

      const k = s.reduced ? 1 : ease(0.1, dt);
      if (Math.abs(s.target - s.current) > 1e-5) {
        s.current = lerp(s.current, s.target, k);
        moving = true;
      }

      const p = s.reduced ? { x: 0, y: 0 } : s.pointer;
      const goal = {
        x: -p.x * PARALLAX_X,
        y: CAMERA_HEIGHT + p.y * PARALLAX_Y,
        z: CAMERA_DISTANCE + Math.abs(p.x) * PARALLAX_X,
      };
      const kc = s.reduced ? 1 : ease(0.08, dt);
      for (const axis of ["x", "y", "z"] as const) {
        if (Math.abs(goal[axis] - s.cam[axis]) > 1e-3) {
          s.cam[axis] = lerp(s.cam[axis], goal[axis], kc);
          moving = true;
        }
      }

      if (moving) writeTransform();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [writeTransform]);

  // Intro: two turns that unwind over 2s.
  useEffect(() => {
    const s = state.current;
    if (s.reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroDone(true);
      return;
    }
    s.intro = Math.PI * 2 * INTRO_TURNS;
    writeTransform();
    const controls = animate(s.intro, 0, {
      duration: INTRO_SECONDS,
      ease: INTRO_EASE,
      onUpdate: (v) => {
        s.intro = v;
        s.needsFrame = true;
      },
      onComplete: () => setIntroDone(true),
    });
    return () => controls.stop();
  }, [writeTransform]);

  // Pointer: parallax, drag to spin, wheel to spin.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const s = state.current;

    const onMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (e.pointerType === "mouse") {
        s.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        s.pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      }
      if (s.down) {
        const dx = e.clientX - s.lastX;
        s.target += (dx / Math.max(rect.width, 1)) * Math.PI * 2;
        s.dragDistance += Math.abs(dx);
        s.lastX = e.clientX;
      }
      lastPointer.current = { x: e.clientX, y: e.clientY };
      const preview = previewRef.current;
      if (preview) positionPreview(preview, e.clientX, e.clientY);
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      s.down = true;
      s.lastX = e.clientX;
      s.dragDistance = 0;
    };
    const onUp = () => {
      s.down = false;
    };
    const onWheel = (e: WheelEvent) => {
      s.target -= e.deltaY * 0.001;
      if (e.cancelable) e.preventDefault();
    };
    // A drag should not also open the card it started on.
    const onClickCapture = (e: MouseEvent) => {
      if (s.dragDistance > 6) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("click", onClickCapture, true);
    return () => {
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("click", onClickCapture, true);
    };
  }, []);

  // Keyboard: bring the focused card to the front and show its preview beside it.
  const onCardFocus = (index: number, el: HTMLElement) => {
    const s = state.current;
    const angle = (index / count) * Math.PI * 2;
    const goal = -angle;
    // Shortest way round from where the ring is now.
    const turns = Math.round((s.target - goal) / (Math.PI * 2));
    s.target = goal + turns * Math.PI * 2;
    const r = el.getBoundingClientRect();
    lastPointer.current = { x: r.right, y: r.bottom };
    setHoveredIndex(index);
  };

  // Place the preview once it has rendered (and so has a height to flip with).
  useLayoutEffect(() => {
    const preview = previewRef.current;
    if (preview && hoveredIndex >= 0) {
      positionPreview(preview, lastPointer.current.x, lastPointer.current.y);
    }
  }, [hoveredIndex]);

  if (count === 0) {
    return <div className="h-[100dvh]" />;
  }

  // First card of each project is the one keyboard and screen-reader users reach.
  const firstOfSlug = new Set<number>();
  {
    const seen = new Set<string>();
    cards.forEach((c, i) => {
      if (!seen.has(c.slug)) {
        seen.add(c.slug);
        firstOfSlug.add(i);
      }
    });
  }

  return (
    <div
      ref={rootRef}
      className="relative h-[100dvh] w-full touch-none select-none overflow-hidden [--vmin:min(100vw,100dvh)]"
      style={{ perspective: `${PERSPECTIVE_DVH}dvh` }}
    >
      <div
        ref={sceneRef}
        className="absolute left-1/2 top-1/2 h-0 w-0 [transform-style:preserve-3d]"
        style={{
          // Before hydration: the resting camera, mid-intro position is unknown.
          transform: `rotateX(${-Math.atan2(CAMERA_HEIGHT, CAMERA_DISTANCE)}rad)`,
        }}
      >
        <ul aria-label="Projects" className="[transform-style:preserve-3d]">
          {cards.map((card, i) => {
            const angle = (i / count) * 360;
            const focusable = firstOfSlug.has(i);
            return (
              <li
                key={`${card.key}-${i}`}
                className="absolute left-0 top-0 h-0 w-0 [transform-style:preserve-3d]"
                style={{
                  transform: `translateY(-${(Y_POSITION * PX_PER_WORLD_DVH).toFixed(3)}dvh) rotateY(${angle}deg) translateZ(calc(var(--vmin) * ${RING_RADIUS_FRAC})) rotateY(90deg)`,
                }}
                aria-hidden={focusable ? undefined : true}
              >
                <Link
                  href={`/index/${card.slug}`}
                  tabIndex={focusable ? 0 : -1}
                  aria-label={card.client ? `${card.title}, ${card.client}` : card.title}
                  draggable={false}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse" && introDone) setHoveredIndex(i);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === "mouse") setHoveredIndex((h) => (h === i ? -1 : h));
                  }}
                  onFocus={(e) => {
                    // Keyboard only: a mouse click also focuses, and shouldn't spin the ring.
                    if (e.currentTarget.matches(":focus-visible")) onCardFocus(i, e.currentTarget);
                  }}
                  onBlur={() => setHoveredIndex((h) => (h === i ? -1 : h))}
                  className="group block -translate-x-1/2 -translate-y-1/2 outline-none [backface-visibility:visible]"
                  style={{ width: cardLen(CARD_W), height: cardLen(CARD_H) }}
                >
                  <span
                    className="block h-full w-full overflow-hidden bg-neutral-100 transition-transform duration-300 ease-out group-focus-visible:ring-2 group-focus-visible:ring-[#0a0a0a]"
                    style={{
                      borderRadius: cardLen(CARD_RADIUS),
                      transform:
                        hoveredIndex === i
                          ? `translateY(-${(HOVER_LIFT * PX_PER_WORLD_DVH).toFixed(3)}dvh)`
                          : undefined,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- sized Sanity CDN URL, 100 tiny cards */}
                    <img
                      src={card.src}
                      alt=""
                      width={CARD_W * 2}
                      height={CARD_H * 2}
                      decoding="async"
                      loading={i < input.length ? "eager" : "lazy"}
                      draggable={false}
                      className="pointer-events-none h-full w-full object-cover"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <Preview ref={previewRef} card={hovered} className={inter.className} />
    </div>
  );
}

// --- Hover preview ---------------------------------------------------------
// 400x300 on desktop, 320x240 from 670 to 1199px (as on rahmi.design); hidden on
// touch. Follows the cursor, flipped to stay on screen.

const PREVIEW_OFFSET = 16;

function positionPreview(el: HTMLElement, x: number, y: number) {
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  let left = x + PREVIEW_OFFSET;
  let top = y + PREVIEW_OFFSET;
  if (left + w > window.innerWidth - 8) left = x - PREVIEW_OFFSET - w;
  if (top + h > window.innerHeight - 8) top = y - PREVIEW_OFFSET - h;
  el.style.transform = `translate3d(${Math.max(8, left)}px, ${Math.max(8, top)}px, 0)`;
}

const Preview = forwardRef<HTMLDivElement, { card: RingCard | null; className: string }>(
  function Preview({ card, className }, ref) {
    // Keep the last card mounted while fading out; render a new card in the same
    // pass so the parent can measure the preview's height when placing it.
    const [last, setLast] = useState<RingCard | null>(card);
    useEffect(() => {
      if (card) setLast(card);
    }, [card]);
    const shown = card ?? last;

    return (
      <div
        ref={ref}
        aria-hidden
        className={`pointer-events-none fixed left-0 top-0 z-40 hidden w-[320px] transition-opacity duration-200 min-[670px]:block min-[1200px]:w-[400px] [@media(pointer:coarse)]:hidden ${className} ${
          card ? "opacity-100" : "opacity-0"
        }`}
      >
        {shown && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- remote preview, loaded on hover */}
            <img
              src={shown.previewSrc}
              alt=""
              className="block aspect-[400/290] w-full object-cover"
            />
            {shown.client && (
              <p className="mt-2.5 truncate text-left text-[14px] font-semibold leading-none tracking-[-0.03em] text-[#333]">
                {shown.client}
              </p>
            )}
          </>
        )}
      </div>
    );
  },
);

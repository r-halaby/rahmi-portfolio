"use client";

import { useCallback, useMemo, useState, type CSSProperties } from "react";
import {
  imageUrl,
  isVideo,
  videoSource,
  type BentoTile,
  type ProjectBento,
  type ProjectImage,
} from "@/lib/projects";

// Masonry gallery (the Sanity block is still called "bento" for data
// compatibility). Every tile keeps the aspect ratio of its upload: nothing is
// cropped. Tiles stay in Studio order, each placed in the currently shortest
// column, like Pinterest.
//
// Placement is computed in render for both breakpoints (2 columns on phones,
// the chosen count from 670px up) and handed to CSS as variables, so the
// layout is right on the server-rendered page without measuring anything:
// a column's width is derived from the container width with container query
// units, and a tile's top is (sum of 1/aspect above it) × column width plus
// one gap per tile above it.
//
// Image ratios come from Sanity's asset metadata (adjusted for any crop set in
// Studio). Sanity doesn't store video dimensions, so videos start as 16:9 and
// snap to their real ratio once their metadata loads.

const GAP_PX = 10;
const MOBILE_COLUMNS = 2;
const VIDEO_FALLBACK_ASPECT = 16 / 9;
const IMAGE_FALLBACK_ASPECT = 4 / 3;

// Static class map so Tailwind can see every class it needs to generate.
const COLS_CLASS: Record<number, string> = {
  2: "[--cols:2]",
  3: "[--cols:2] min-[670px]:[--cols:3]",
  4: "[--cols:2] min-[670px]:[--cols:4]",
};

/** Width ÷ height of the image as served (Sanity applies the crop). */
function imageAspect(image: ProjectImage): number | null {
  const d = image.dimensions;
  if (!d?.width || !d?.height) return null;
  const c = image.crop;
  const w = d.width * (1 - (c?.left ?? 0) - (c?.right ?? 0));
  const h = d.height * (1 - (c?.top ?? 0) - (c?.bottom ?? 0));
  return w > 0 && h > 0 ? w / h : null;
}

type Slot = { col: number; units: number; above: number };

/**
 * Shortest-column placement. Heights are in column widths (1/aspect per tile);
 * `gapShare` is the gap as a share of a typical column width, so the gaps
 * count when comparing columns.
 */
function place(aspects: number[], columns: number, gapShare: number) {
  const units = new Array<number>(columns).fill(0);
  const counts = new Array<number>(columns).fill(0);
  const slots: Slot[] = aspects.map((aspect) => {
    let col = 0;
    for (let c = 1; c < columns; c++) {
      if (units[c] + counts[c] * gapShare < units[col] + counts[col] * gapShare - 1e-9) col = c;
    }
    const slot = { col, units: units[col], above: counts[col] };
    units[col] += 1 / aspect;
    counts[col] += 1;
    return slot;
  });
  // Container height = the tallest column; let CSS pick it at the real width.
  const heights = units
    .map((u, c) => (counts[c] ? `calc(var(--cw) * ${u} + ${(counts[c] - 1) * GAP_PX}px)` : null))
    .filter(Boolean);
  const height = heights.length ? `max(${heights.join(", ")})` : "0px";
  return { slots, height };
}

function Tile({
  tile,
  aspect,
  columns,
  onVideoAspect,
}: {
  tile: BentoTile;
  aspect: number;
  columns: number;
  onVideoAspect: (key: string, aspect: number) => void;
}) {
  const fill = "block h-full w-full object-cover";

  if (isVideo(tile)) {
    const src = videoSource(tile);
    if (!src) return null;
    return (
      <video
        className={fill}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={tile.caption ?? undefined}
        onLoadedMetadata={(e) => {
          const { videoWidth, videoHeight } = e.currentTarget;
          if (videoWidth && videoHeight) onVideoAspect(tile._key, videoWidth / videoHeight);
        }}
      >
        <source src={src.url} type={src.mimeType} />
      </video>
    );
  }

  // 2400px covers a full-width gallery on retina; never go below 800px.
  const width = Math.max(800, Math.ceil(2400 / columns));
  const src = imageUrl(tile, width);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN, sized via URL
    <img
      src={src}
      alt={tile.alt ?? ""}
      width={width}
      height={Math.round(width / aspect)}
      loading="lazy"
      decoding="async"
      className={fill}
    />
  );
}

export function BentoGallery({ value }: { value: ProjectBento }) {
  const columns = [2, 3, 4].includes(value.columns ?? 0) ? (value.columns as number) : 3;
  const [videoAspects, setVideoAspects] = useState<Record<string, number>>({});

  const onVideoAspect = useCallback((key: string, aspect: number) => {
    setVideoAspects((prev) =>
      Math.abs((prev[key] ?? 0) - aspect) < 1e-3 ? prev : { ...prev, [key]: aspect },
    );
  }, []);

  const tiles = useMemo(
    () =>
      (value.items ?? []).filter((tile) =>
        isVideo(tile) ? Boolean(videoSource(tile)) : Boolean(tile.asset),
      ),
    [value.items],
  );

  const aspects = tiles.map((tile) =>
    isVideo(tile)
      ? videoAspects[tile._key] ?? VIDEO_FALLBACK_ASPECT
      : imageAspect(tile) ?? IMAGE_FALLBACK_ASPECT,
  );
  const aspectKey = aspects.join(",");

  const { mobile, desktop } = useMemo(() => {
    const list = aspectKey ? aspectKey.split(",").map(Number) : [];
    // Typical column widths: ~170px on a phone, ~250–400px on desktop.
    return {
      mobile: place(list, MOBILE_COLUMNS, GAP_PX / 170),
      desktop: place(list, columns, GAP_PX / (1000 / columns)),
    };
  }, [aspectKey, columns]);

  if (!tiles.length) return null;

  return (
    <div className="w-full [container-type:inline-size]">
      <div
        className={`relative ${COLS_CLASS[columns]} h-[var(--h-m)] min-[670px]:h-[var(--h-d)]`}
        style={
          {
            "--cw": `calc((100cqw - (var(--cols) - 1) * ${GAP_PX}px) / var(--cols))`,
            "--h-m": mobile.height,
            "--h-d": desktop.height,
          } as CSSProperties
        }
      >
        {tiles.map((tile, i) => {
          const m = mobile.slots[i];
          const d = desktop.slots[i];
          return (
            <div
              key={tile._key}
              className="absolute overflow-hidden [--c:var(--c-m)] [--k:var(--k-m)] [--u:var(--u-m)] min-[670px]:[--c:var(--c-d)] min-[670px]:[--k:var(--k-d)] min-[670px]:[--u:var(--u-d)]"
              style={
                {
                  "--c-m": m.col,
                  "--u-m": m.units,
                  "--k-m": m.above,
                  "--c-d": d.col,
                  "--u-d": d.units,
                  "--k-d": d.above,
                  width: "var(--cw)",
                  height: `calc(var(--cw) / ${aspects[i]})`,
                  left: `calc(var(--c) * (var(--cw) + ${GAP_PX}px))`,
                  top: `calc(var(--u) * var(--cw) + var(--k) * ${GAP_PX}px)`,
                } as CSSProperties
              }
            >
              <Tile tile={tile} aspect={aspects[i]} columns={columns} onVideoAspect={onVideoAspect} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

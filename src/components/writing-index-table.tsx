"use client";

import { useEffect, useRef, useState } from "react";

// The /writing list, laid out like the /index table (see project-index-table.tsx):
// 16px Arial, rule above a header row, 40px rows with a hairline under each,
// rows dimmed until hover, and a 320x180 thumbnail that follows the cursor.
// Colors come from the site theme instead of the fixed rahmi.design greys.

export type WritingRow = {
  _id: string;
  title: string;
  publication: string;
  category: string | null;
  date: string | null; // already formatted
  url: string;
  imageUrl: string | null;
};

const GRID =
  "grid grid-cols-[0.5fr_1.2fr_minmax(0,3fr)_2fr] gap-x-2 min-[670px]:grid-cols-[0.5fr_1.2fr_minmax(0,7.7fr)_2fr_1fr]";
const TEXT = "font-[Arial,sans-serif] text-base leading-6 tracking-[-0.02em]";
const DIM =
  "opacity-50 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100";

export function WritingIndexTable({ rows }: { rows: WritingRow[] }) {
  const [hovered, setHovered] = useState<WritingRow | null>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = thumbRef.current;
      if (!el || e.pointerType !== "mouse") return;
      let x = e.clientX + 16;
      let y = e.clientY + 16;
      if (x + el.offsetWidth > window.innerWidth - 8) x = e.clientX - 16 - el.offsetWidth;
      if (y + el.offsetHeight > window.innerHeight - 8) y = e.clientY - 16 - el.offsetHeight;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div className={`${TEXT} text-ink`}>
      <div className={`${GRID} items-center border-t border-ink pb-2 pt-[7px]`}>
        <span>No.</span>
        <span>Date</span>
        <span>Title</span>
        <span>Publication</span>
        <span className="hidden text-right min-[670px]:block">Category</span>
      </div>

      {rows.length > 0 ? (
        <ol className="mt-10" aria-label="Articles">
          {rows.map((row, i) => (
            <li key={row._id}>
              <a
                href={row.url}
                target="_blank"
                rel="noreferrer"
                onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(row)}
                onPointerLeave={() => setHovered((h) => (h === row ? null : h))}
                className={`${GRID} group border-b border-hairline pb-[7px] pt-2 focus-visible:outline-none`}
              >
                <span className={DIM}>{i + 1}</span>
                <span className={`${DIM} whitespace-nowrap`}>{row.date ?? "—"}</span>
                <span className={`${DIM} truncate`}>{row.title}</span>
                <span className={`${DIM} truncate`}>{row.publication}</span>
                <span className={`${DIM} hidden truncate text-right min-[670px]:block`}>
                  {row.category ?? ""}
                </span>
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-10 border-b border-hairline pb-[7px] pt-2 opacity-50">
          No writing yet.
        </div>
      )}

      <div
        ref={thumbRef}
        aria-hidden
        className={`pointer-events-none fixed left-0 top-0 z-40 aspect-video w-[320px] transition-opacity duration-150 [@media(pointer:coarse)]:hidden ${
          hovered?.imageUrl ? "opacity-100" : "opacity-0"
        }`}
      >
        {hovered?.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- remote article image
          <img src={hovered.imageUrl} alt="" className="h-full w-full object-cover" />
        )}
      </div>
    </div>
  );
}

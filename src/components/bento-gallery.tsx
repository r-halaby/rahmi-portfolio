import type { CSSProperties } from "react";
import {
  imageUrl,
  isVideo,
  videoSource,
  type BentoRowShape,
  type BentoTile,
  type ProjectBento,
  type ProjectImage,
} from "@/lib/projects";

// Bento gallery: a grid of tiles where each spans 1–4 columns and 1–3 rows.
// Row height is a fixed share of one column's width (container query units),
// so tiles keep their shape at any width. `grid-flow-dense` back-fills gaps
// left by big tiles. Phones always get 2 columns; spans are capped to fit.

const GAP_PX = 10;

const ROW_RATIO: Record<BentoRowShape, number> = {
  square: 1,
  "4:3": 3 / 4,
  "16:9": 9 / 16,
  "3:4": 4 / 3,
};

// Static class maps so Tailwind can see every class it needs to generate.
const COLS_CLASS: Record<number, string> = {
  2: "[--cols:2]",
  3: "[--cols:2] min-[670px]:[--cols:3]",
  4: "[--cols:2] min-[670px]:[--cols:4]",
};
const MOBILE_COL_SPAN: Record<number, string> = { 1: "col-span-1", 2: "col-span-2" };
const DESKTOP_COL_SPAN: Record<number, string> = {
  1: "min-[670px]:col-span-1",
  2: "min-[670px]:col-span-2",
  3: "min-[670px]:col-span-3",
  4: "min-[670px]:col-span-4",
};
const ROW_SPAN: Record<number, string> = { 1: "row-span-1", 2: "row-span-2", 3: "row-span-3" };

const clamp = (n: number | null | undefined, max: number) =>
  Math.min(Math.max(Math.round(n ?? 1), 1), max);

/** object-position from the image's hotspot, adjusted for any crop. */
function hotspotPosition(image: ProjectImage): string | undefined {
  const h = image.hotspot;
  if (!h) return undefined;
  const c = image.crop ?? { left: 0, right: 0, top: 0, bottom: 0 };
  const w = 1 - (c.left ?? 0) - (c.right ?? 0);
  const v = 1 - (c.top ?? 0) - (c.bottom ?? 0);
  const x = w > 0 ? (h.x - (c.left ?? 0)) / w : 0.5;
  const y = v > 0 ? (h.y - (c.top ?? 0)) / v : 0.5;
  const pct = (n: number) => `${Math.round(Math.min(Math.max(n, 0), 1) * 100)}%`;
  return `${pct(x)} ${pct(y)}`;
}

function Tile({ tile, columns }: { tile: BentoTile; columns: number }) {
  const colSpan = clamp(tile.colSpan, columns);
  const rowSpan = clamp(tile.rowSpan, 3);
  const cell = `${MOBILE_COL_SPAN[Math.min(colSpan, 2)]} ${DESKTOP_COL_SPAN[colSpan]} ${ROW_SPAN[rowSpan]} overflow-hidden`;
  const fill = "block h-full w-full object-cover";

  if (isVideo(tile)) {
    const src = videoSource(tile);
    if (!src) return null;
    return (
      <div className={cell}>
        <video
          className={fill}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={tile.caption ?? undefined}
        >
          <source src={src.url} type={src.mimeType} />
        </video>
      </div>
    );
  }

  // Wide tiles get a bigger source image; 2400px covers a full-width tile on retina.
  const src = imageUrl(tile, Math.max(800, Math.ceil((2400 * colSpan) / columns)));
  if (!src) return null;
  return (
    <div className={cell}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Sanity CDN, sized via URL */}
      <img
        src={src}
        alt={tile.alt ?? ""}
        loading="lazy"
        decoding="async"
        className={fill}
        style={{ objectPosition: hotspotPosition(tile) }}
      />
    </div>
  );
}

export function BentoGallery({ value }: { value: ProjectBento }) {
  const tiles = value.items ?? [];
  if (!tiles.length) return null;
  const columns = [2, 3, 4].includes(value.columns ?? 0) ? (value.columns as number) : 3;
  const ratio = ROW_RATIO[value.rowShape ?? "4:3"] ?? ROW_RATIO["4:3"];

  return (
    <div className="w-full [container-type:inline-size]">
      <div
        className={`grid grid-flow-row-dense ${COLS_CLASS[columns]}`}
        style={
          {
            "--row-ratio": ratio,
            gap: GAP_PX,
            gridTemplateColumns: "repeat(var(--cols), minmax(0, 1fr))",
            gridAutoRows: `calc((100cqw - (var(--cols) - 1) * ${GAP_PX}px) / var(--cols) * var(--row-ratio))`,
          } as CSSProperties
        }
      >
        {tiles.map((tile) => (
          <Tile key={tile._key} tile={tile} columns={columns} />
        ))}
      </div>
    </div>
  );
}

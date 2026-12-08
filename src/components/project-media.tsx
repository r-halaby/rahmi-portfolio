import type { CSSProperties, ReactNode } from "react";
import {
  imageUrl,
  isVideo,
  videoSource,
  type MediaAlign,
  type MediaSize,
  type ProjectMedia,
} from "@/lib/projects";

// One gallery or inline item. Videos autoplay muted and loop, as on rahmi.design.
export function ProjectMediaItem({
  item,
  width = 2000,
  className = "",
  priority = false,
}: {
  item: ProjectMedia;
  width?: number;
  className?: string;
  priority?: boolean;
}) {
  const box = "h-auto w-full";

  if (isVideo(item)) {
    const src = videoSource(item);
    if (!src) return null;
    return (
      <video
        className={`${box} ${className}`}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={item.caption ?? undefined}
      >
        <source src={src.url} type={src.mimeType} />
      </video>
    );
  }

  const src = imageUrl(item, width);
  if (!src) return null;
  const dims = item.dimensions;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN, sized via URL
    <img
      src={src}
      alt={item.alt ?? ""}
      width={dims?.width}
      height={dims?.height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`${box} ${className}`}
    />
  );
}

// Size presets, as a share of the column. Below 670px every sized item is
// full width, since a ⅓-width image on a phone is too small to read.
const SIZE_WIDTH: Record<Exclude<MediaSize, "auto">, string> = {
  small: "33.333%",
  medium: "50%",
  large: "75%",
  full: "100%",
};

const ALIGN_CLASS: Record<MediaAlign, string> = {
  left: "",
  center: "mx-auto",
  right: "ml-auto",
};

/**
 * Wraps one image or video at its chosen Size and Alignment. With no size (or
 * "auto") it renders `children` untouched, so older content looks the same.
 */
export function SizedMedia({
  item,
  children,
}: {
  item: { size?: MediaSize | null; align?: MediaAlign | null };
  children: ReactNode;
}) {
  const size = item.size ?? "auto";
  if (size === "auto") return <>{children}</>;
  const align = size === "full" ? "left" : (item.align ?? "left");
  return (
    <div
      className={`w-full min-[670px]:w-[var(--media-w)] ${ALIGN_CLASS[align]}`}
      style={{ "--media-w": SIZE_WIDTH[size] } as CSSProperties}
    >
      {/* Sized items fill their box rather than keeping the half-pixel-width cap. */}
      <div className="[&_img]:!max-w-full">{children}</div>
    </div>
  );
}

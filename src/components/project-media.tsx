import { imageUrl, isVideo, videoSource, type ProjectMedia } from "@/lib/projects";

// One gallery or inline item. Videos autoplay muted and loop, as on rahmi.design.
export function ProjectMediaItem({
  item,
  width = 2000,
  cover16x9 = false,
  className = "",
  priority = false,
}: {
  item: ProjectMedia;
  width?: number;
  /** Crop to 16:9 (the first gallery item on rahmi.design). Otherwise natural shape. */
  cover16x9?: boolean;
  className?: string;
  priority?: boolean;
}) {
  const box = cover16x9 ? "aspect-video w-full object-cover" : "h-auto w-full";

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

  const src = cover16x9
    ? imageUrl(item, width, Math.round((width * 9) / 16))
    : imageUrl(item, width);
  if (!src) return null;
  const dims = item.dimensions;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN, sized via URL
    <img
      src={src}
      alt={item.alt ?? ""}
      width={cover16x9 ? 16 : dims?.width}
      height={cover16x9 ? 9 : dims?.height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`${box} ${className}`}
    />
  );
}

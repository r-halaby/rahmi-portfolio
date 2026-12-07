import { imageUrl, isVideo, videoSource, type ProjectMedia } from "@/lib/projects";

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

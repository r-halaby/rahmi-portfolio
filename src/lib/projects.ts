import type { PortableTextBlock } from "@portabletext/react";
import type { Image } from "sanity";
import { urlFor } from "@/sanity/image";

// Shapes returned by the project queries in src/sanity/queries.ts.

import type { ProjectCategory } from "./project-categories";

export { PROJECT_CATEGORIES, type ProjectCategory } from "./project-categories";

export type ProjectImage = Image & {
  _key: string;
  _type: "image";
  alt?: string | null;
  caption?: string | null;
  dimensions?: { width: number; height: number; aspectRatio: number } | null;
};

export type ProjectVideo = {
  _key: string;
  _type: "video";
  caption?: string | null;
  file: { asset: { url: string; mimeType: string } | null } | null;
};

export type ProjectMedia = ProjectImage | ProjectVideo;

export type ProjectYouTube = { _key: string; _type: "youtube"; url: string };

/** Portable Text with inline image, video and YouTube blocks. */
export type ProjectRichText = (PortableTextBlock | ProjectMedia | ProjectYouTube)[];

export type ProjectLink = { title: string; slug: string; thumbnail: Image | null };

export type ProjectIndexItem = {
  _id: string;
  title: string;
  slug: string;
  year: number | null;
  client: string | null;
  category: ProjectCategory | null;
  thumbnail: Image | null;
  order: number | null;
};

export type Project = {
  _id: string;
  title: string;
  slug: string;
  thumbnail: Image | null;
  summary: ProjectRichText | null;
  contributors: string[] | null;
  year: number | null;
  category: ProjectCategory | null;
  client: string | null;
  gallery: ProjectMedia[] | null;
  description: ProjectRichText | null;
  impact: ProjectRichText | null;
  seoDescription: string | null;
  order: number | null;
  previous: ProjectLink | null;
  next: ProjectLink | null;
};

export type RingProject = {
  _id: string;
  title: string;
  slug: string;
  client: string | null;
  thumbnail: Image | null;
  images: ProjectImage[] | null;
};

export const projectPath = (slug: string) => `/index/${slug}`;

export const isVideo = (item: ProjectMedia): item is ProjectVideo =>
  item._type === "video";

export const isImage = (item: ProjectMedia): item is ProjectImage =>
  item._type === "image";

/** URL for a Sanity image, respecting hotspot/crop. Null if no asset. */
export function imageUrl(
  image: Image | null | undefined,
  width = 1600,
  height?: number,
): string | null {
  if (!image?.asset) return null;
  let b = urlFor(image).width(width).auto("format").quality(80);
  if (height) b = b.height(height).fit("crop");
  return b.url();
}

/** Direct file URL and MIME type for a video item. Null if not uploaded. */
export function videoSource(
  item: ProjectVideo,
): { url: string; mimeType: string } | null {
  return item.file?.asset ?? null;
}

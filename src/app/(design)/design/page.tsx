import type { Metadata } from "next";
import { PhotoRing, type RingCard } from "@/components/photo-ring";
import { imageUrl, type RingProject } from "@/lib/projects";
import { client } from "@/sanity/client";
import { ringImagesQuery } from "@/sanity/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Rahmi Halaby",
  description:
    "Rahmi Halaby is a designer and creative entrepreneur building smarter systems for creative work.",
};

/** Each Live project's thumbnail, then its gallery images. */
function toCards(projects: RingProject[]): RingCard[] {
  const cards: RingCard[] = [];
  for (const p of projects) {
    if (!p.slug) continue;
    const images = [p.thumbnail, ...(p.images ?? [])];
    images.forEach((image, i) => {
      // Cards render at ~120x90 CSS px; 2x for retina. Preview is 400x290.
      const src = imageUrl(image, 240, 180);
      const previewSrc = imageUrl(image, 800, 580);
      if (!src || !previewSrc) return;
      cards.push({
        key: `${p._id}-${i}`,
        slug: p.slug,
        title: p.title,
        client: p.client,
        src,
        previewSrc,
      });
    });
  }
  return cards;
}

export default async function DesignPage() {
  const projects = await client.fetch<RingProject[]>(ringImagesQuery);
  return (
    <main>
      <h1 className="sr-only">Rahmi Halaby: selected work</h1>
      <PhotoRing cards={toCards(projects ?? [])} />
    </main>
  );
}

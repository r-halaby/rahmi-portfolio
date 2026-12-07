import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ProjectIndexTable,
  ProjectIndexTableStatic,
  type IndexRow,
} from "@/components/project-index-table";
import { imageUrl, PROJECT_CATEGORIES, type ProjectIndexItem } from "@/lib/projects";
import { client } from "@/sanity/client";
import { projectsIndexQuery } from "@/sanity/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Index",
};

export default async function IndexPage() {
  const projects = (await client.fetch<ProjectIndexItem[]>(projectsIndexQuery)) ?? [];

  const rows: IndexRow[] = projects
    .filter((p) => p.slug)
    .map((p) => ({
      _id: p._id,
      slug: p.slug,
      title: p.title,
      year: p.year,
      client: p.client,
      category: p.category,
      // Hover thumbnail is 320x240; 2x for retina.
      thumbSrc: imageUrl(p.thumbnail, 640, 480),
    }));

  // Filter options come from the data: years oldest first (as on rahmi.design),
  // categories in the schema's order.
  const years = Array.from(
    new Set(rows.map((r) => r.year).filter((y): y is number => y != null)),
  ).sort((a, b) => a - b);
  const present = new Set<string | null>(rows.map((r) => r.category));
  const categories = PROJECT_CATEGORIES.filter((c) => present.has(c));

  const props = { rows, years, categories };

  return (
    <main className="px-4 pb-24 pt-[92px] min-[670px]:px-10 min-[670px]:pt-[108px]">
      <h1 className="sr-only">Index</h1>
      {/* The filters live in the URL; until it is read on the client, show the full list. */}
      <Suspense fallback={<ProjectIndexTableStatic {...props} />}>
        <ProjectIndexTable {...props} />
      </Suspense>
    </main>
  );
}

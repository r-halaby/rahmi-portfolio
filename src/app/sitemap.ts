import type { MetadataRoute } from "next";
import { projectPath } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";
import { client } from "@/sanity/client";
import { projectSitemapQuery } from "@/sanity/queries";

export const revalidate = 3600;

type SitemapProject = { slug: string; _updatedAt: string };

// Existing top-level pages, plus the rahmi.design pages and every Live project.
const STATIC_PATHS = [
  "/",
  "/work",
  "/writing",
  "/photography",
  "/reference",
  "/futures",
  "/wish",
  "/garden3d",
  "/design",
  "/index",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects =
    (await client.fetch<SitemapProject[]>(projectSitemapQuery)) ?? [];

  return [
    ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}` })),
    ...projects.map((p) => ({
      url: `${SITE_URL}${projectPath(p.slug)}`,
      lastModified: p._updatedAt,
    })),
  ];
}

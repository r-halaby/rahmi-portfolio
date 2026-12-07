import { toPlainText } from "@portabletext/react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectPageView } from "@/components/project-page-view";
import { imageUrl, projectPath, type Project } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";
import { client } from "@/sanity/client";
import { projectBySlugQuery, projectSlugsQuery } from "@/sanity/queries";

export const revalidate = 60;

type Params = { params: { slug: string } };

const getProject = (slug: string) =>
  client.fetch<Project | null>(projectBySlugQuery, { slug });

export async function generateStaticParams() {
  const slugs = (await client.fetch<string[]>(projectSlugsQuery)) ?? [];
  return slugs.map((slug) => ({ slug }));
}

/** First sentence of the Summary, for when there is no SEO Description. */
function firstSentence(project: Project): string | undefined {
  const blocks = (project.summary ?? []).filter(
    (b) => (b as { _type: string })._type === "block",
  );
  const text = toPlainText(blocks as never).replace(/\s+/g, " ").trim();
  if (!text) return undefined;
  const match = text.match(/^.{20,}?[.!?](?=\s|$)/); // skip "Dr."-style stops
  return (match ? match[0] : text).slice(0, 300);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const project = await getProject(params.slug);
  if (!project) return {};
  const title = `${project.title} — Rahmi Halaby`;
  const description = project.seoDescription?.trim() || firstSentence(project);
  const image = imageUrl(project.thumbnail, 1200, 630);
  const url = `${SITE_URL}${projectPath(project.slug)}`;
  const images = image ? [{ url: image, width: 1200, height: 630, alt: project.title }] : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", url, title, description, siteName: "Rahmi Halaby", images },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export default async function ProjectPage({ params }: Params) {
  const project = await getProject(params.slug);
  if (!project) notFound();
  return <ProjectPageView project={project} />;
}

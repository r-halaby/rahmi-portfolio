import Link from "next/link";
import { NextProjectCard } from "@/components/next-project-card";
import { BentoGallery } from "@/components/bento-gallery";
import { ProjectMediaItem, SizedMedia } from "@/components/project-media";
import { ProjectRichText } from "@/components/project-rich-text";
import { imageUrl, isBento, projectPath, type Project } from "@/lib/projects";

function Banner({ project }: { project: Project }) {
  const src = imageUrl(project.thumbnail, 2672, 1503);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN, sized via URL
    <img
      src={src}
      alt=""
      width={16}
      height={9}
      loading="eager"
      decoding="async"
      className="aspect-video h-auto w-full object-cover"
    />
  );
}

// Layout measured from rahmi.design/index/for-philly-by-philly (1416px wide):
//   top section 260px down: Summary in a 400px left column; meta block from the
//   centre (+5px): title, then "Client." / "Category." / "Contributors." with
//   labels at least 80px (widened to fit "Contributors."), 20px gap, 4px between rows; 16px Arial, -0.02em, 24px leading.
//   Then, 62px below, the Thumbnail as a full-width 16:9 banner; 28px gaps
//   to the Description (with its inline media) and the Gallery (items at
//   natural size, 32px apart); 60px to Impact; then the full-screen
//   next-project card. Same order as the rahmi.design (Framer) template.

const TEXT = "font-[Arial,sans-serif] text-base leading-6 tracking-[-0.02em] text-[#0a0a0a]";

export function ProjectPageView({ project }: { project: Project }) {
  const gallery = project.gallery ?? [];
  const contributors = (project.contributors ?? []).filter(Boolean);
  const next = project.next;

  return (
    <main className={TEXT}>
      <article className="px-4 min-[670px]:px-10">
        {/* Summary + meta */}
        <div className="grid gap-y-10 pt-[120px] min-[670px]:grid-cols-2 min-[670px]:gap-x-[10px] min-[670px]:pt-[260px]">
          <div className="max-w-[400px] min-[670px]:order-1">
            <ProjectRichText value={project.summary} />
          </div>
          <div className="-order-1 min-[670px]:order-2">
            <h1>{project.title}</h1>
            <dl className="mt-1 grid grid-cols-[minmax(80px,max-content)_minmax(0,1fr)] items-start gap-x-[20px] gap-y-1">
              {project.client && (
                <>
                  <dt>Client.</dt>
                  <dd>{project.client}</dd>
                </>
              )}
              {project.category && (
                <>
                  <dt>Category.</dt>
                  <dd>{project.category}</dd>
                </>
              )}
              {contributors.length > 0 && (
                <>
                  <dt className="whitespace-nowrap">Contributors.</dt>
                  <dd>
                    <ul>
                      {contributors.map((name, i) => (
                        <li key={`${name}-${i}`}>{name}</li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}
            </dl>
          </div>
        </div>

        {/* Banner, Description, Gallery, Impact */}
        <div className="mt-[62px] flex flex-col gap-7">
          <Banner project={project} />
          {project.description?.length ? (
            <div>
              <ProjectRichText value={project.description} />
            </div>
          ) : null}
          {gallery.length > 0 && (
            <div className="flex flex-col gap-8">
              {gallery.map((item) =>
                isBento(item) ? (
                  <BentoGallery key={item._key} value={item} />
                ) : (
                  <SizedMedia key={item._key} item={item}>
                    <ProjectMediaItem item={item} />
                  </SizedMedia>
                ),
              )}
            </div>
          )}
        </div>
        {project.impact?.length ? (
          <div className="mt-[60px]">
            <ProjectRichText value={project.impact} />
          </div>
        ) : null}

        {/* Previous / next */}
        {(project.previous || next) && (
          <nav
            aria-label="More projects"
            className="mt-[60px] flex justify-between gap-6 border-t border-[#a3a3a3] pt-2"
          >
            {project.previous ? (
              <Link href={projectPath(project.previous.slug)} className="group min-w-0">
                <span className="text-[#a3a3a3]">Previous. </span>
                <span className="group-hover:underline group-hover:underline-offset-4">
                  {project.previous.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={projectPath(next.slug)} className="group min-w-0 text-right">
                <span className="text-[#a3a3a3]">Next. </span>
                <span className="group-hover:underline group-hover:underline-offset-4">
                  {next.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </article>

      {next ? (
        // rahmi.design leaves 441px between Impact and the card; the links row above takes 93.
        <div className="mt-[348px] pb-2">
          <NextProjectCard
            href={projectPath(next.slug)}
            title={next.title}
            imageSrc={imageUrl(next.thumbnail, 2400)}
          />
        </div>
      ) : (
        <div className="h-24" />
      )}
    </main>
  );
}

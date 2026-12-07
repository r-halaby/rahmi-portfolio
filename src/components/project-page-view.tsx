import Link from "next/link";
import { NextProjectCard } from "@/components/next-project-card";
import { ProjectMediaItem } from "@/components/project-media";
import { ProjectRichText } from "@/components/project-rich-text";
import { imageUrl, projectPath, type Project } from "@/lib/projects";

// Layout measured from rahmi.design/index/for-philly-by-philly (1416px wide):
//   top section 260px down: Summary in a 400px left column; meta block from the
//   centre (+5px): title, then "Client." / "Category." / "Contributors." with
//   80px labels, 10px gap, 4px between rows; 16px Arial, -0.02em, 24px leading.
//   Then first gallery item full width at 16:9, Description, the rest of the
//   gallery at natural size, Impact, and the full-screen next-project card.

const TEXT = "font-[Arial,sans-serif] text-base leading-6 tracking-[-0.02em] text-[#0a0a0a]";

export function ProjectPageView({ project }: { project: Project }) {
  const [lead, ...rest] = project.gallery ?? [];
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
            <dl className="mt-1 grid grid-cols-[80px_minmax(0,1fr)] items-center gap-x-[10px] gap-y-1">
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
                  <dd className="pl-[7px]">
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

        {/* Gallery lead, Description, rest of the gallery, Impact */}
        <div className="mt-[62px] flex flex-col gap-7">
          {lead && <ProjectMediaItem item={lead} cover16x9 priority />}
          {project.description?.length ? (
            <div>
              <ProjectRichText value={project.description} />
            </div>
          ) : null}
          {rest.map((item) => (
            <ProjectMediaItem key={item._key} item={item} />
          ))}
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

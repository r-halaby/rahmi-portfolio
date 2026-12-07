import { PortableText, type PortableTextComponents } from "@portabletext/react";
import type { ProjectMedia, ProjectRichText } from "@/lib/projects";
import { ProjectMediaItem } from "./project-media";

// Paragraphs follow each other with no extra space, as on rahmi.design.
const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
  },
  marks: {
    link: ({ value, children }) => {
      const href: string = value?.href ?? "#";
      const external = /^https?:\/\//.test(href);
      return (
        <a
          href={href}
          className="underline underline-offset-4"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {children}
        </a>
      );
    },
  },
  types: {
    image: ({ value }) => <ProjectMediaItem item={value as ProjectMedia} width={800} priority />,
    video: ({ value }) => <ProjectMediaItem item={value as ProjectMedia} />,
  },
};

export function ProjectRichText({ value }: { value: ProjectRichText | null | undefined }) {
  if (!value?.length) return null;
  return <PortableText value={value as never} components={components} />;
}

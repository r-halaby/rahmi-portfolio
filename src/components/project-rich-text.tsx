import { PortableText, type PortableTextComponents } from "@portabletext/react";
import type { PortableTextBlock } from "@portabletext/react";
import type { ReactNode } from "react";
import {
  imageUrl,
  type ProjectBento,
  type ProjectImage,
  type ProjectRichText,
  type ProjectVideo,
  type ProjectYouTube,
} from "@/lib/projects";
import { BentoGallery } from "./bento-gallery";
import { ProjectMediaItem, SizedMedia, wrapsText } from "./project-media";

// Rendering rules measured from rahmi.design (Framer rich text):
//   paragraphs follow each other with no extra space; an empty paragraph is a
//   24px blank line; h6 is body text with 40px above it; inline images show at
//   half their pixel width (Framer's retina sizing), capped at the column;
//   videos and YouTube embeds fill the column. An image/video with a Size set
//   (Small/Medium/Large/Full) uses that share of the column instead; a Masonry
//   gallery block renders as a masonry grid (see bento-gallery.tsx). With "Wrap text"
//   on, a Small/Medium/Large left/right image floats and the paragraphs after
//   it flow around it; any other media clears below the float. The whole
//   field is a flow-root so a float never spills into the next section.

const isEmptyBlock = (block: PortableTextBlock) =>
  (block.children ?? []).every(
    (child) => typeof (child as { text?: unknown }).text !== "string" || !(child as { text: string }).text,
  );

function InlineImage({ value }: { value: ProjectImage }) {
  const dims = value.dimensions;
  const src = imageUrl(value, dims ? Math.min(dims.width, 2800) : 2000);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN, sized via URL
    <img
      src={src}
      alt={value.alt ?? ""}
      width={dims?.width}
      height={dims?.height}
      loading="lazy"
      decoding="async"
      className="block h-auto w-full"
      style={dims ? { maxWidth: dims.width / 2 } : undefined}
    />
  );
}

/** The video id from a watch, youtu.be, live, shorts or embed URL. */
export function youTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (!/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) return null;
    const v = u.searchParams.get("v");
    if (v) return v;
    const m = u.pathname.match(/^\/(?:live|shorts|embed)\/([^/?#]+)/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

function YouTubeEmbed({ value }: { value: ProjectYouTube }) {
  const id = value.url ? youTubeId(value.url) : null;
  if (!id) return null;
  return (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`}
      title="YouTube video"
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className="block aspect-video w-full border-0"
    />
  );
}

/** Media that doesn't wrap text starts below any float above it. */
function ClearUnlessWrapped({
  item,
  children,
}: {
  item: ProjectImage | ProjectVideo;
  children: ReactNode;
}) {
  if (wrapsText(item)) return <>{children}</>;
  return <div className="clear-both">{children}</div>;
}

const components: PortableTextComponents = {
  block: {
    normal: ({ children, value }) =>
      isEmptyBlock(value) ? (
        <p>
          <br />
        </p>
      ) : (
        <p className="whitespace-pre-line">{children}</p>
      ),
    h6: ({ children }) => <h6 className="mt-10 whitespace-pre-line">{children}</h6>,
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
    image: ({ value }) => (
      <ClearUnlessWrapped item={value as ProjectImage}>
        <SizedMedia item={value as ProjectImage} allowWrap>
          <InlineImage value={value as ProjectImage} />
        </SizedMedia>
      </ClearUnlessWrapped>
    ),
    video: ({ value }) => (
      <ClearUnlessWrapped item={value as ProjectVideo}>
        <SizedMedia item={value as ProjectVideo} allowWrap>
          <ProjectMediaItem item={value as ProjectVideo} />
        </SizedMedia>
      </ClearUnlessWrapped>
    ),
    bento: ({ value }) => (
      <div className="clear-both">
        <BentoGallery value={value as ProjectBento} />
      </div>
    ),
    youtube: ({ value }) => (
      <div className="clear-both">
        <YouTubeEmbed value={value as ProjectYouTube} />
      </div>
    ),
  },
};

export function ProjectRichText({ value }: { value: ProjectRichText | null | undefined }) {
  if (!value?.length) return null;
  return (
    <div className="flow-root">
      <PortableText value={value as never} components={components} />
    </div>
  );
}

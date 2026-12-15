import { defineArrayMember, defineField, defineType } from "sanity";
import { PROJECT_CATEGORIES } from "../../lib/project-categories";

// Mirrors the rahmi.design (Framer) CMS fields, in the same order.


// Display size of a single image or video in the page column. "Auto" keeps
// the original behaviour (inline images at half their pixel width, gallery
// items and videos full width), so existing content is unchanged.
const sizeField = defineField({
  name: "size",
  title: "Size",
  type: "string",
  options: {
    list: [
      { title: "Auto", value: "auto" },
      { title: "Small (⅓)", value: "small" },
      { title: "Medium (½)", value: "medium" },
      { title: "Large (¾)", value: "large" },
      { title: "Full width", value: "full" },
    ],
    layout: "radio",
    direction: "horizontal",
  },
  initialValue: "auto",
});

const alignField = defineField({
  name: "align",
  title: "Alignment",
  description: "Where a smaller-than-full image sits in the column.",
  type: "string",
  options: {
    list: [
      { title: "Left", value: "left" },
      { title: "Center", value: "center" },
      { title: "Right", value: "right" },
    ],
    layout: "radio",
    direction: "horizontal",
  },
  initialValue: "left",
  hidden: ({ parent }) => !parent?.size || parent.size === "auto" || parent.size === "full",
});

// Newspaper-style float: the paragraphs that come after the image flow around it.
const wrapField = defineField({
  name: "wrap",
  title: "Wrap text",
  description:
    "Text after this image flows around it. Place the image just above the paragraph that should wrap. Works in Summary, Description and Impact; phones stack it as normal.",
  type: "boolean",
  initialValue: false,
  hidden: ({ parent }) =>
    !["small", "medium", "large"].includes(parent?.size) || parent?.align === "center",
});

const imageMember = defineArrayMember({
  type: "image",
  name: "image",
  title: "Image",
  options: { hotspot: true },
  fields: [
    defineField({ name: "alt", title: "Alt text", type: "string" }),
    defineField({ name: "caption", title: "Caption", type: "string" }),
    sizeField,
    alignField,
    wrapField,
  ],
});

const videoMember = defineArrayMember({
  type: "file",
  name: "video",
  title: "Video",
  options: { accept: "video/*" },
  fields: [
    defineField({ name: "caption", title: "Caption", type: "string" }),
    sizeField,
    alignField,
    wrapField,
  ],
});

// --- Masonry gallery -------------------------------------------------------
// Images/videos in equal-width columns, each at its own aspect ratio (no
// cropping). The type is still named "bento" so existing content keeps
// working. colSpan/rowSpan/rowShape are left over from the old bento grid:
// hidden, not removed, so older documents don't show "unknown field" warnings.

const spanFields = [
  defineField({
    name: "colSpan",
    title: "Width (columns)",
    type: "number",
    options: { list: [1, 2, 3, 4], layout: "radio", direction: "horizontal" },
    initialValue: 1,
    hidden: true,
  }),
  defineField({
    name: "rowSpan",
    title: "Height (rows)",
    type: "number",
    options: { list: [1, 2, 3], layout: "radio", direction: "horizontal" },
    initialValue: 1,
    hidden: true,
  }),
];

const bentoMember = defineArrayMember({
  type: "object",
  name: "bento",
  title: "Masonry gallery",
  fields: [
    defineField({
      name: "items",
      title: "Tiles",
      description: "Drag to reorder. Each image or video keeps its own aspect ratio.",
      type: "array",
      of: [
        defineArrayMember({
          type: "image",
          name: "image",
          title: "Image",
          options: { hotspot: true },
          fields: [
            defineField({ name: "alt", title: "Alt text", type: "string" }),
            ...spanFields,
          ],
        }),
        defineArrayMember({
          type: "file",
          name: "video",
          title: "Video",
          options: { accept: "video/*" },
          fields: [
            defineField({ name: "caption", title: "Caption", type: "string" }),
            ...spanFields,
          ],
        }),
      ],
      options: { layout: "grid" },
      validation: (Rule) => Rule.min(1),
    }),
    defineField({
      name: "columns",
      title: "Columns",
      description: "On phones the grid drops to 2 columns.",
      type: "number",
      options: { list: [2, 3, 4], layout: "radio", direction: "horizontal" },
      initialValue: 3,
    }),
    defineField({
      name: "rowShape",
      title: "Row height",
      description: "Height of one row, relative to one column's width.",
      type: "string",
      options: {
        list: [
          { title: "Square", value: "square" },
          { title: "4:3", value: "4:3" },
          { title: "16:9", value: "16:9" },
          { title: "Tall 3:4", value: "3:4" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "4:3",
      hidden: true,
    }),
  ],
  preview: {
    select: { items: "items", columns: "columns", media: "items.0" },
    prepare: ({ items, columns, media }) => {
      const n = Array.isArray(items) ? items.length : 0;
      return {
        title: "Masonry gallery",
        subtitle: `${n} tile${n === 1 ? "" : "s"} · ${columns ?? 3} columns`,
        media,
      };
    },
  },
});

const youtubeMember = defineArrayMember({
  type: "object",
  name: "youtube",
  title: "YouTube video",
  fields: [
    defineField({
      name: "url",
      title: "YouTube URL",
      type: "url",
      validation: (Rule) => Rule.required().uri({ scheme: ["https"] }),
    }),
  ],
  preview: { select: { title: "url" }, prepare: ({ title }) => ({ title: title ?? "YouTube video" }) },
});

const richText = (extra: ReturnType<typeof defineArrayMember>[] = []) => [
  defineArrayMember({ type: "block" }),
  ...extra,
];

export const project = defineType({
  name: "project",
  title: "Project",
  type: "document",
  fields: [
    defineField({
      name: "thumbnail",
      title: "Thumbnail",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "status",
      title: "Status",
      description: "Only Live projects appear on the site.",
      type: "string",
      options: {
        list: [
          { title: "Live", value: "live" },
          { title: "Hidden", value: "hidden" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "hidden",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      description: "rahmihalaby.com/index/<slug>",
      type: "slug",
      // Sanity's default isUnique already enforces uniqueness across documents.
      options: { source: "title", maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "summary",
      title: "Summary",
      type: "array",
      of: richText([imageMember, videoMember, bentoMember, youtubeMember]),
    }),
    defineField({
      name: "contributors",
      title: "Contributors",
      description: "One name per entry; drag to reorder.",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "year",
      title: "Year",
      type: "number",
      validation: (Rule) =>
        Rule.integer().min(1000).max(9999).error("Enter a 4-digit year."),
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: {
        list: PROJECT_CATEGORIES.map((c) => ({ title: c, value: c })),
        layout: "dropdown",
      },
    }),
    defineField({
      name: "client",
      title: "Client",
      type: "string",
    }),
    defineField({
      name: "gallery",
      title: "Gallery",
      description: "Images and videos; drag to reorder.",
      type: "array",
      of: [imageMember, videoMember, bentoMember],
      options: { layout: "grid" },
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "array",
      of: richText([imageMember, videoMember, bentoMember, youtubeMember]),
    }),
    defineField({
      name: "impact",
      title: "Impact",
      type: "array",
      of: richText([imageMember, videoMember, bentoMember, youtubeMember]),
    }),
    defineField({
      name: "seoDescription",
      title: "SEO Description",
      type: "text",
      rows: 3,
      validation: (Rule) =>
        Rule.max(160).warning("Search engines usually cut this off past 160 characters."),
    }),
    defineField({
      name: "order",
      title: "Order",
      description: "Manual position in the Index (lowest first).",
      type: "number",
    }),
  ],
  orderings: [
    {
      title: "Order",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
    {
      title: "Year, newest first",
      name: "yearDesc",
      by: [{ field: "year", direction: "desc" }],
    },
  ],
  preview: {
    select: { title: "title", subtitle: "client", media: "thumbnail" },
  },
});

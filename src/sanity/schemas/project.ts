import { defineArrayMember, defineField, defineType } from "sanity";
import { PROJECT_CATEGORIES } from "../../lib/project-categories";

// Mirrors the rahmi.design (Framer) CMS fields, in the same order.


const imageMember = defineArrayMember({
  type: "image",
  name: "image",
  title: "Image",
  options: { hotspot: true },
  fields: [
    defineField({ name: "alt", title: "Alt text", type: "string" }),
    defineField({ name: "caption", title: "Caption", type: "string" }),
  ],
});

const videoMember = defineArrayMember({
  type: "file",
  name: "video",
  title: "Video",
  options: { accept: "video/*" },
  fields: [
    defineField({ name: "caption", title: "Caption", type: "string" }),
  ],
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
      of: richText([imageMember, videoMember, youtubeMember]),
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
      of: [imageMember, videoMember],
      options: { layout: "grid" },
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "array",
      of: richText([imageMember, videoMember, youtubeMember]),
    }),
    defineField({
      name: "impact",
      title: "Impact",
      type: "array",
      of: richText([imageMember, videoMember, youtubeMember]),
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

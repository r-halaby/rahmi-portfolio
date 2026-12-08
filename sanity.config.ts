import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { media } from "sanity-plugin-media";
import { schemaTypes } from "./src/sanity/schemas";
import { structure } from "./src/sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";

const SINGLETON_TYPES = new Set([
  "now",
  "landing",
  "bio",
  "inspiration",
  "photography",
  "wish",
  "writing",
  "welcome",
]);
const SINGLETON_ACTIONS = new Set([
  "publish",
  "discardChanges",
  "restore",
]);

export default defineConfig({
  basePath: "/studio",
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
    templates: (templates) =>
      templates.filter(({ schemaType }) => !SINGLETON_TYPES.has(schemaType)),
  },
  document: {
    actions: (input, context) =>
      SINGLETON_TYPES.has(context.schemaType)
        ? input.filter(({ action }) => action && SINGLETON_ACTIONS.has(action))
        : input,
  },
  plugins: [
    structureTool({ structure }),
    // Media library: a "Media" tab to browse, search and tag every uploaded
    // image, and a "Media" option on every image field's Select menu so
    // existing images can be reused instead of re-uploaded. Sanity's own
    // source stays beside it (listed as "default"): removing it also
    // removes the Upload option.
    media(),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
});

import type { StructureResolver } from "sanity/structure";

const SINGLETON_TYPES = new Set([
  "now",
  "landing",
  "bio",
  "inspiration",
  "photography",
  "wish",
  "writing",
  "welcome",
  "wallpapers",
]);

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.listItem()
        .title("Landing")
        .id("landing")
        .child(
          S.editor()
            .id("landing")
            .schemaType("landing")
            .documentId("landing"),
        ),
      S.listItem()
        .title("Bio")
        .id("bio")
        .child(
          S.editor().id("bio").schemaType("bio").documentId("bio"),
        ),
      S.listItem()
        .title("Now")
        .id("now")
        .child(
          S.editor().id("now").schemaType("now").documentId("now"),
        ),
      S.listItem()
        .title("Inspiration")
        .id("inspiration")
        .child(
          S.editor()
            .id("inspiration")
            .schemaType("inspiration")
            .documentId("inspiration"),
        ),
      S.listItem()
        .title("Photography")
        .id("photography")
        .child(
          S.editor()
            .id("photography")
            .schemaType("photography")
            .documentId("photography"),
        ),
      S.listItem()
        .title("Writing (page)")
        .id("writing")
        .child(
          S.editor()
            .id("writing")
            .schemaType("writing")
            .documentId("writing"),
        ),
      S.listItem()
        .title("Projects I Wish I Made")
        .id("wish")
        .child(
          S.editor().id("wish").schemaType("wish").documentId("wish"),
        ),
      S.listItem()
        .title("Welcome (landing)")
        .id("welcome")
        .child(
          S.editor()
            .id("welcome")
            .schemaType("welcome")
            .documentId("welcome"),
        ),
      S.listItem()
        .title("Wallpapers")
        .id("wallpapers")
        .child(
          S.editor()
            .id("wallpapers")
            .schemaType("wallpapers")
            .documentId("wallpapers"),
        ),
      S.divider(),
      S.listItem()
        .title("Projects")
        .id("project")
        .schemaType("project")
        .child(
          S.documentTypeList("project")
            .title("Projects")
            .defaultOrdering([{ field: "order", direction: "asc" }]),
        ),
      ...S.documentTypeListItems().filter((item) => {
        const id = item.getId() ?? "";
        // media.tag belongs to the Media library plugin; tags are managed in its tab.
        return !SINGLETON_TYPES.has(id) && id !== "project" && id !== "media.tag";
      }),
    ]);

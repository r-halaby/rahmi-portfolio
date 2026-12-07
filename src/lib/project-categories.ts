// Shared by the Sanity schema and the site. No imports, so the Sanity CLI can load it.
export const PROJECT_CATEGORIES = [
  "Visual Identity",
  "Brand Expression",
  "Consulting",
  "Brand Strategy",
  "Research",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

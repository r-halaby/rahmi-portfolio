export const workUpdatedQuery = /* groq */ `
  *[_type in ["role","education","volunteer"] && !(_id in path("drafts.**"))] | order(_updatedAt desc)[0]._updatedAt
`;

export const writingUpdatedQuery = /* groq */ `
  *[_type == "article" && !(_id in path("drafts.**"))] | order(_updatedAt desc)[0]._updatedAt
`;

export const wishUpdatedQuery = /* groq */ `
  *[_type == "wishProject" && !(_id in path("drafts.**"))] | order(_updatedAt desc)[0]._updatedAt
`;

export const inspirationUpdatedQuery = /* groq */ `
  *[_type in ["book","movie","album","mix","software","talk","nonprofit","art"] && !(_id in path("drafts.**"))] | order(_updatedAt desc)[0]._updatedAt
`;

export const photographyUpdatedQuery = /* groq */ `
  *[_type == "photo" && !(_id in path("drafts.**"))] | order(_updatedAt desc)[0]._updatedAt
`;

export const landingQuery = /* groq */ `
  *[_type == "landing" && _id == "landing"][0] {
    work, portfolio, writing, photography, reference, futures, wish
  }
`;

export const skillsQuery = /* groq */ `
  *[_type == "skill"] | order(_updatedAt desc) {
    _id,
    name,
    body,
    gallery[] { _type, ..., "caption": caption, file { asset->{url, mimeType} }, poster }
  }
`;

export const futuresQuery = /* groq */ `
  *[_type == "future"] | order(title asc) {
    _id, title, status, url, coverImage, description
  }
`;

export const wishPageQuery = /* groq */ `
  *[_type == "wish" && _id == "wish"][0] {
    description
  }
`;

export const wishProjectsQuery = /* groq */ `
  *[_type == "wishProject"] | order(coalesce(projectDate, "") desc, title asc) {
    _id, title, creator, url, projectDate, coverImage, annotation
  }
`;

export const rolesQuery = /* groq */ `
  *[_type == "role"] | order(coalesce(endDate, "9999-12-31") desc, startDate desc) {
    _id, title, company, logo, employmentType, workMode, location, startDate, endDate, description,
    gallery[] { _type, ..., "caption": caption, file { asset->{url, mimeType} }, poster },
    titles[] {
      title, employmentType, startDate, endDate, description,
      gallery[] { _type, ..., "caption": caption, file { asset->{url, mimeType} }, poster }
    }
  }
`;

export const educationsQuery = /* groq */ `
  *[_type == "education"] | order(coalesce(startDate, "") desc) {
    _id, institution, logo, degree, fieldOfStudy, startDate, endDate, activities, coursework
  }
`;

export const volunteersQuery = /* groq */ `
  *[_type == "volunteer"] | order(coalesce(endDate, "9999-12-31") desc, startDate desc) {
    _id, role, organization, logo, cause, startDate, endDate, description,
    gallery[] { _type, ..., "caption": caption, file { asset->{url, mimeType} }, poster }
  }
`;

export const articlesArchiveQuery = /* groq */ `
  *[_type == "article"] | order(coalesce(publishedAt, _createdAt) desc) {
    _id, title, publication, category, url, publishedAt
  }
`;

export const articleByIdQuery = /* groq */ `
  *[_type == "article" && _id == $id][0] {
    _id, title, publication, category, url, publishedAt, excerpt
  }
`;

export const welcomeQuery = /* groq */ `
  *[_type == "welcome" && _id == "welcome"][0] {
    videoEmbedUrl,
    videoFile { asset->{url, mimeType} },
    portfolioUrl,
    loomUrl,
    instagramUrl,
    linkedinUrl,
    email
  }
`;

export const wallpapersQuery = /* groq */ `
  *[_type == "wallpapers" && _id == "wallpapers"][0].items[] {
    _key,
    title,
    asset
  }
`;

export const writingPageQuery = /* groq */ `
  *[_type == "writing" && _id == "writing"][0] {
    description
  }
`;

export const bioQuery = /* groq */ `
  *[_type == "bio" && _id == "bio"][0] {
    photo,
    photoCaption,
    body,
    linkedinUrl,
    instagramUrl,
    email,
    education[] {
      institution, program, location, activities, coursework
    },
    clients[] { name, url },
    experience[] {
      company, role, startYear, endYear
    }
  }
`;

export const photographyQuery = /* groq */ `
  *[_type == "photography" && _id == "photography"][0] {
    description
  }
`;

export const photosQuery = /* groq */ `
  *[_type == "photo" && defined(image.asset)] | order(dateTaken desc) {
    _id,
    image {
      asset -> {
        url,
        metadata {
          dimensions { width, height, aspectRatio }
        }
      }
    },
    location,
    dateTaken,
    series,
    featured
  }
`;

export const referenceIntrosQuery = /* groq */ `
  *[_type == "inspiration" && _id == "inspiration"][0] {
    booksIntro, talksIntro, albumsIntro, mixesIntro, moviesIntro, softwareIntro, nonprofitsIntro, artIntro
  }
`;

export const mixesQuery = /* groq */ `
  *[_type == "mix"] | order(title asc) {
    _id, title, url, annotation
  }
`;

export const radioEpisodesQuery = /* groq */ `
  *[_type == "radioEpisode"] | order(episodeNumber desc) {
    _id,
    episodeNumber,
    title,
    airDate,
    description,
    "audioUrl": audioFile.asset->url,
    coverImage
  }
`;

export const moviesQuery = /* groq */ `
  *[_type == "movie"] | order(year desc, title asc) {
    _id, title, director, year, annotation, url
  }
`;

export const booksQuery = /* groq */ `
  *[_type == "book"] | order(coalesce(yearRead, 0) desc, title asc) {
    _id, title, author, yearRead, annotation, url, coverImage
  }
`;

export const albumsQuery = /* groq */ `
  *[_type == "album"] | order(coalesce(year, 0) desc, title asc) {
    _id, title, artist, year, annotation, url, coverImage
  }
`;

export const softwareQuery = /* groq */ `
  *[_type == "software"] | order(name asc) {
    _id, name, url
  }
`;

export const talksQuery = /* groq */ `
  *[_type == "talk"] | order(title asc) {
    _id, title, speaker, url, annotation
  }
`;

export const nonprofitsQuery = /* groq */ `
  *[_type == "nonprofit"] | order(name asc) {
    _id, name, url, oneLiner
  }
`;

export const artQuery = /* groq */ `
  *[_type == "art"] | order(artist asc, name asc) {
    _id, name, artist, year, url, coverImage, annotation
  }
`;

// --- Projects (rahmi.design migration) -------------------------------------
// Only Live, published projects. Videos are `file` members, projected to
// `file { asset->{url, mimeType} }` to match the other gallery queries.

const liveProjectFilter = /* groq */ `_type == "project" && status == "live" && !(_id in path("drafts.**"))`;

const mediaProjection = /* groq */ `
  _key,
  _type,
  _type == "image" => {
    asset, hotspot, crop, alt, caption, size, align, wrap,
    "dimensions": asset->metadata.dimensions { width, height, aspectRatio }
  },
  _type == "video" => {
    caption, size, align, wrap,
    "file": { "asset": asset->{ url, mimeType } }
  }
`;

// Bento tiles are images/videos with a column and row span.
const bentoProjection = /* groq */ `
  _type == "bento" => {
    columns,
    rowShape,
    "items": items[] { ${mediaProjection}, colSpan, rowSpan }
  }
`;

const galleryProjection = /* groq */ `
  ${mediaProjection},
  ${bentoProjection}
`;

const richTextProjection = /* groq */ `
  ...,
  ${mediaProjection},
  ${bentoProjection}
`;

export const projectsIndexQuery = /* groq */ `
  *[${liveProjectFilter}] | order(coalesce(order, 9999) asc, year desc) {
    _id, title, "slug": slug.current, year, client, category, thumbnail, order
  }
`;

export const projectBySlugQuery = /* groq */ `
  *[${liveProjectFilter} && slug.current == $slug][0] {
    _id,
    title,
    "slug": slug.current,
    thumbnail,
    summary[] { ${richTextProjection} },
    contributors,
    year,
    category,
    client,
    gallery[] { ${galleryProjection} },
    description[] { ${richTextProjection} },
    impact[] { ${richTextProjection} },
    seoDescription,
    order,
    "previous": *[${liveProjectFilter} && order < ^.order] | order(order desc)[0] {
      title, "slug": slug.current, thumbnail
    },
    "next": *[${liveProjectFilter} && order > ^.order] | order(order asc)[0] {
      title, "slug": slug.current, thumbnail
    }
  }
`;

export const projectSlugsQuery = /* groq */ `
  *[${liveProjectFilter} && defined(slug.current)].slug.current
`;

export const ringImagesQuery = /* groq */ `
  *[${liveProjectFilter}] | order(coalesce(order, 9999) asc) {
    _id,
    title,
    "slug": slug.current,
    client,
    thumbnail,
    "images": [
      ...gallery[_type == "image"] { ${mediaProjection} },
      ...gallery[_type == "bento"].items[][_type == "image"] { ${mediaProjection} }
    ]
  }
`;

export const projectSitemapQuery = /* groq */ `
  *[${liveProjectFilter} && defined(slug.current)] | order(coalesce(order, 9999) asc) {
    "slug": slug.current, _updatedAt
  }
`;

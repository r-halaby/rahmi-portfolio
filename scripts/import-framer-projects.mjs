#!/usr/bin/env node
// One-off import of the rahmi.design (Framer) project CMS into Sanity.
//
// Reads the live Framer site, decodes its CMS data, converts the rich text to
// Portable Text, uploads every image and video at full resolution, and writes
// one `project` document per Framer item (status Live, Order = Framer's order).
//
// Dry run (default): fetches and converts everything, uploads and writes
// nothing, and saves the converted documents to --out for review.
//
//   pnpm import:framer
//
// Import (needs a Sanity token with write access, from the environment only;
// never commit it or paste it anywhere else):
//
//   SANITY_API_WRITE_TOKEN=... pnpm import:framer --write
//
// Options:
//   --write            upload media and write documents
//   --only=slug,slug   limit to these slugs
//   --out=path         where the dry run writes its JSON (default: framer-import-preview.json)
//   --site=url         Framer page to read (default: https://rahmi.design/index)
//
// Re-running is safe: documents use fixed ids (project-<slug>, or the id of an
// existing project with that slug) and are replaced; Sanity stores identical
// files once. Edits made in the Studio to these projects are overwritten.

import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { PROJECT_CATEGORIES } from "../src/lib/project-categories.ts";

// ---------------------------------------------------------------------------
// Options and environment

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.length ? v.join("=") : true];
  }),
);
const WRITE = Boolean(args.write);
const ONLY = typeof args.only === "string" ? new Set(args.only.split(",")) : null;
const OUT = typeof args.out === "string" ? args.out : "framer-import-preview.json";
const SITE = typeof args.site === "string" ? args.site : "https://rahmi.design/index";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET;
const apiVersion = "2024-10-01";
const token = process.env.SANITY_API_WRITE_TOKEN;

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}
if (WRITE && (!projectId || !dataset)) {
  fail("NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET must be set (use --env-file=.env.local).");
}
if (WRITE && !token) fail("SANITY_API_WRITE_TOKEN must be set in the environment for --write.");

// ---------------------------------------------------------------------------
// Fetch helpers

async function get(url, as = "text") {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url);
    if (res.ok) return as === "bytes" ? Buffer.from(await res.arrayBuffer()) : res.text();
    if (attempt >= 3 || res.status < 500) fail(`GET ${url} → ${res.status}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
}

// ---------------------------------------------------------------------------
// 1. Find the Framer CMS collection and its field definitions

async function findCollection() {
  const html = await get(SITE);
  const modules = [
    ...new Set(
      [...html.matchAll(/https:\/\/framerusercontent\.com\/sites\/[^"'\s]+\.mjs/g)].map((m) => m[0]),
    ),
  ];
  for (const url of modules) {
    const js = await get(url);
    if (!js.includes("title:`Slug`") || !js.includes(".framercms")) continue;
    const chunks = [
      ...js.matchAll(/new URL\(`\.\/([^`]+-chunk-[^`]+\.framercms)`,`([^`]+)`\)\.href\.replace\(`\/modules\/`,`\/cms\/`\)/g),
    ].map((m) => new URL(`./${m[1]}`, m[2]).href.replace("/modules/", "/cms/"));
    if (!chunks.length) continue;
    return { chunks: [...new Set(chunks)], fields: parseFieldDefinitions(js) };
  }
  fail(`Could not find the Framer CMS collection on ${SITE}.`);
}

/** Top-level keys of the JS object literal that contains `title:\`Slug\``. */
function parseFieldDefinitions(js) {
  const anchor = js.indexOf("title:`Slug`");
  // Walk back to the second unmatched "{": the first opens the Slug field's
  // own definition, the second opens the object that holds every field.
  let depth = 0;
  let enclosing = 0;
  let start = -1;
  for (let i = anchor; i >= 0; i--) {
    const c = js[i];
    if (c === "}") depth++;
    else if (c === "{") {
      if (depth > 0) depth--;
      else if (++enclosing === 2) {
        start = i;
        break;
      }
    }
  }
  if (start < 0) fail("Could not read the Framer field definitions.");
  const fields = {};
  let i = start + 1;
  let level = 0;
  let key = null;
  let body = "";
  for (; i < js.length; i++) {
    const c = js[i];
    if (c === "`") {
      const end = js.indexOf("`", i + 1);
      if (level > 0) body += js.slice(i, end + 1);
      i = end;
      continue;
    }
    if (level === 0) {
      if (c === "}") break;
      const m = js.slice(i).match(/^([A-Za-z0-9_$]+):\{/);
      if (m) {
        key = m[1];
        body = "";
        i += m[0].length - 1;
        level = 1;
      }
      continue;
    }
    if (c === "{") level++;
    if (c === "}") {
      level--;
      if (level === 0) {
        fields[key] = describeField(body);
        continue;
      }
    }
    body += c;
  }
  return fields;
}

/** title / options / optionTitles at the top level of one field's definition. */
function describeField(body) {
  let depth = 0;
  let top = "";
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === "`") {
      const end = body.indexOf("`", i + 1);
      if (depth === 0) top += body.slice(i, end + 1);
      i = end;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (depth === 0) top += c;
  }
  const list = (name) => {
    const m = top.match(new RegExp(`${name}:\\[([^\\]]*)\\]`));
    return m ? [...m[1].matchAll(/`([^`]*)`/g)].map((x) => x[1]) : null;
  };
  return { title: top.match(/title:`([^`]*)`/)?.[1] ?? null, options: list("options"), optionTitles: list("optionTitles") };
}

// ---------------------------------------------------------------------------
// 2. Decode a .framercms chunk

function decodeChunk(buf) {
  let pos = 0;
  const u8 = () => buf[pos++];
  const u16 = () => ((pos += 2), buf.readUInt16BE(pos - 2));
  const u32 = () => ((pos += 4), buf.readUInt32BE(pos - 4));
  const str = () => {
    const n = u32();
    pos += n;
    return buf.toString("utf8", pos - n, pos);
  };
  const value = () => {
    const at = pos;
    const t = u8();
    switch (t) {
      case 0x00:
        return null;
      case 0x01:
        return Array.from({ length: u16() }, value);
      case 0x04:
        pos += 8;
        return Number(buf.readBigUInt64BE(pos - 8));
      case 0x05: // enum case id
      case 0x0c: // string
        return str();
      case 0x09:
        return object();
      case 0x0a: // JSON (images)
        return JSON.parse(str());
      case 0x0b: {
        const format = u8();
        if (format !== 1) fail(`Unknown rich text format ${format} at byte ${at}.`);
        return { richText: JSON.parse(str()) };
      }
      default:
        fail(`Unknown Framer CMS value type 0x${t.toString(16)} at byte ${at}.`);
    }
  };
  const object = () => {
    const o = {};
    for (let n = u16(); n > 0; n--) o[str()] = value();
    return o;
  };
  const items = Array.from({ length: u32() }, object);
  if (pos !== buf.length) fail(`Framer CMS chunk has ${buf.length - pos} unread bytes.`);
  return items;
}

// ---------------------------------------------------------------------------
// 3. Media: download at full resolution and upload (or record, in a dry run)

const uploaded = new Map(); // source URL → asset id
const mediaLog = [];

/** Original file: framerusercontent image URLs carry size/scale in the query. */
const originalUrl = (src) => src.split("?")[0];

async function asset(src, kind) {
  const url = originalUrl(src);
  if (uploaded.has(url)) return uploaded.get(url);
  const filename = url.split("/").pop();
  let id;
  if (WRITE) {
    const bytes = await get(url, "bytes");
    const res = await fetch(
      `https://${projectId}.api.sanity.io/v${apiVersion}/assets/${kind === "image" ? "images" : "files"}/${dataset}?filename=${encodeURIComponent(filename)}`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: bytes },
    );
    if (!res.ok) fail(`Upload of ${url} failed: ${res.status} ${await res.text()}`);
    id = (await res.json()).document._id;
    mediaLog.push(`  ↑ ${filename} (${(bytes.length / 1e6).toFixed(1)} MB)`);
  } else {
    id = `dry-run:${url}`;
  }
  uploaded.set(url, id);
  return id;
}

const key = () => randomBytes(6).toString("hex");

const imageValue = async (img) =>
  img?.src ? { _type: "image", asset: { _type: "reference", _ref: await asset(img.src, "image") } } : undefined;

const isVideoUrl = (src) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(src);

// ---------------------------------------------------------------------------
// 4. Framer rich text → Portable Text
//
// Framer nodes: [1, ...children] root; [4, tag, attrs, ...children] element;
// [5, text] text; [2, linkProps, child] link; [3, module, props, ...] component.

async function toPortableText(rich, where) {
  if (!rich) return [];
  const [rootType, ...roots] = rich.richText;
  if (rootType !== 1) fail(`${where}: unexpected rich text root ${rootType}.`);
  const blocks = [];

  for (const node of roots) {
    const [type, tag, attrs, ...children] = node;
    if (type !== 4) fail(`${where}: unexpected top-level node ${JSON.stringify(node).slice(0, 120)}`);

    if (tag === "p" || /^h[1-6]$/.test(tag)) {
      blocks.push(textBlock(tag === "p" ? "normal" : tag, children, where));
    } else if (tag === "img") {
      if (!attrs?.src) fail(`${where}: image without src.`);
      blocks.push({ _key: key(), ...(await imageValue(attrs)), ...(attrs.alt ? { alt: attrs.alt } : {}) });
    } else if (tag === "video") {
      if (!attrs?.src) fail(`${where}: video without src.`);
      blocks.push({ _key: key(), _type: "video", asset: { _type: "reference", _ref: await asset(attrs.src, "file") } });
    } else if (tag === "div" && attrs?.className === "framer-text-module") {
      const [component] = children;
      const [, module, props] = component ?? [];
      if (!/YouTube/.test(module ?? "") || !props?.url) {
        fail(`${where}: unsupported embedded component ${String(module)}.`);
      }
      blocks.push({ _key: key(), _type: "youtube", url: props.url });
    } else {
      fail(`${where}: unsupported element <${tag}>.`);
    }
  }
  return blocks;
}

function textBlock(style, children, where) {
  const markDefs = [];
  const spans = [];
  const isTrailingBreak = (n) => n[0] === 4 && n[1] === "br" && n[2]?.className === "trailing-break";
  // A lone trailing-break is how Framer stores an empty paragraph. After other
  // content it is kept: it is what makes a final <br> show as a blank line.
  const content = children.some((n) => !isTrailingBreak(n)) ? children : [];

  const walk = (nodes, marks) => {
    for (const n of nodes) {
      const [type] = n;
      if (type === 5) {
        spans.push({ _type: "span", _key: key(), text: n[1], marks });
      } else if (type === 2) {
        const def = { _type: "link", _key: key(), href: n[1]?.href };
        if (!def.href) fail(`${where}: link without href.`);
        markDefs.push(def);
        walk(n.slice(2), [...marks, def._key]);
      } else if (type === 4) {
        const [, tag, attrs, ...kids] = n;
        if (tag === "br") spans.push({ _type: "span", _key: key(), text: "\n", marks });
        else if (tag === "em" || tag === "i") walk(kids, [...marks, "em"]);
        else if (tag === "strong" || tag === "b") walk(kids, [...marks, "strong"]);
        else if (tag === "a") {
          if (attrs?.href) {
            const def = { _type: "link", _key: key(), href: attrs.href };
            markDefs.push(def);
            walk(kids, [...marks, def._key]);
          } else walk(kids, marks); // already wrapped by a [2, …] link node
        } else if (tag === "span") walk(kids, marks);
        else fail(`${where}: unsupported inline element <${tag}>.`);
      } else {
        fail(`${where}: unsupported inline node ${JSON.stringify(n).slice(0, 120)}`);
      }
    }
  };
  walk(content, []);

  // Merge neighbouring spans with the same marks (Framer splits text at <br>).
  const merged = [];
  for (const s of spans) {
    const prev = merged[merged.length - 1];
    if (prev && prev.marks.join() === s.marks.join()) prev.text += s.text;
    else merged.push({ ...s });
  }
  if (!merged.length) merged.push({ _type: "span", _key: key(), text: "", marks: [] });
  return { _type: "block", _key: key(), style, markDefs, children: merged };
}

/** Contributors are a rich text list in Framer: one name per paragraph or line. */
function contributorNames(rich) {
  if (!rich) return [];
  const names = [];
  const text = (nodes) =>
    nodes
      .map((n) => (n[0] === 5 ? n[1] : n[0] === 4 && n[1] === "br" ? "\n" : n[0] === 4 || n[0] === 2 ? text(n.slice(n[0] === 4 ? 3 : 2)) : ""))
      .join("");
  for (const node of rich.richText.slice(1)) {
    for (const line of text(node[0] === 4 ? node.slice(3) : [node]).split("\n")) {
      if (line.trim()) names.push(line.trim());
    }
  }
  return names;
}

// ---------------------------------------------------------------------------
// 5. Build the Sanity documents

async function sanityQuery(query, params = {}) {
  const qs = new URLSearchParams({ query });
  for (const [k, v] of Object.entries(params)) qs.set(`$${k}`, JSON.stringify(v));
  const res = await fetch(`https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?${qs}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) fail(`Sanity query failed: ${res.status} ${await res.text()}`);
  return (await res.json()).result;
}

async function main() {
  console.log(`Reading ${SITE} …`);
  const { chunks, fields } = await findCollection();
  const byTitle = Object.fromEntries(Object.entries(fields).map(([id, f]) => [f.title, id]));
  const need = ["Thumbnail", "Title", "Slug", "Summary", "Description", "Impact", "Contributors", "Year", "Category", "Client", "Gallery", "SEO Description"];
  const missing = need.filter((t) => !byTitle[t]);
  if (missing.length) fail(`Framer fields not found: ${missing.join(", ")}`);
  const enumTitle = (title, value) => {
    const f = fields[byTitle[title]];
    const i = f.options?.indexOf(value) ?? -1;
    return i >= 0 ? f.optionTitles[i] : null;
  };

  const items = [];
  for (const url of chunks) items.push(...decodeChunk(await get(url, "bytes")));
  console.log(`Found ${items.length} Framer projects in ${chunks.length} CMS chunk(s).`);

  const field = (item, title) => item[byTitle[title]];
  const docs = [];
  let order = 0;
  for (const item of items) {
    order++;
    const slug = field(item, "Slug");
    if (ONLY && !ONLY.has(slug)) continue;
    const where = slug;

    const year = Number(enumTitle("Year", field(item, "Year")));
    const category = enumTitle("Category", field(item, "Category"));
    if (category && !PROJECT_CATEGORIES.includes(category)) fail(`${where}: category "${category}" is not in the Sanity schema.`);

    const gallery = [];
    for (const entry of field(item, "Gallery") ?? []) {
      const media = Object.values(entry).find((v) => v && typeof v === "object" && typeof v.src === "string");
      if (!media) continue;
      gallery.push(
        isVideoUrl(media.src)
          ? { _key: key(), _type: "video", asset: { _type: "reference", _ref: await asset(media.src, "file") } }
          : { _key: key(), ...(await imageValue(media)) },
      );
    }

    const doc = {
      _type: "project",
      thumbnail: await imageValue(field(item, "Thumbnail")),
      status: "live",
      title: (field(item, "Title") ?? "").trim(),
      slug: { _type: "slug", current: slug },
      summary: await toPortableText(field(item, "Summary"), `${where} Summary`),
      contributors: contributorNames(field(item, "Contributors")),
      year: Number.isFinite(year) && year > 0 ? year : undefined,
      category: category ?? undefined,
      client: (field(item, "Client") ?? "").trim() || undefined,
      gallery,
      description: await toPortableText(field(item, "Description"), `${where} Description`),
      impact: await toPortableText(field(item, "Impact"), `${where} Impact`),
      seoDescription: (field(item, "SEO Description") ?? "").trim() || undefined,
      order,
    };
    docs.push(doc);
    console.log(
      `  ${String(order).padStart(2)}. ${doc.title} (${slug}): ${doc.gallery.length} gallery, ` +
        `${[...doc.summary, ...doc.description, ...doc.impact].filter((b) => b._type !== "block").length} inline media`,
    );
  }

  if (!WRITE) {
    writeFileSync(OUT, JSON.stringify(docs, null, 2));
    console.log(`\nDry run: nothing uploaded or written. ${uploaded.size} media files would be uploaded.`);
    console.log(`Converted documents saved to ${OUT}. Re-run with --write to import.`);
    return;
  }

  console.log(`\nUploaded ${uploaded.size} media files:`);
  console.log(mediaLog.join("\n"));

  for (const doc of docs) {
    const existing = await sanityQuery(`*[_type == "project" && slug.current == $slug]._id`, { slug: doc.slug.current });
    const published = existing.find((id) => !id.startsWith("drafts."));
    const _id = published ?? existing[0]?.replace(/^drafts\./, "") ?? `project-${doc.slug.current}`;
    const res = await fetch(`https://${projectId}.api.sanity.io/v${apiVersion}/data/mutate/${dataset}?returnIds=true`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ mutations: [{ createOrReplace: { ...doc, _id } }] }),
    });
    if (!res.ok) fail(`Writing ${doc.slug.current} failed: ${res.status} ${await res.text()}`);
    const draft = existing.some((id) => id === `drafts.${_id}`);
    console.log(`  ✓ ${doc.title} → ${_id}${draft ? "  (an unpublished draft also exists; the Studio will show it until you discard it)" : ""}`);
  }
  console.log(`\nImported ${docs.length} projects. They are Live and appear on the site within 60 seconds.`);
}

await main();

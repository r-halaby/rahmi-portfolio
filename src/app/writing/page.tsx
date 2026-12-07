import Link from "next/link";
import { WritingIndexTable, type WritingRow } from "@/components/writing-index-table";
import { fetchArticleMeta } from "@/lib/articles";
import { daysAgo, formatMonthYear, parseFlexDate } from "@/lib/dates";
import { client } from "@/sanity/client";
import {
  articlesArchiveQuery,
  writingPageQuery,
  writingUpdatedQuery,
} from "@/sanity/queries";

type ArticleDoc = {
  _id: string;
  title: string | null;
  publication: string | null;
  category: string | null;
  url: string;
  publishedAt: string | null;
};

type WritingPageDoc = { description: string | null } | null;

export const revalidate = 60;

/** Newest first; undated articles go last. */
const timeOf = (s: string | null) => parseFlexDate(s)?.date.getTime() ?? -Infinity;

export default async function WritingPage() {
  const [docs, page, updatedAt] = await Promise.all([
    client
      .fetch<ArticleDoc[]>(articlesArchiveQuery)
      .catch(() => [] as ArticleDoc[]),
    client.fetch<WritingPageDoc>(writingPageQuery).catch(() => null),
    client.fetch<string | null>(writingUpdatedQuery).catch(() => null),
  ]);
  const updated = daysAgo(updatedAt);

  const articles = await Promise.all(
    docs.map(async (d) => {
      const meta = await fetchArticleMeta(d.url);
      return {
        _id: d._id,
        title: d.title || meta.title || "Untitled",
        publication: (d.publication || meta.siteName || "").trim(),
        category: d.category,
        publishedAt: d.publishedAt ?? meta.publishedTime ?? null,
        imageUrl: meta.imageUrl,
        url: d.url,
      };
    }),
  );

  const rows: WritingRow[] = articles
    .sort((a, b) => timeOf(b.publishedAt) - timeOf(a.publishedAt))
    .map(({ publishedAt, ...a }) => ({ ...a, date: formatMonthYear(publishedAt) }));

  return (
    <main className="min-h-screen bg-warm text-ink">
      <header className="flex items-center justify-between px-8 py-6">
        <div className="text-sm tracking-wide">RAHMI HALABY</div>
        <Link href="/" className="text-sm tracking-wide hover:opacity-70">
          BACK
        </Link>
      </header>

      <div className="px-8 pb-32 pt-6">
        <h1 className="mb-6 text-4xl">
          Writing
          {updated && (
            <span className="ml-3 align-middle text-xs font-normal text-ink-muted">
              (updated {updated})
            </span>
          )}
        </h1>
        {page?.description && (
          <p className="mb-16 max-w-2xl text-xs leading-relaxed text-ink-muted">
            {page.description}
          </p>
        )}

        <WritingIndexTable rows={rows} />
      </div>
    </main>
  );
}

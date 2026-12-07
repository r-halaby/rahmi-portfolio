"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

// The rahmi.design /index table. Measurements from rahmi.design (Framer):
//   16px Arial, -0.02em, 24px line height; headers #0a0a0a, rows #a3a3a3 -> #0a0a0a on hover
//   1px #0a0a0a rule above a 40px header row, 40px gap, 40px rows with a 1px grey rule under each
//   columns No. 0.5fr / Year 1fr / Title rest / Client 2fr / Category 1fr (right), 8px gaps
//   row hover: 320x240 thumbnail 16px below-right of the cursor

export type IndexRow = {
  _id: string;
  slug: string;
  title: string;
  year: number | null;
  client: string | null;
  category: string | null;
  thumbSrc: string | null;
};

const GRID =
  "grid grid-cols-[0.5fr_1fr_minmax(0,3fr)_2fr] gap-x-2 min-[670px]:grid-cols-[0.5fr_1fr_minmax(0,7.7fr)_2fr_1fr]";
const TEXT = "font-[Arial,sans-serif] text-base leading-6 tracking-[-0.02em]";

/** Reads and writes the filters in the URL (?year=2024&category=Consulting). */
export function ProjectIndexTable(props: {
  rows: IndexRow[];
  years: number[];
  categories: string[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const year = searchParams.get("year") ?? "";
  const category = searchParams.get("category") ?? "";

  const setFilter = (key: "year" | "category", value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <IndexTableView
      {...props}
      year={year}
      category={category}
      onYear={(v) => setFilter("year", v)}
      onCategory={(v) => setFilter("category", v)}
      onClear={() => router.replace(pathname, { scroll: false })}
    />
  );
}

/** Unfiltered table used as the server-rendered fallback before the URL is read. */
export function ProjectIndexTableStatic(props: {
  rows: IndexRow[];
  years: number[];
  categories: string[];
}) {
  return <IndexTableView {...props} year="" category="" />;
}

function IndexTableView({
  rows,
  years,
  categories,
  year,
  category,
  onYear,
  onCategory,
  onClear,
}: {
  rows: IndexRow[];
  years: number[];
  categories: string[];
  year: string;
  category: string;
  onYear?: (v: string) => void;
  onCategory?: (v: string) => void;
  onClear?: () => void;
}) {
  const visible = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!year || String(r.year) === year) && (!category || r.category === category),
      ),
    [rows, year, category],
  );

  // Hover thumbnail that follows the pointer.
  const [hovered, setHovered] = useState<IndexRow | null>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = thumbRef.current;
      if (!el || e.pointerType !== "mouse") return;
      let x = e.clientX + 16;
      let y = e.clientY + 16;
      if (x + el.offsetWidth > window.innerWidth - 8) x = e.clientX - 16 - el.offsetWidth;
      if (y + el.offsetHeight > window.innerHeight - 8) y = e.clientY - 16 - el.offsetHeight;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div className={`${TEXT} text-[#0a0a0a]`}>
      {/* Column headers + filters */}
      <div className={`${GRID} items-center border-t border-[#0a0a0a] pb-2 pt-[7px]`}>
        <span>No.</span>
        <FilterSelect
          label="Year"
          value={year}
          options={years.map(String)}
          onChange={onYear}
        />
        <span>Title</span>
        <span>Client</span>
        <div className="hidden justify-end min-[670px]:flex">
          <FilterSelect
            label="Category"
            value={category}
            options={categories}
            onChange={onCategory}
          />
        </div>
      </div>

      {visible.length > 0 ? (
        <ol className="mt-10" aria-label="Projects">
          {visible.map((row, i) => (
            <li key={row._id}>
              <Link
                href={`/index/${row.slug}`}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(row)}
                onPointerLeave={() => setHovered((h) => (h === row ? null : h))}
                className={`${GRID} border-b border-[#a3a3a3] pb-[7px] pt-2 text-[#a3a3a3] transition-colors duration-200 hover:text-[#0a0a0a] focus-visible:text-[#0a0a0a] focus-visible:outline-none`}
              >
                <span>{i + 1}</span>
                <span>{row.year ?? ""}</span>
                <span className="truncate">{row.title}</span>
                <span className="truncate">{row.client ?? ""}</span>
                <span className="hidden truncate text-right min-[670px]:block">
                  {row.category ?? ""}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-10 border-b border-[#a3a3a3] pb-[7px] pt-2 text-[#a3a3a3]">
          {rows.length === 0 ? (
            "No projects yet."
          ) : (
            <>
              No projects match these filters.{" "}
              {onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  className="text-[#0a0a0a] underline underline-offset-4"
                >
                  Clear filters
                </button>
              )}
            </>
          )}
        </div>
      )}

      <div
        ref={thumbRef}
        aria-hidden
        className={`pointer-events-none fixed left-0 top-0 z-40 h-[240px] w-[320px] transition-opacity duration-150 [@media(pointer:coarse)]:hidden ${
          hovered?.thumbSrc ? "opacity-100" : "opacity-0"
        }`}
      >
        {hovered?.thumbSrc && (
          // eslint-disable-next-line @next/next/no-img-element -- sized Sanity CDN URL
          <img src={hovered.thumbSrc} alt="" className="h-full w-full object-cover" />
        )}
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange?: (v: string) => void;
}) {
  // Keep a value from the URL selectable even if no project has it, so the
  // control shows what is applied (and the empty state explains it).
  const all = value && !options.includes(value) ? [...options, value] : options;
  // The visible part is text + chevron sized to the text, as on rahmi.design; a
  // transparent native <select> sits on top for the picker, keyboard and screen readers.
  return (
    <span className="relative inline-flex w-fit items-center gap-3 has-[:focus-visible]:underline has-[:focus-visible]:underline-offset-4">
      <span aria-hidden className="whitespace-nowrap">
        {value || label}
      </span>
      <svg
        aria-hidden
        viewBox="0 0 12 12"
        className="h-3 w-3 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M2 4.5 6 8.5l4-4" />
      </svg>
      <select
        aria-label={`Filter by ${label.toLowerCase()}`}
        value={value}
        disabled={!onChange}
        onChange={(e) => onChange?.(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 disabled:cursor-default"
      >
        <option value="">{label}</option>
        {all.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </span>
  );
}

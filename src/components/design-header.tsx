import Link from "next/link";

// Header shared by /design, /index and /index/* (the rahmi.design pages).
// Styled like the landing page (/): the wordmark matches its top-left name, and the
// links match its -SKILLS / -BIO stack (14px, tracking-wide, 8px apart), mirrored to
// the top right. Both sit 32px from the side and 24px from the top. The wordmark,
// like -BACK, goes to the home page.

const LINKS = [
  { href: "/index", label: "-INDEX" },
  { href: "/", label: "-BACK" },
];

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a0a0a]";

export function DesignHeader() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-start justify-between px-8 py-6 font-sans text-sm font-normal tracking-wide text-[#0a0a0a]">
      <Link href="/" className={`pointer-events-auto uppercase ${focusRing}`}>
        Rahmi Halaby
      </Link>

      <nav aria-label="Site" className="pointer-events-auto flex flex-col items-end gap-2">
        {LINKS.map((item) => (
          <Link key={item.href} href={item.href} className={`hover:opacity-70 ${focusRing}`}>
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

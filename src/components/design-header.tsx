"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

// Header + menu shared by /design, /index and /index/* (the rahmi.design pages).
// Measurements are taken from rahmi.design (Framer):
//   (wordmark follows the landing page instead; see below)
//   button 60px circle, rgba(64,64,64,.5) + 36px backdrop blur, two 28x2 lines 12px apart
//   menu: right-aligned 40px pills, 8px 24px padding, 8px gap, 12px under the button

const MENU_ITEMS = [
  { href: "/index", label: "Index" },
  { href: "/", label: "rahmihalaby.com" },
];

const glass =
  "bg-[rgba(64,64,64,0.5)] backdrop-blur-[36px] [-webkit-backdrop-filter:blur(36px)]";

export function DesignHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  // A closed menu must not be reachable by Tab or screen readers.
  // (React 18 has no `inert` prop, so set the attribute directly.)
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    if (open) nav.removeAttribute("inert");
    else nav.setAttribute("inert", "");
  }, [open]);

  // Close on route change.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While open: Escape closes, Tab cycles between the button and the menu links,
  // and a click outside closes.
  useEffect(() => {
    if (!open) return;

    const focusables = () =>
      [
        buttonRef.current,
        ...Array.from(navRef.current?.querySelectorAll<HTMLElement>("a") ?? []),
      ].filter((el): el is HTMLElement => !!el);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const inside = active && items.includes(active);
      if (e.shiftKey && (active === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || navRef.current?.contains(target)) return;
      close(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, close]);

  return (
    <>
    {/* Wordmark matches the landing page (/): 14px, tracking-wide, 32px from the left, 24px from the top. */}
    <Link
      href="/design"
      className="fixed left-8 top-6 z-50 font-sans text-sm font-normal uppercase tracking-wide text-[#0a0a0a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a0a0a]"
    >
      Rahmi Halaby
    </Link>
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto flex w-full max-w-[1920px] items-start justify-end p-4 min-[670px]:p-10">
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
          className={`${glass} relative h-[60px] w-[60px] rounded-full transition-colors hover:bg-[rgba(64,64,64,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a0a0a]`}
        >
          <span
            aria-hidden
            className={`absolute left-4 top-[23px] h-0.5 w-7 bg-[#fafafa] transition-transform duration-300 ease-out ${
              open ? "translate-y-[6px] rotate-45" : ""
            }`}
          />
          <span
            aria-hidden
            className={`absolute left-4 top-[35px] h-0.5 w-7 bg-[#fafafa] transition-transform duration-300 ease-out ${
              open ? "-translate-y-[6px] -rotate-45" : ""
            }`}
          />
        </button>

        <nav
          ref={navRef}
          id={menuId}
          aria-label="Site"
          className={`flex flex-col items-end gap-2 transition-[visibility] duration-0 ${open ? "visible" : "invisible delay-300"}`}
        >
          {MENU_ITEMS.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              style={{ transitionDelay: open ? `${i * 40}ms` : "0ms" }}
              className={`${glass} flex h-10 items-center rounded-full px-6 py-2 font-[Arial,sans-serif] text-base leading-6 tracking-[-0.02em] text-[#fafafa] transition-[opacity,transform,background-color] duration-300 ease-out hover:bg-[rgba(64,64,64,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a0a0a] ${
                open ? "translate-y-0 scale-100 opacity-100" : "-translate-y-2 scale-95 opacity-0"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
    </>
  );
}

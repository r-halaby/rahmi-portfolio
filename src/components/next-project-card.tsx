"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useRef } from "react";

// rahmi.design's closing card: the next project's image fills the screen (8px
// inset), growing from ~81% as it scrolls into view, with its title centred in white.
export function NextProjectCard({
  href,
  title,
  imageSrc,
}: {
  href: string;
  title: string;
  imageSrc: string | null;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.81, 1]);

  return (
    <Link
      ref={ref}
      href={href}
      aria-label={`Next project: ${title}`}
      className="group block h-[calc(100dvh-8px)] px-2 outline-none"
    >
      <motion.div
        style={{ scale: reduced ? 1 : scale }}
        className="relative h-full w-full origin-center overflow-hidden bg-neutral-900 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#0a0a0a]"
      >
        {imageSrc && (
          // eslint-disable-next-line @next/next/no-img-element -- Sanity CDN, sized via URL
          <img
            src={imageSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-[Arial,sans-serif] text-base leading-[1.2] tracking-[-0.02em] text-white">
          {title}
        </span>
      </motion.div>
    </Link>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { celebrateFrom } from "@/components/Cheers";

/**
 * A gift-wrapped parcel on the year's final round page. Clicking unties the gold ribbon, pops the
 * bow with a celebratory burst, and opens Årgang. Right-click / Cmd-click works like a normal link.
 * The cross hides it in this browser only; Årgang stays reachable from /historikk.
 */
export default function WrappedGift({ year, roundId }: { year: number; roundId: number }) {
  const router = useRouter();
  const ref = useRef<HTMLAnchorElement>(null);
  const [opening, setOpening] = useState(false);
  const [hidden, setHidden] = useState(false);
  const hideKey = `vl_argang_skjult_${year}`;
  useEffect(() => {
    if (localStorage.getItem(hideKey)) setHidden(true);
  }, [hideKey]);
  const href = `/wrapped/${year}?fra=${encodeURIComponent(`/runde/${roundId}`)}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (opening) {
      e.preventDefault();
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    setOpening(true);
    if (ref.current) celebrateFrom(ref.current);
    window.setTimeout(() => router.push(href), 460);
  };

  if (hidden) return null;

  const hide = () => {
    localStorage.setItem(hideKey, "1");
    setHidden(true);
  };

  return (
    <div className="relative">
      <Link
        ref={ref}
        href={href}
        onClick={handleClick}
        data-opening={opening ? "true" : undefined}
        className="gift-parcel group relative grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 overflow-hidden rounded-2xl bg-plum px-5 py-4 text-cream shadow-[0_18px_40px_-22px_rgba(44,10,20,0.9)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine sm:flex sm:px-6 sm:py-5 pr-12 sm:pr-16"
      >
        {/* Horizontal and vertical gold satin ribbons */}
        <span
          aria-hidden="true"
          className="gift-ribbon-x pointer-events-none absolute inset-x-0 top-1/2 h-[10px] -translate-y-1/2 bg-gradient-to-b from-gold-soft/80 via-gold to-gold/80 opacity-85"
        />
        <span
          aria-hidden="true"
          className="gift-ribbon-y pointer-events-none absolute inset-y-0 left-[2.6rem] w-[10px] -translate-x-1/2 bg-gradient-to-r from-gold-soft/80 via-gold to-gold/80 opacity-90 sm:left-[3.1rem]"
        />

        {/* Bow knot on the ribbon crossing */}
        <span
          aria-hidden="true"
          className="gift-bow relative z-10 row-span-2 flex h-12 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-14"
        >
          <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]" fill="none">
            {/* Left and right ribbon tails */}
            <path d="M30 34 18 56l7-3 5 5 3-22" fill="#a87928" />
            <path d="M34 34 46 56l-7-3-5 5-3-22" fill="#c2933a" />
            {/* Left and right loops */}
            <path
              d="M32 32C22 14 5 16 7 29c1.5 10 15 9 25 3Z"
              fill="#e7cf9c"
              stroke="#a87928"
              strokeWidth="1.6"
            />
            <path
              d="M32 32c10-18 27-16 25-3-1.5 10-15 9-25 3Z"
              fill="#c2933a"
              stroke="#946920"
              strokeWidth="1.6"
            />
            {/* Inner loop shading */}
            <path d="M31 31C23 21 13 22 14 28c.8 4.5 9 5 17 3Z" fill="#c2933a" opacity="0.65" />
            <path d="M33 31c8-10 18-9 17-3-.8 4.5-9 5-17 3Z" fill="#e7cf9c" opacity="0.45" />
            {/* Center knot */}
            <circle cx="32" cy="32" r="5.5" fill="#e7cf9c" stroke="#946920" strokeWidth="1.6" />
          </svg>
        </span>

        {/* Gift tag copy — sits cleanly on its own plum backing above the horizontal ribbon */}
        <span className="relative z-10 min-w-0 flex-1 rounded-xl bg-plum/95 px-3.5 py-2 shadow-[0_6px_18px_-10px_rgba(0,0,0,0.7)] ring-1 ring-gold/30">
          <span className="block font-display text-xl font-semibold text-balance sm:text-2xl">
            Årgang <span className="text-gold">{year}</span>
          </span>
          <span className="mt-0.5 block text-sm text-cream/80">
            Året oppsummert – vinnerne, rutene og din egen årgang.
          </span>
        </span>

        <span className="relative z-10 inline-flex shrink-0 items-center justify-self-start gap-1.5 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-plum shadow-[0_6px_16px_-8px_rgba(0,0,0,0.65)] transition-colors group-hover:bg-gold-soft">
          {opening ? "Pakker opp…" : "Pakk opp"}
          {!opening && (
            <svg
              viewBox="0 0 20 20"
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7.5 4.5 13 10l-5.5 5.5" />
            </svg>
          )}
        </span>
      </Link>
      <button
        type="button"
        onClick={hide}
        aria-label={`Skjul Årgang ${year}`}
        title="Skjul"
        className="absolute right-1 top-1 z-20 grid h-11 w-11 place-items-center rounded-full text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 5l10 10M15 5 5 15" />
        </svg>
      </button>
    </div>
  );
}

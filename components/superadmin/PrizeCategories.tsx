"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/adminApi";
import { vinmonopoletUrl } from "@/lib/vinmonopolet";
import { ErrorNote, IconExternal } from "@/components/admin/ui";

interface PrizeRow {
  id: number;
  roundId: number;
  roundTitle: string;
  year: number;
  rank: number;
  name: string;
  varenummer: string | null;
  category: string | null;
}

/** Fast one-click categorization for prizes (especially imported rounds) so Årgang's Kjelleren is complete. */
export default function PrizeCategories() {
  const [prizes, setPrizes] = useState<PrizeRow[] | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [onlyMissing, setOnlyMissing] = useState(true);
  const [year, setYear] = useState<number | "alle">("alle");
  const [savingId, setSavingId] = useState<number | null>(null);
  const [customFor, setCustomFor] = useState<number | null>(null);
  const [customVal, setCustomVal] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api("/api/superadmin/categories")
      .then((d) => {
        setPrizes(d.prizes);
        setCategories(d.categories);
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  const years = useMemo(() => {
    if (!prizes) return [];
    return [...new Set(prizes.map((p) => p.year))].sort((a, b) => b - a);
  }, [prizes]);

  const missingCount = useMemo(
    () => (prizes ?? []).filter((p) => !p.category && (year === "alle" || p.year === year)).length,
    [prizes, year],
  );

  const visible = useMemo(() => {
    if (!prizes) return [];
    return prizes.filter((p) => {
      if (year !== "alle" && p.year !== year) return false;
      if (onlyMissing && p.category) return false;
      return true;
    });
  }, [prizes, year, onlyMissing]);

  async function setCategory(id: number, category: string | null) {
    setSavingId(id);
    setError(null);
    try {
      const res = await api("/api/superadmin/categories", {
        method: "POST",
        body: JSON.stringify({ id, category }),
      });
      const saved: string | null = res.category ?? null;
      setPrizes((prev) => (prev ? prev.map((p) => (p.id === id ? { ...p, category: saved } : p)) : prev));
      if (saved && !categories.includes(saved)) setCategories((prev) => [...prev, saved]);
      if (customFor === id) {
        setCustomFor(null);
        setCustomVal("");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <Link
          href="/superadmin"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-plum/70 hover:text-wine"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12.5 4.5 7 10l5.5 5.5" />
          </svg>
          Tilbake til superadmin
        </Link>
        <div>
          <h1 className="font-display text-3xl font-semibold text-wine">Kategorier på premier</h1>
          <p className="mt-1 max-w-prose text-plum/70">
            Klikk på en kategori for å lagre med én gang. Kategoriene brukes i Kjelleren-kortet i Årgang.
          </p>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-plum/15 bg-white p-1 text-sm">
          <button
            type="button"
            onClick={() => setOnlyMissing(true)}
            className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
              onlyMissing ? "bg-wine text-cream" : "text-plum/70 hover:text-wine"
            }`}
          >
            Mangler kategori ({missingCount})
          </button>
          <button
            type="button"
            onClick={() => setOnlyMissing(false)}
            className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
              !onlyMissing ? "bg-wine text-cream" : "text-plum/70 hover:text-wine"
            }`}
          >
            Alle premier
          </button>
        </div>

        {years.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <button
              type="button"
              onClick={() => setYear("alle")}
              className={`rounded-full border px-3 py-1 font-medium transition-colors ${
                year === "alle"
                  ? "border-wine bg-wine/10 text-wine"
                  : "border-plum/15 bg-white text-plum/70 hover:border-wine/40 hover:text-wine"
              }`}
            >
              Alle år
            </button>
            {years.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYear(y)}
                className={`rounded-full border px-3 py-1 font-medium tabular-nums transition-colors ${
                  year === y
                    ? "border-wine bg-wine/10 text-wine"
                    : "border-plum/15 bg-white text-plum/70 hover:border-wine/40 hover:text-wine"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        )}
      </div>

      <ErrorNote>{error}</ErrorNote>

      {!prizes ? (
        <p className="text-sm text-plum/65">Laster premier…</p>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-plum/10 bg-white px-6 py-8 text-center">
          <p className="font-display text-xl font-semibold text-plum">
            {onlyMissing ? "Alle premier har kategori!" : "Ingen premier å vise."}
          </p>
          {onlyMissing && (
            <button
              type="button"
              onClick={() => setOnlyMissing(false)}
              className="mt-3 text-sm font-medium text-wine underline underline-offset-4"
            >
              Vis alle premier
            </button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-plum/10 overflow-hidden rounded-2xl border border-plum/10 bg-white">
          {visible.map((p) => {
            const busy = savingId === p.id;
            const poletUrl = vinmonopoletUrl(p.varenummer);
            return (
              <li key={p.id} className="space-y-3 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <span className="font-semibold text-plum">{p.name || `${p.rank}. premie`}</span>
                    <span className="ml-2 text-sm text-plum/60">
                      {p.roundTitle} · {p.rank}. premie
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    {poletUrl && (
                      <a
                        href={poletUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-wine underline-offset-4 hover:underline"
                      >
                        Polet <IconExternal className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {p.category && (
                      <span className="rounded-full bg-gold-soft/60 px-2.5 py-0.5 text-xs font-semibold text-plum">
                        {p.category}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {categories.map((cat) => {
                    const active = p.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        disabled={busy}
                        onClick={() => setCategory(p.id, active ? null : cat)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                          active
                            ? "border-wine bg-wine text-cream"
                            : "border-plum/15 bg-cream/60 text-plum/80 hover:border-wine hover:text-wine"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}

                  {customFor === p.id ? (
                    <form
                      className="inline-flex items-center gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (customVal.trim()) void setCategory(p.id, customVal.trim());
                      }}
                    >
                      <input
                        type="text"
                        value={customVal}
                        onChange={(e) => setCustomVal(e.target.value)}
                        placeholder="Egen kategori…"
                        maxLength={60}
                        autoFocus
                        className="w-36 rounded-full border border-plum/25 bg-white px-3 py-1 text-xs text-plum focus:border-wine focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={busy || !customVal.trim()}
                        className="rounded-full bg-wine px-3 py-1 text-xs font-semibold text-cream disabled:opacity-50"
                      >
                        Lagre
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setCustomFor(p.id);
                        setCustomVal(p.category ?? "");
                      }}
                      className="rounded-full border border-dashed border-plum/25 px-3 py-1 text-xs font-medium text-plum/65 hover:border-wine hover:text-wine"
                    >
                      + Annet
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

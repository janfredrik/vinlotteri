import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { roundYear } from "@/lib/datetime";
import { badRequest, guardSuper } from "@/lib/http";
import { listRounds } from "@/lib/repo";
import { notifyRound } from "@/lib/events";
import { logAudit } from "@/lib/audit";
import { readMe } from "@/lib/me-cookie";
import { requestIp } from "@/lib/request-ip";

export const dynamic = "force-dynamic";

export interface CategoryPrizeRow {
  id: number;
  roundId: number;
  roundTitle: string;
  year: number;
  rank: number;
  name: string;
  varenummer: string | null;
  category: string | null;
}

const DEFAULT_CATEGORIES = [
  "Rødvin",
  "Hvitvin",
  "Musserende vin",
  "Rosévin",
  "Øl",
  "Sider",
  "Brennevin",
  "Alkoholfritt",
];

function loadPrizes(): { prizes: CategoryPrizeRow[]; categories: string[] } {
  const rounds = listRounds();
  const roundMap = new Map(rounds.map((r, order) => [r.id, { round: r, order }]));
  const raw = db
    .prepare("SELECT id, round_id, rank, name, varenummer, category FROM prizes ORDER BY rank ASC, id ASC")
    .all() as {
    id: number;
    round_id: number;
    rank: number;
    name: string;
    varenummer: string | null;
    category: string | null;
  }[];

  const prizes: CategoryPrizeRow[] = [];
  const seenCats = new Set<string>(DEFAULT_CATEGORIES);

  for (const row of raw) {
    const entry = roundMap.get(Number(row.round_id));
    if (!entry) continue;
    const cat = row.category?.trim() || null;
    if (cat) seenCats.add(cat);
    prizes.push({
      id: Number(row.id),
      roundId: Number(row.round_id),
      roundTitle: entry.round.title || `Runde ${entry.round.id}`,
      year: roundYear(entry.round),
      rank: Number(row.rank),
      name: row.name || "",
      varenummer: row.varenummer || null,
      category: cat,
    });
  }

  prizes.sort((a, b) => {
    const oa = roundMap.get(a.roundId)?.order ?? 0;
    const ob = roundMap.get(b.roundId)?.order ?? 0;
    return oa - ob || a.rank - b.rank || a.id - b.id;
  });

  return { prizes, categories: [...seenCats] };
}

export async function GET() {
  const denied = await guardSuper();
  if (denied) return denied;
  return NextResponse.json(loadPrizes());
}

/** Update a prize's category: { id: number, category: string | null }. */
export async function POST(req: Request) {
  const denied = await guardSuper();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return badRequest("Ugyldig premie-ID.");

  const existing = db
    .prepare("SELECT id, round_id, name, category FROM prizes WHERE id = ?")
    .get(id) as { id: number; round_id: number; name: string; category: string | null } | undefined;
  if (!existing) return badRequest("Fant ikke premien.");

  const rawCat = body.category;
  const category = typeof rawCat === "string" && rawCat.trim() ? rawCat.trim().slice(0, 60) : null;

  db.prepare("UPDATE prizes SET category = ? WHERE id = ?").run(category, id);
  const roundId = Number(existing.round_id);
  notifyRound(roundId);
  logAudit({
    roundId,
    actor: await readMe(),
    ip: await requestIp(),
    action: "prizeCategory",
    summary: category
      ? `Superadmin satte kategori «${category}» på ${existing.name || `premie #${id}`}`
      : `Superadmin fjernet kategori på ${existing.name || `premie #${id}`}`,
    details: { prizeId: id, before: existing.category ?? null, after: category },
  });

  return NextResponse.json({ ok: true, id, category });
}

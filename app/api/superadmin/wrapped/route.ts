import { NextResponse } from "next/server";
import { badRequest, guardSuper } from "@/lib/http";
import { logAudit } from "@/lib/audit";
import { readMe } from "@/lib/me-cookie";
import { requestIp } from "@/lib/request-ip";
import { FIRST_WRAPPED_YEAR, setWrappedFinalRound, wrappedYears } from "@/lib/wrapped";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await guardSuper();
  if (denied) return denied;
  return NextResponse.json({ years: wrappedYears(), first: FIRST_WRAPPED_YEAR });
}

/** Choose (or clear) a year's final round: { year: number, finalRoundId: number | null }. */
export async function POST(req: Request) {
  const denied = await guardSuper();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const year = Number(body.year);
  const entry = wrappedYears().find((y) => y.year === year);
  if (!entry) return badRequest(`Årgang finnes fra ${FIRST_WRAPPED_YEAR}, for år med runder.`);

  const rawId = body.finalRoundId;
  const finalRoundId = rawId == null || rawId === "" ? null : Number(rawId);
  let chosenTitle: string | null = null;
  if (finalRoundId != null) {
    const match = entry.rounds.find((r) => r.id === finalRoundId);
    if (!match) return badRequest("Valgt runde tilhører ikke dette året.");
    chosenTitle = match.title || `Runde ${match.id}`;
  }

  setWrappedFinalRound(year, finalRoundId);
  logAudit({
    roundId: finalRoundId,
    actor: await readMe(),
    ip: await requestIp(),
    action: "wrappedFinalRound",
    summary:
      finalRoundId != null
        ? `Superadmin satte «${chosenTitle}» som årets siste runde for ${year}`
        : `Superadmin fjernet valg av årets siste runde for ${year}`,
  });
  return NextResponse.json({ ok: true, years: wrappedYears() });
}

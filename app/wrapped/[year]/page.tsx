import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { readMe } from "@/lib/me-cookie";
import { isSuper } from "@/lib/http";
import { qrDataUri } from "@/lib/vipps";
import { buildPersonWrap, buildYearWrap, isWrappedOpen, loadYear, wrappedYears } from "@/lib/wrapped";
import WrappedStory from "@/components/wrapped/WrappedStory";

export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#2c0a14" };

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }): Promise<Metadata> {
  return { title: `Årgang ${(await params).year} – Vinlotteri` };
}

function safeBackHref(raw: string | string[] | undefined, year: number): string {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (typeof val === "string" && val.startsWith("/") && !val.startsWith("//")) return val;
  return `/historikk?ar=${year}`;
}

export default async function WrappedPage({
  params,
  searchParams,
}: {
  params: Promise<{ year: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const year = Number((await params).year);
  // The superadmin can look at a year before releasing it.
  const visible = isWrappedOpen(year) || ((await isSuper()) && wrappedYears().some((y) => y.year === year));
  if (!Number.isInteger(year) || !visible) notFound();
  const { rounds, earlier } = loadYear(year);
  if (!rounds.length) notFound();

  const sp = await searchParams;
  const big = sp.vis === "storskjerm";
  const backHref = safeBackHref(sp.fra, year);
  const backLabel = backHref.startsWith("/runde/") ? "Tilbake til runden" : "Se historikken";

  let qr: string | null = null;
  if (big) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
    if (host) qr = await qrDataUri(`${proto}://${host}/wrapped/${year}`);
  }

  const me = big ? null : await readMe();
  return (
    <WrappedStory
      wrap={buildYearWrap(year, rounds, earlier)}
      person={me ? buildPersonWrap(me, rounds, earlier) : null}
      me={me}
      big={big}
      qr={qr}
      backHref={backHref}
      backLabel={backLabel}
    />
  );
}

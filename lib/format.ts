/** Longest name shown in a grid square before it's cut off. */
export const NAME_DISPLAY_MAX = 7;

/** Longest buyer name accepted by the server and forms (matches profiles and name cleanup). */
export const BUYER_NAME_MAX = 40;

export function gridLabel(name: string | null | undefined, max = NAME_DISPLAY_MAX): string | null {
  if (!name) return null;
  const t = name.trim();
  // Cut by characters, not UTF-16 units, so an emoji at the edge isn't split in half.
  return [...t].length <= max ? t : [...t].slice(0, max).join("");
}

/** 169.9 -> "169,90", 170 -> "170" (Norwegian decimal comma). */
export function formatPrice(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",");
}

/** Parse a user-typed Norwegian price ("199", "169,90", "199,-", "1 299 kr"). Empty -> null. */
export function parsePrice(raw: string): { ok: true; value: number | null } | { ok: false; error: string } {
  const t = raw.trim();
  if (!t) return { ok: true, value: null };
  const cleaned = t
    .replace(/^kr\.?\s*/i, "")
    .replace(/\s*kr\.?$/i, "")
    .replace(/[,.\s]*[-–—]\s*$/, "")
    .replace(/[\s\u00A0]+/g, "")
    .replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return { ok: false, error: "Ugyldig pris – skriv et tall, f.eks. 199 eller 169,90." };
  }
  const n = Number(cleaned);
  if (!Number.isFinite(n)) {
    return { ok: false, error: "Ugyldig pris – skriv et tall, f.eks. 199 eller 169,90." };
  }
  return { ok: true, value: Math.round(n * 100) / 100 };
}

/** Whole kroner for the ledger, with a real minus sign: "kr 119", "kr −70". */
export function kr(n: number): string {
  return `kr ${n < 0 ? "−" : ""}${Math.abs(n)}`;
}

/** How names are compared everywhere: case and extra spaces don't matter. */
export function normName(s: string): string {
  return (s || "").trim().toLowerCase().replace(/\s+/g, " ");
}

/** The profile square's text: short names ("JF", "ef") as they are, joined-up names by their
 *  capitals ("OlaN" -> "ON", "KariAnne" -> "KA"), otherwise the first letter of the first two
 *  words ("Per H" -> "PH", "Nora" -> "N"). */
export function initials(name: string): string {
  const t = name.trim().replace(/\s+/g, " ");
  if (!t) return "?";
  if (!t.includes(" ") && t.length <= 3) return t.toLocaleUpperCase("nb-NO");
  if (!t.includes(" ")) {
    const caps = [...t].filter((ch, i) => i > 0 && /\p{Lu}/u.test(ch));
    if (caps.length) return ([...t][0] + caps[0]).toLocaleUpperCase("nb-NO");
  }
  return t
    .split(" ")
    .slice(0, 2)
    .map((w) => [...w][0])
    .join("")
    .toLocaleUpperCase("nb-NO");
}

/** Phone numbers in pairs, the Norwegian main rule: "95882004" -> "95 88 20 04". Anything that
 *  isn't eight digits is left as it is. */
export function formatPhone(n: string): string {
  return /^\d{8}$/.test(n) ? n.replace(/(\d{2})(?=\d)/g, "$1 ") : n;
}

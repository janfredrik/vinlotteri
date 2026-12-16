import { describe, expect, it } from "vitest";
import { FEW_LEFT, openedWrappedLine, seasonGreeting, shouldNudge, shouldWarnFewLeft } from "./notify";

// Friday 2026-10-16, local time.
const at = (h: number, m: number) => new Date(2026, 9, 16, h, m);
const closeAt = (h: number) => at(h, 0).toISOString();

describe("shouldNudge", () => {
  const base = { sales_close_at: closeAt(14), sold: 17, total: 36 };

  it("nudges at 11 when less than half is sold", () => {
    expect(shouldNudge(base, at(11, 0))).toBe(true);
    expect(shouldNudge(base, at(11, 29))).toBe(true);
  });

  it("stays quiet at half or more", () => {
    expect(shouldNudge({ ...base, sold: 18 }, at(11, 0))).toBe(false);
    expect(shouldNudge({ ...base, total: 0, sold: 0 }, at(11, 0))).toBe(false);
  });

  it("only in the 11:00 window", () => {
    expect(shouldNudge(base, at(10, 59))).toBe(false);
    expect(shouldNudge(base, at(11, 30))).toBe(false);
    expect(shouldNudge(base, at(12, 0))).toBe(false);
  });

  it("only on the day sales close", () => {
    expect(shouldNudge(base, new Date(2026, 9, 15, 11, 0))).toBe(false);
    expect(shouldNudge(base, new Date(2026, 9, 13, 11, 0))).toBe(false);
    expect(shouldNudge({ ...base, sales_close_at: null }, at(11, 0))).toBe(false);
  });

  it("leaves the last hour to the closing reminder, and closed sales alone", () => {
    expect(shouldNudge({ ...base, sales_close_at: closeAt(12) }, at(11, 0))).toBe(false);
    expect(shouldNudge({ ...base, sales_close_at: closeAt(10) }, at(11, 0))).toBe(false);
  });
});

describe("shouldWarnFewLeft", () => {
  const base = { sales_close_at: closeAt(15), free: FEW_LEFT, total: 36 };

  it("warns at 8 free or fewer, but not when sold out", () => {
    expect(shouldWarnFewLeft(base, at(11, 0))).toBe(true);
    expect(shouldWarnFewLeft({ ...base, free: 1 }, at(11, 0))).toBe(true);
    expect(shouldWarnFewLeft({ ...base, free: 9 }, at(11, 0))).toBe(false);
    expect(shouldWarnFewLeft({ ...base, free: 0 }, at(11, 0))).toBe(false);
    expect(shouldWarnFewLeft({ ...base, free: 0, total: 0 }, at(11, 0))).toBe(false);
  });

  it("only before sales close, and also without a deadline", () => {
    expect(shouldWarnFewLeft(base, at(15, 0))).toBe(false);
    expect(shouldWarnFewLeft({ ...base, sales_close_at: null }, at(11, 0))).toBe(true);
  });
});

describe("seasonGreeting", () => {
  it("greets with the round's theme", () => {
    expect(seasonGreeting("halloween")).toBe("🎃 Knask eller knep!");
    expect(seasonGreeting("julekveld")).toBe("🌟 God jul og godt nyttår!");
  });

  it("leaves plain jul out of Teams", () => {
    expect(seasonGreeting("jul")).toBeNull();
  });

  it("says nothing without a theme", () => {
    expect(seasonGreeting("none")).toBeNull();
    expect(seasonGreeting("auto")).toBeNull();
    expect(seasonGreeting(null)).toBeNull();
  });
});

describe("openedWrappedLine", () => {
  it("mentions the year and points to the round page", () => {
    expect(openedWrappedLine(2026)).toContain("Årgang 2026");
    expect(openedWrappedLine(2026)).toContain("rundesiden");
  });
});

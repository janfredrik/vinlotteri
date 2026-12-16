import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "vinlotteri-notify-"));
process.env.DB_PATH = join(dir, "test.sqlite");
process.env.TEAMS_WEBHOOK_URL = "https://example.invalid/hook";

const { db } = await import("./db");
const repo = await import("./repo");
const { checkDeadlines } = await import("./notify");

const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
vi.stubGlobal("fetch", fetchMock);

/** Titles of the Teams cards posted so far. */
const posted = () =>
  fetchMock.mock.calls.map((c) => JSON.parse((c as unknown as [string, { body: string }])[1].body).attachments[0].content.body[0].text as string);

/** Marks all but `free` squares of the round as sold. */
function leaveFree(roundId: number, free: number) {
  db.prepare("UPDATE cells SET status = 'available' WHERE round_id = ?").run(roundId);
  db.prepare(
    "UPDATE cells SET status = 'sold' WHERE id IN (SELECT id FROM cells WHERE round_id = ? ORDER BY id LIMIT 36 - ?)",
  ).run(roundId, free);
}

const now = Date.parse("2026-12-16T10:00:00Z");
let id: number;

beforeEach(() => {
  fetchMock.mockClear();
  id = repo.createRound({ title: "Julekveld", sales_close_at: "2026-12-18T14:00:00.000Z" });
  repo.setRoundStatus(id, "open");
});

afterAll(() => {
  vi.unstubAllGlobals();
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("bare 8 lodd igjen", () => {
  it("posts once when the round crosses 8 free, not again on later checks", () => {
    leaveFree(id, 9);
    checkDeadlines(now);
    expect(posted()).toEqual([]);

    leaveFree(id, 8);
    checkDeadlines(now);
    leaveFree(id, 3);
    checkDeadlines(now);
    expect(posted()).toEqual(["🍷 Bare 8 lodd igjen – Julekveld"]);
  });

  it("counts only free squares, so reserved ones are already gone", () => {
    leaveFree(id, 8);
    db.prepare("UPDATE cells SET status = 'held' WHERE round_id = ? AND status = 'sold'").run(id);
    checkDeadlines(now);
    expect(posted()).toEqual(["🍷 Bare 8 lodd igjen – Julekveld"]);
  });

  it("stays quiet once sales are closed or the round is drawn", () => {
    leaveFree(id, 5);
    repo.setRoundStatus(id, "closed");
    checkDeadlines(now);
    repo.setRoundStatus(id, "drawn");
    checkDeadlines(now);
    expect(posted()).toEqual([]);
  });
});

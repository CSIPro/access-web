import { describe, expect, it } from "vitest";

import type { RankingEntry } from "@/hooks/use-room-analytics";

import { canViewAnalytics, getChange, rankPeople } from "./analytics";

const createEntry = (
  firstName: string,
  [accesses, daysAttended, bestWeek]: [number, number, number],
  isFormerMember = false,
): RankingEntry => ({
  person: { id: firstName, firstName, lastName: "", isFormerMember },
  accesses,
  daysAttended,
  bestWeek: { start: "2026-07-01", end: "2026-07-05", accesses: bestWeek },
});

const ranking = [
  createEntry("Ana", [30, 5, 9]),
  createEntry("Beto", [20, 8, 9], true),
  createEntry("Carla", [20, 8, 12]),
  createEntry("Diego", [10, 2, 3]),
];

const summarize = (...args: Parameters<typeof rankPeople>) =>
  rankPeople(...args).map(({ person, position }) => [
    position,
    person.firstName,
  ]);

describe("ranking", () => {
  it("shares a position between ties and skips the next one", () => {
    expect(summarize(ranking, "accesses")).toEqual([
      [1, "Ana"],
      [2, "Beto"],
      [2, "Carla"],
      [4, "Diego"],
    ]);
  });

  it("sorts again for each mode", () => {
    expect(summarize(ranking, "daysAttended")).toEqual([
      [1, "Beto"],
      [1, "Carla"],
      [3, "Ana"],
      [4, "Diego"],
    ]);
    expect(summarize(ranking, "bestWeek")).toEqual([
      [1, "Carla"],
      [2, "Ana"],
      [2, "Beto"],
      [4, "Diego"],
    ]);
  });

  it("recalculates positions without former members", () => {
    expect(
      summarize(ranking, "daysAttended", { hideFormerMembers: true }),
    ).toEqual([
      [1, "Carla"],
      [2, "Ana"],
      [3, "Diego"],
    ]);
  });
});

describe("change against the previous period", () => {
  it.each([
    [150, 100, "up", "+50%"],
    [50, 100, "down", "-50%"],
    [100, 100, "same", null],
    [0, 0, "same", null],
    [5, 0, "up", null],
    [0, 5, "down", "-100%"],
    [1001, 1000, "up", "menos de +1%"],
  ])("compares %i with %i", (current, previous, direction, percent) => {
    expect(getChange(current, previous)).toEqual({ direction, percent });
  });
});

describe("permission", () => {
  it("is for level 40 and up, or root", () => {
    expect(canViewAnalytics({ role: { level: 39 } })).toBe(false);
    expect(canViewAnalytics({ role: { level: 40 } })).toBe(true);
    expect(canViewAnalytics({ isRoot: true })).toBe(true);
    expect(canViewAnalytics({})).toBe(false);
  });
});

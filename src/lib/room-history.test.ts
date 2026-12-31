import { describe, expect, it } from "vitest";

import {
  compareSemesters,
  getAccumulated,
  getLevelIndex,
  getLevels,
  getSemesterProgress,
} from "./room-history";

describe("levels of the calendar", () => {
  it("puts about as many days in each level", () => {
    const levels = getLevels([1, 2, 3, 4, 5, 6, 7, 8, 9, 100]);

    expect(levels).toEqual([
      { from: 1, to: 2 },
      { from: 3, to: 4 },
      { from: 5, to: 6 },
      { from: 7, to: 8 },
      { from: 9, to: null },
    ]);
    expect(getLevelIndex(2, levels)).toBe(0);
    expect(getLevelIndex(3, levels)).toBe(1);
    expect(getLevelIndex(100, levels)).toBe(4);
  });

  it("uses fewer levels when many days have the same count", () => {
    expect(getLevels([1, 1, 1, 1, 2])).toEqual([
      { from: 1, to: 1 },
      { from: 2, to: null },
    ]);
    expect(getLevels([3, 3])).toEqual([{ from: 1, to: null }]);
    expect(getLevels([])).toEqual([]);
  });
});

describe("semesters against each other", () => {
  const today = "2026-07-03";
  const semesters = getSemesterProgress(
    [
      { day: "2025-12-31", accesses: 5, people: 1 },
      { day: "2026-01-01", accesses: 2, people: 1 },
      { day: "2026-01-03", accesses: 1, people: 1 },
      { day: "2026-07-01", accesses: 4, people: 1 },
      { day: "2026-07-03", accesses: 1, people: 1 },
    ],
    { firstDay: "2025-12-31", today },
  );
  const [first, second, current] = semesters;

  it("accumulates from the first day of each one until today", () => {
    expect(semesters.map(({ start }) => start)).toEqual([
      "2025-07-01",
      "2026-01-01",
      "2026-07-01",
    ]);
    expect(second.accumulated.slice(0, 4)).toEqual([2, 2, 3, 3]);
    expect(second.accumulated).toHaveLength(181);
    expect(current.accumulated).toEqual([4, 4, 5]);
  });

  it("keeps the final total after a shorter semester ends", () => {
    expect(getAccumulated(second, 183)).toBe(3);
    expect(getAccumulated(first, 183)).toBe(5);
  });

  it("ranks the chosen semester on the same day", () => {
    expect(compareSemesters(semesters, second, 0, today)).toEqual({
      accesses: 2,
      position: 2,
      semesterCount: 3,
      leader: current,
    });
  });

  it("doesn't compare a day the current semester hasn't reached", () => {
    expect(compareSemesters(semesters, current, 3, today)).toBeNull();
    expect(compareSemesters(semesters, second, 183, today)).toEqual({
      accesses: 3,
      position: 2,
      semesterCount: 2,
      leader: first,
    });
  });
});

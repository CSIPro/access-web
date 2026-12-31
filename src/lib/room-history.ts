import type { DayActivity } from "@/hooks/use-room-analytics";

import {
  Day,
  DayRange,
  daysBetween,
  getPeriodRange,
  listPeriods,
} from "./analytics-period";

export interface Level {
  /** Both ends are inclusive. The last level has no end. */
  from: number;
  to: number | null;
}

/**
 * Splits the counts into up to five levels with about as many days in each, so
 * one exceptional day doesn't leave the rest looking empty. There are fewer
 * levels when many days have the same count.
 */
export const getLevels = (counts: number[]): Level[] => {
  if (counts.length === 0) return [];

  const sorted = [...counts].sort((a, b) => a - b);
  const highest = sorted[sorted.length - 1];
  const limits = [0.2, 0.4, 0.6, 0.8]
    .map((fraction) => sorted[Math.floor((sorted.length - 1) * fraction)])
    .filter((limit, index, all) => limit < highest && limit !== all[index - 1]);

  return [...limits, null].map((to, index) => ({
    from: index === 0 ? 1 : limits[index - 1] + 1,
    to,
  }));
};

/** Position in `levels`, from 0. */
export const getLevelIndex = (count: number, levels: Level[]) =>
  levels.findIndex(({ to }) => to === null || count <= to);

export interface SemesterProgress extends DayRange {
  /** Entries since the semester began, one per day, up to today. */
  accumulated: number[];
}

export const getSemesterProgress = (
  days: DayActivity[],
  { firstDay, today }: { firstDay: Day; today: Day },
): SemesterProgress[] => {
  const semesters = listPeriods("semester", { start: firstDay, end: today });
  const counts = new Map(days.map(({ day, accesses }) => [day, accesses]));

  return semesters.map((start) => {
    const range = getPeriodRange("semester", start);
    const length =
      daysBetween(start, range.end < today ? range.end : today) + 1;
    const accumulated = new Array<number>(length).fill(0);

    for (const [day, accesses] of counts) {
      if (day >= start && day <= range.end) {
        // A phone with a slow clock can get entries from its tomorrow.
        accumulated[Math.min(daysBetween(start, day), length - 1)] += accesses;
      }
    }

    for (let index = 1; index < length; index++) {
      accumulated[index] += accumulated[index - 1];
    }

    return { ...range, accumulated };
  });
};

/** The total on a day of the semester, or the final one if it was shorter. */
export const getAccumulated = (
  { accumulated }: SemesterProgress,
  dayIndex: number,
) => accumulated[Math.min(dayIndex, accumulated.length - 1)];

export interface SemesterComparison {
  accesses: number;
  position: number;
  /** How many semesters have reached that day. */
  semesterCount: number;
  leader: SemesterProgress;
}

/** null when the semester hasn't reached that day. */
export const compareSemesters = (
  semesters: SemesterProgress[],
  selected: SemesterProgress,
  dayIndex: number,
  today: Day,
): SemesterComparison | null => {
  const hasReachedDay = ({ end, accumulated }: SemesterProgress) =>
    end < today || dayIndex < accumulated.length;

  if (!hasReachedDay(selected)) return null;

  const accesses = getAccumulated(selected, dayIndex);
  const rivals = semesters.filter(hasReachedDay);
  const totals = rivals.map((semester) => getAccumulated(semester, dayIndex));

  return {
    accesses,
    position: totals.filter((total) => total > accesses).length + 1,
    semesterCount: rivals.length,
    leader: rivals[totals.indexOf(Math.max(...totals))],
  };
};

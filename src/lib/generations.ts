import type { PersonActivity } from "@/hooks/use-room-analytics";

import { Day, getSemesterStart } from "./analytics-period";

/** Entries of a person in a semester, by its first day. */
const countInSemester = ({ months }: PersonActivity, semester: Day) =>
  months.reduce(
    (total, { month, accesses }) =>
      getSemesterStart(month) === semester ? total + accesses : total,
    0,
  );

export interface SemesterPeople {
  semester: Day;
  /** People whose first entry was in this semester. */
  newcomers: number;
  returning: number;
}

export const countNewcomers = (
  people: PersonActivity[],
  semesters: Day[],
): SemesterPeople[] =>
  semesters.map((semester) => {
    const present = people.filter(
      (person) => countInSemester(person, semester) > 0,
    );
    const newcomers = present.filter(
      ({ firstDay }) => getSemesterStart(firstDay) === semester,
    ).length;

    return { semester, newcomers, returning: present.length - newcomers };
  });

export interface Generation {
  /** The semester of their first entry. */
  semester: Day;
  size: number;
  /** One per semester since the first, with who came by number of entries. */
  attendance: { semester: Day; people: PersonActivity[] }[];
}

/** People grouped by the semester of their first entry. */
export const getGenerations = (
  people: PersonActivity[],
  semesters: Day[],
): Generation[] =>
  semesters.map((semester, index) => {
    const members = people.filter(
      ({ firstDay }) => getSemesterStart(firstDay) === semester,
    );

    return {
      semester,
      size: members.length,
      attendance: semesters.slice(index).map((later) => ({
        semester: later,
        people: members
          .map((person) => ({ person, count: countInSemester(person, later) }))
          .filter(({ count }) => count > 0)
          .sort((a, b) => b.count - a.count)
          .map(({ person }) => person),
      })),
    };
  });

export const PEOPLE_ORDERS = ["firstDay", "daysAttended", "lastDay"] as const;

export type PeopleOrder = (typeof PEOPLE_ORDERS)[number];

const COMPARE: Record<
  PeopleOrder,
  (a: PersonActivity, b: PersonActivity) => number
> = {
  firstDay: (a, b) => a.firstDay.localeCompare(b.firstDay),
  daysAttended: (a, b) => b.daysAttended - a.daysAttended,
  lastDay: (a, b) => b.lastDay.localeCompare(a.lastDay),
};

/**
 * With a `limit`, keeps the people with the most days whatever the order they
 * are listed in.
 */
export const orderPeople = (
  people: PersonActivity[],
  order: PeopleOrder,
  limit = people.length,
) =>
  [...people].sort(COMPARE.daysAttended).slice(0, limit).sort(COMPARE[order]);

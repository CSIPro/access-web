import { describe, expect, it } from "vitest";

import type { PersonActivity } from "@/hooks/use-room-analytics";

import { countNewcomers, getGenerations, orderPeople } from "./generations";

const createPerson = (
  firstName: string,
  daysAttended: number,
  months: [month: string, accesses: number][],
): PersonActivity => ({
  person: { id: firstName, firstName, lastName: "", isFormerMember: false },
  firstDay: months[0][0],
  lastDay: months[months.length - 1][0],
  daysAttended,
  months: months.map(([month, accesses]) => ({ month, days: 1, accesses })),
});

const people = [
  createPerson("Ana", 9, [
    ["2025-02-01", 3],
    ["2026-03-01", 1],
  ]),
  createPerson("Beto", 5, [
    ["2025-06-01", 2],
    ["2025-07-01", 1],
    ["2026-01-01", 4],
  ]),
  createPerson("Carla", 7, [["2025-12-01", 2]]),
];
const semesters = ["2025-01-01", "2025-07-01", "2026-01-01"];

const getNames = (list: PersonActivity[]) =>
  list.map(({ person }) => person.firstName);

describe("generations", () => {
  it("separates who is new from who had come before", () => {
    expect(countNewcomers(people, semesters)).toEqual([
      { semester: "2025-01-01", newcomers: 2, returning: 0 },
      { semester: "2025-07-01", newcomers: 1, returning: 1 },
      { semester: "2026-01-01", newcomers: 0, returning: 2 },
    ]);
  });

  it("follows each generation, also after a semester away", () => {
    const [first, second, third] = getGenerations(people, semesters);

    expect(first.size).toBe(2);
    expect(first.attendance.map((cell) => getNames(cell.people))).toEqual([
      ["Ana", "Beto"],
      ["Beto"],
      ["Beto", "Ana"],
    ]);
    expect(second.attendance.map((cell) => getNames(cell.people))).toEqual([
      ["Carla"],
      [],
    ]);
    expect(third.size).toBe(0);
  });

  it("keeps the people with the most days in any order", () => {
    expect(getNames(orderPeople(people, "firstDay"))).toEqual([
      "Ana",
      "Beto",
      "Carla",
    ]);
    expect(getNames(orderPeople(people, "firstDay", 2))).toEqual([
      "Ana",
      "Carla",
    ]);
    expect(getNames(orderPeople(people, "lastDay", 2))).toEqual([
      "Ana",
      "Carla",
    ]);
  });
});

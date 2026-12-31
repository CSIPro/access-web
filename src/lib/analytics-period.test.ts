import { afterEach, describe, expect, it, vi } from "vitest";

import {
  addDays,
  clampDay,
  daysBetween,
  formatEntryTime,
  formatLongDay,
  formatMinutes,
  formatMonthYear,
  formatPeriod,
  formatRange,
  formatSemester,
  formatWeekdayHour,
  getPeriodNavigation,
  getPeriodRange,
  getRoomDay,
  getSemesterStart,
  getWeekday,
  isDay,
  isInProgress,
  listPeriods,
  ROOM_HOURS,
} from "./analytics-period";

const today = "2026-12-24";
const bounds = { firstDay: "2023-08-14", today };

describe("days", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts only days that exist", () => {
    expect(isDay("2024-02-29")).toBe(true);
    expect(isDay("2026-02-29")).toBe(false);
    expect(isDay("2026-13-01")).toBe(false);
    expect(isDay("2026-1-1")).toBe(false);
    expect(isDay("hoy")).toBe(false);
    expect(isDay(null)).toBe(false);
  });

  it.each(["America/Hermosillo", "Pacific/Kiritimati", "UTC"])(
    "keeps the calendar day when the browser is in %s",
    (timeZone) => {
      vi.stubEnv("TZ", timeZone);

      expect(formatLongDay("2026-12-01")).toBe("martes 1 de diciembre de 2026");
      expect(getWeekday("2026-12-01")).toBe(2);
      expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    },
  );

  it("starts the room's day at 5 a.m. in Hermosillo", () => {
    expect(getRoomDay(new Date("2026-12-25T11:59:59Z"))).toBe("2026-12-24");
    expect(getRoomDay(new Date("2026-12-25T12:00:00Z"))).toBe("2026-12-25");
  });

  it("numbers weekdays from Monday to Sunday", () => {
    expect(getWeekday("2026-12-21")).toBe(1);
    expect(getWeekday("2026-12-27")).toBe(7);
  });
});

describe("period ranges", () => {
  it.each([
    ["week", "2026-12-27", "2026-12-21", "2026-12-27"],
    ["week", "2027-01-01", "2026-12-28", "2027-01-03"],
    ["month", "2024-02-10", "2024-02-01", "2024-02-29"],
    ["month", "2026-12-24", "2026-12-01", "2026-12-31"],
    ["semester", "2026-06-30", "2026-01-01", "2026-06-30"],
    ["semester", "2026-07-01", "2026-07-01", "2026-12-31"],
    ["year", "2026-05-05", "2026-01-01", "2026-12-31"],
  ] as const)("finds the %s of %s", (type, day, start, end) => {
    expect(getPeriodRange(type, day)).toEqual({ start, end });
  });
});

describe("period navigation", () => {
  it("does not go past the current period", () => {
    for (const type of ["week", "month", "semester", "year"] as const) {
      expect(getPeriodNavigation(type, today, bounds).next).toBeNull();
    }
  });

  it("goes back across a year", () => {
    expect(getPeriodNavigation("semester", "2026-03-01", bounds).previous).toBe(
      "2025-07-01",
    );
  });

  it("lands on today when it returns to the current period", () => {
    expect(getPeriodNavigation("month", "2026-11-01", bounds).next).toBe(today);
  });

  it("lands on the start of a past period", () => {
    expect(getPeriodNavigation("month", "2026-01-15", bounds).next).toBe(
      "2026-02-01",
    );
  });

  it("stops at the period of the first entry", () => {
    expect(getPeriodNavigation("month", "2023-09-10", bounds).previous).toBe(
      "2023-08-14",
    );
    expect(
      getPeriodNavigation("month", "2023-08-14", bounds).previous,
    ).toBeNull();
  });

  it("has nowhere to go back to while the first day is unknown", () => {
    expect(
      getPeriodNavigation("month", "2026-11-01", { today }).previous,
    ).toBeNull();
  });

  it("has no arrows for the whole history", () => {
    expect(getPeriodNavigation("all", "2025-01-01", bounds)).toEqual({
      previous: null,
      next: null,
    });
  });

  it("keeps a day from the address inside the room's history", () => {
    expect(clampDay("2030-01-01", bounds)).toBe(today);
    expect(clampDay("2020-01-01", bounds)).toBe("2023-08-14");
    expect(clampDay("2025-01-01", bounds)).toBe("2025-01-01");
    expect(clampDay("2020-01-01", { firstDay: null, today })).toBe(
      "2020-01-01",
    );
  });
});

describe("labels", () => {
  it("shows ranges as they come, without assuming 7 days", () => {
    expect(formatRange({ start: "2026-07-01", end: "2026-07-05" })).toBe(
      "1 al 5 jul",
    );
    expect(formatRange({ start: "2026-06-29", end: "2026-07-05" })).toBe(
      "29 jun al 5 jul",
    );
    expect(formatRange({ start: "2026-07-01", end: "2026-07-01" })).toBe(
      "1 jul",
    );
    expect(
      formatRange(
        { start: "2026-12-28", end: "2027-01-03" },
        { withYear: true },
      ),
    ).toBe("28 dic 2026 al 3 ene 2027");
  });

  it("names each kind of period", () => {
    expect(formatPeriod("week", today)).toBe("21 al 27 dic 2026");
    expect(formatPeriod("month", today)).toBe("Diciembre 2026");
    expect(formatPeriod("semester", today)).toBe("Julio a diciembre 2026");
    expect(formatPeriod("semester", "2026-06-30")).toBe("Enero a junio 2026");
    expect(formatPeriod("year", today)).toBe("2026");
  });

  it("marks only the bucket that contains today as in progress", () => {
    expect(
      isInProgress({ start: "2026-12-23", end: "2026-12-29" }, today),
    ).toBe(true);
    expect(
      isInProgress({ start: "2026-12-16", end: "2026-12-22" }, today),
    ).toBe(false);
  });

  it("orders the hours so a night reads continuously", () => {
    expect(ROOM_HOURS).toHaveLength(24);
    expect(ROOM_HOURS.slice(0, 2)).toEqual([5, 6]);
    expect(ROOM_HOURS.slice(-6)).toEqual([23, 0, 1, 2, 3, 4]);
  });

  it("says that an hour after midnight belongs to the previous night", () => {
    expect(formatWeekdayHour(5, 1)).toBe(
      "Noche del viernes, 1:00 a 1:59 (madrugada del sábado)",
    );
    expect(formatWeekdayHour(7, 4)).toContain("madrugada del lunes");
    expect(formatWeekdayHour(5, 5)).toBe("Viernes, 5:00 a 5:59");
  });

  it("shows entry times in Hermosillo and names a different calendar day", () => {
    expect(formatEntryTime("2026-12-24T22:17:37.479Z", "2026-12-24")).toBe(
      "15:17",
    );
    expect(formatEntryTime("2026-12-25T08:05:00.000Z", "2026-12-24")).toBe(
      "25 dic, 01:05",
    );
    expect(formatEntryTime("2026-12-24T22:17:37.479Z")).toBe(
      "24 dic 2026, 15:17",
    );
  });
});

describe("semesters and months of the whole history", () => {
  it("lists every period that touches the range", () => {
    expect(
      listPeriods("semester", { start: "2025-06-30", end: "2026-07-01" }),
    ).toEqual(["2025-01-01", "2025-07-01", "2026-01-01", "2026-07-01"]);
    expect(
      listPeriods("month", { start: "2025-11-30", end: "2026-01-31" }),
    ).toEqual(["2025-11-01", "2025-12-01", "2026-01-01"]);
  });

  it("finds the semester of a day", () => {
    expect(getSemesterStart("2026-06-30")).toBe("2026-01-01");
    expect(getSemesterStart("2026-07-01")).toBe("2026-07-01");
    expect(formatSemester("2026-06-30")).toBe("Ene-jun 26");
    expect(formatSemester("2026-07-01")).toBe("Jul-dic 26");
    expect(formatMonthYear("2026-03-01")).toBe("Marzo 2026");
  });

  it("counts the days between two dates, also over a leap day", () => {
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
    expect(daysBetween("2026-03-01", "2026-03-01")).toBe(0);
  });

  it("writes minutes as a time, also after midnight", () => {
    expect(formatMinutes(605)).toBe("10:05");
    expect(formatMinutes(605.5)).toBe("10:06");
    expect(formatMinutes(24 * 60 + 90)).toBe("1:30");
  });
});

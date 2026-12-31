/**
 * Calendar math for the room analytics. A `Day` is a `YYYY-MM-DD` calendar day,
 * not an instant: every calculation and every format runs in UTC so the
 * browser's time zone can never shift it.
 */
export type Day = string;

export interface DayRange {
  start: Day;
  end: Day;
}

export const PERIOD_TYPES = [
  "week",
  "month",
  "semester",
  "year",
  "all",
] as const;

export type PeriodType = (typeof PERIOD_TYPES)[number];

export const DEFAULT_PERIOD: PeriodType = "month";

const ROOM_TIME_ZONE = "America/Hermosillo";

/** A day in the room starts at 5 a.m., so earlier entries belong to yesterday. */
export const DAY_START_HOUR = 5;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const toUtc = (day: Day) => {
  const [year, month, date] = day.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, date));
};

const fromUtc = (date: Date): Day => date.toISOString().slice(0, 10);

const buildDay = (year: number, monthIndex: number, date: number) =>
  fromUtc(new Date(Date.UTC(year, monthIndex, date)));

export const isDay = (value: string | null | undefined): value is Day => {
  if (!value || !DAY_REGEX.test(value)) return false;

  const date = toUtc(value);

  // Rejects days that don't exist, such as 2026-02-30.
  return !Number.isNaN(date.getTime()) && fromUtc(date) === value;
};

export const isPeriodType = (
  value: string | null | undefined,
): value is PeriodType => PERIOD_TYPES.some((type) => type === value);

export const addDays = (day: Day, amount: number): Day =>
  fromUtc(new Date(toUtc(day).getTime() + amount * DAY_MS));

/** Whole days from one day to a later one. */
export const daysBetween = (from: Day, to: Day) =>
  Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);

/** 1 is Monday, 7 is Sunday. */
export const getWeekday = (day: Day) => toUtc(day).getUTCDay() || 7;

const calendarDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: ROOM_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The day an instant belongs to in the room, with days starting at 5 a.m. */
export const getRoomDay = (instant: Date): Day =>
  calendarDayFormat.format(
    new Date(instant.getTime() - DAY_START_HOUR * HOUR_MS),
  );

export const getPeriodRange = (
  type: Exclude<PeriodType, "all">,
  day: Day,
): DayRange => {
  const date = toUtc(day);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();

  switch (type) {
    case "week": {
      const start = addDays(day, 1 - getWeekday(day));

      return { start, end: addDays(start, 6) };
    }
    case "month":
      return {
        start: buildDay(year, month, 1),
        end: buildDay(year, month + 1, 0),
      };
    case "semester": {
      const firstMonth = month < 6 ? 0 : 6;

      return {
        start: buildDay(year, firstMonth, 1),
        end: buildDay(year, firstMonth + 6, 0),
      };
    }
    case "year":
      return { start: buildDay(year, 0, 1), end: buildDay(year, 11, 31) };
  }
};

/** The first day of every semester or month that touches a range, in order. */
export const listPeriods = (
  type: "semester" | "month",
  { start, end }: DayRange,
): Day[] => {
  const periods: Day[] = [];
  let period = getPeriodRange(type, start);

  while (period.start <= end) {
    periods.push(period.start);
    period = getPeriodRange(type, addDays(period.end, 1));
  }

  return periods;
};

/** The same as `getPeriodRange`, but cheap enough to call for every month. */
export const getSemesterStart = (day: Day): Day =>
  `${day.slice(0, 4)}-${Number(day.slice(5, 7)) < 7 ? "01" : "07"}-01`;

export const isInRange = (day: Day, { start, end }: DayRange) =>
  start <= day && day <= end;

/** Keeps a day between the room's first entry and today. */
export const clampDay = (
  day: Day,
  { firstDay, today }: { firstDay?: Day | null; today: Day },
): Day => {
  if (day > today) return today;
  if (firstDay && day < firstDay) return firstDay;

  return day;
};

export interface PeriodNavigation {
  /** A day inside the earlier period, or null when there is none to show. */
  previous: Day | null;
  /** A day inside the later period, or null when there is none to show. */
  next: Day | null;
}

export const getPeriodNavigation = (
  type: PeriodType,
  day: Day,
  { firstDay, today }: { firstDay?: Day | null; today: Day },
): PeriodNavigation => {
  if (type === "all") return { previous: null, next: null };

  const { start, end } = getPeriodRange(type, day);
  const previousDay = addDays(start, -1);
  const nextDay = addDays(end, 1);

  return {
    previous:
      firstDay && previousDay >= firstDay
        ? clampDay(getPeriodRange(type, previousDay).start, { firstDay, today })
        : null,
    next:
      nextDay <= today
        ? // Coming back to the current period lands on today, so changing the
          // period type afterwards stays on the present.
          isInRange(today, getPeriodRange(type, nextDay))
          ? today
          : nextDay
        : null,
  };
};

/** The day or block of days that is still running and will keep growing. */
export const isInProgress = (range: DayRange, today: Day) =>
  isInRange(today, range);

const formatDay = (day: Day, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", ...options }).format(
    toUtc(day),
  );

export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** "jueves 3 de diciembre de 2026" */
export const formatLongDay = (day: Day) =>
  formatDay(day, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).replace(",", "");

/** "3 dic", or "3 dic 2026" */
export const formatShortDay = (day: Day, { withYear = false } = {}) => {
  const month = formatMonth(day);
  const text = `${toUtc(day).getUTCDate()} ${month}`;

  return withYear ? `${text} ${day.slice(0, 4)}` : text;
};

/** "dic" */
export const formatMonth = (day: Day) =>
  formatDay(day, { month: "short" }).replace(".", "");

/** "Jul-dic 26" */
export const formatSemester = (day: Day) =>
  `${getSemesterStart(day).endsWith("01-01") ? "Ene-jun" : "Jul-dic"} ${day.slice(2, 4)}`;

/** "Marzo 2026" */
export const formatMonthYear = (day: Day) => formatPeriod("month", day);

/**
 * "10:05" from the minutes since the midnight that starts a room day. An entry
 * after the next midnight has more than 1440.
 */
export const formatMinutes = (minutes: number) => {
  const rounded = Math.round(minutes) % (24 * 60);

  return `${Math.floor(rounded / 60)}:${`${rounded % 60}`.padStart(2, "0")}`;
};

/** "1 al 5 jul", "29 jun al 5 jul" */
export const formatRange = (
  { start, end }: DayRange,
  { withYear = false } = {},
) => {
  if (start === end) return formatShortDay(start, { withYear });

  if (start.slice(0, 7) === end.slice(0, 7)) {
    return `${toUtc(start).getUTCDate()} al ${formatShortDay(end, {
      withYear,
    })}`;
  }

  const withStartYear = withYear && start.slice(0, 4) !== end.slice(0, 4);

  return `${formatShortDay(start, {
    withYear: withStartYear,
  })} al ${formatShortDay(end, { withYear })}`;
};

export const formatPeriod = (type: PeriodType, day: Day) => {
  if (type === "all") return "Todo el historial";

  const year = day.slice(0, 4);
  const range = getPeriodRange(type, day);

  switch (type) {
    case "week":
      return formatRange(range, { withYear: true });
    case "month":
      return `${capitalize(formatDay(day, { month: "long" }))} ${year}`;
    case "semester":
      return `${
        range.start.slice(5, 7) === "01" ? "Enero a junio" : "Julio a diciembre"
      } ${year}`;
    case "year":
      return year;
  }
};

const WEEKDAYS = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
];

export const formatWeekday = (weekday: number) => WEEKDAYS[weekday - 1];

/** Hours of a room day in order: 5, 6 ... 23, 0 ... 4. */
export const ROOM_HOURS = Array.from(
  { length: 24 },
  (_, index) => (index + DAY_START_HOUR) % 24,
);

/** Hours that count for a weekday but happen on the next calendar day. */
export const isAfterMidnight = (hour: number) => hour < DAY_START_HOUR;

/**
 * Names a heatmap cell. Friday at hour 1 is Saturday's early morning, and says
 * so.
 */
export const formatWeekdayHour = (weekday: number, hour: number) => {
  const hours = `${hour}:00 a ${hour}:59`;

  return isAfterMidnight(hour)
    ? `Noche del ${formatWeekday(weekday)}, ${hours} (madrugada del ${formatWeekday(
        (weekday % 7) + 1,
      )})`
    : `${capitalize(formatWeekday(weekday))}, ${hours}`;
};

const timeFormat = new Intl.DateTimeFormat("es-MX", {
  timeZone: ROOM_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * Time of an entry in the room's time zone. The date is added unless it is
 * `sameDay`, the day already named on screen.
 */
export const formatEntryTime = (timestamp: string, sameDay?: Day) => {
  const instant = new Date(timestamp);
  const calendarDay = calendarDayFormat.format(instant);
  const time = timeFormat.format(instant);

  if (calendarDay === sameDay) return time;

  return `${formatShortDay(calendarDay, { withYear: !sameDay })}, ${time}`;
};

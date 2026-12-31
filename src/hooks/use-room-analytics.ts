import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { firebaseAuth } from "@/firebase";
import {
  Day,
  getPeriodRange,
  isDay,
  PERIOD_TYPES,
  PeriodType,
} from "@/lib/analytics-period";
import { BASE_API_URL, NestError } from "@/lib/utils";

const DaySchema = z.string().refine(isDay);

const DayRangeSchema = z.object({ start: DaySchema, end: DaySchema });

export const Person = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  isFormerMember: z.boolean(),
});

export type Person = z.infer<typeof Person>;

const Totals = z.object({
  accesses: z.number(),
  people: z.number(),
  activeDays: z.number(),
  failed: z.number(),
});

export type Totals = z.infer<typeof Totals>;

const AccessTypes = z.object({
  keypad: z.number(),
  mobile: z.number(),
  webapp: z.number(),
  /** Imported Bluetooth entries that don't say which app opened the door. */
  unidentified: z.number(),
});

export type AccessTypes = z.infer<typeof AccessTypes>;

const AccessRecord = z.object({
  value: z.number(),
  holders: DayRangeSchema.extend({ person: Person }).array(),
});

export type AccessRecord = z.infer<typeof AccessRecord>;

const RankingEntry = z.object({
  person: Person,
  accesses: z.number(),
  daysAttended: z.number(),
  bestWeek: DayRangeSchema.extend({ accesses: z.number() }),
});

export type RankingEntry = z.infer<typeof RankingEntry>;

const TrendBucket = DayRangeSchema.extend({
  /** null when the bucket is in the future. */
  accesses: z.number().nullable(),
  previousAccesses: z.number().nullable(),
});

export type TrendBucket = z.infer<typeof TrendBucket>;

const HeatmapCell = z.object({
  weekday: z.number().int().min(1).max(7),
  hour: z.number().int().min(0).max(23),
  accesses: z.number(),
});

export type HeatmapCell = z.infer<typeof HeatmapCell>;

export const RoomAnalytics = z.object({
  period: z.object({
    type: z.enum(PERIOD_TYPES),
    range: DayRangeSchema.nullable(),
    isCurrent: z.boolean(),
  }),
  firstDay: DaySchema.nullable(),
  totals: Totals,
  previousTotals: Totals.nullable(),
  ranking: RankingEntry.array(),
  trend: TrendBucket.array(),
  mostActiveDay: z
    .object({ day: DaySchema, accesses: z.number(), people: z.number() })
    .nullable(),
  busiestWeekday: z
    .object({
      weekday: z.number().int().min(1).max(7),
      accesses: z.number(),
    })
    .nullable(),
  heatmap: HeatmapCell.array(),
  accessTypes: AccessTypes,
  records: z.object({
    weekAccesses: AccessRecord.nullable(),
    dayAccesses: AccessRecord.nullable(),
    longestStreak: AccessRecord.nullable(),
    firstArrivals: AccessRecord.nullable(),
  }),
});

export type RoomAnalytics = z.infer<typeof RoomAnalytics>;

export const RoomVisitors = z.object({
  accesses: z.number(),
  visitors: z
    .object({
      person: Person,
      accesses: z.number(),
      firstAt: z.string().datetime({ offset: true }),
      lastAt: z.string().datetime({ offset: true }),
    })
    .array(),
});

export type RoomVisitors = z.infer<typeof RoomVisitors>;

const DayActivity = z.object({
  day: DaySchema,
  accesses: z.number(),
  people: z.number(),
});

export type DayActivity = z.infer<typeof DayActivity>;

const Milestone = z.discriminatedUnion("type", [
  z.object({ type: z.literal("firstEntry"), day: DaySchema }),
  z.object({
    type: z.literal("entryCount"),
    day: DaySchema,
    count: z.number(),
    person: Person.nullable(),
  }),
  DayActivity.extend({ type: z.literal("mostAccesses") }),
  DayActivity.extend({ type: z.literal("mostPeople") }),
  z.object({
    type: z.literal("firstWebapp"),
    day: DaySchema,
    person: Person.nullable(),
  }),
]);

export type Milestone = z.infer<typeof Milestone>;

export const RoomHistory = z.object({
  firstDay: DaySchema.nullable(),
  totals: Totals.omit({ failed: true }),
  /** Only days with entries. */
  days: DayActivity.array(),
  /** Only months with entries, by their first day. */
  months: AccessTypes.extend({ month: DaySchema }).array(),
  milestones: Milestone.array(),
  /** Days when entries weren't recorded. */
  gaps: DayRangeSchema.array(),
});

export type RoomHistory = z.infer<typeof RoomHistory>;

const PersonActivity = z.object({
  person: Person,
  firstDay: DaySchema,
  lastDay: DaySchema,
  daysAttended: z.number(),
  /** Only months with entries, by their first day. */
  months: z
    .object({ month: DaySchema, days: z.number(), accesses: z.number() })
    .array(),
});

export type PersonActivity = z.infer<typeof PersonActivity>;

export const RoomGenerations = z.object({
  firstDay: DaySchema.nullable(),
  people: PersonActivity.array(),
});

export type RoomGenerations = z.infer<typeof RoomGenerations>;

export const RoomPeople = z.object({
  people: z.object({ person: Person, accesses: z.number() }).array(),
});

export type RoomPeople = z.infer<typeof RoomPeople>;

const HourActivity = z.object({
  hour: z.number().int().min(0).max(23),
  accesses: z.number(),
});

export type HourActivity = z.infer<typeof HourActivity>;

const PersonDays = z.object({ person: Person, days: z.number() });

export type PersonDays = z.infer<typeof PersonDays>;

export const PersonProfile = z.object({
  person: Person,
  firstDay: DaySchema,
  lastDay: DaySchema,
  accesses: z.number(),
  daysAttended: z.number(),
  /** null when the person only came on weekends. */
  longestStreak: DayRangeSchema.extend({ length: z.number() }).nullable(),
  firstArrivals: z.number(),
  /** Minutes, for formatMinutes. */
  medianArrival: z.number(),
  bestWeek: DayRangeSchema.extend({ accesses: z.number() }),
  favoriteWeekday: z.object({
    weekday: z.number().int().min(1).max(7),
    days: z.number(),
  }),
  semesters: z
    .object({
      start: DaySchema,
      /** null when the person didn't come. */
      position: z.number().nullable(),
      accesses: z.number(),
      people: z.number(),
    })
    .array(),
  hours: HourActivity.array(),
  roomHours: HourActivity.array(),
  companions: PersonDays.array(),
});

export type PersonProfile = z.infer<typeof PersonProfile>;

const WeekdaySchedule = z.object({
  weekday: z.number().int().min(1).max(5),
  days: z.number(),
  /** Minutes, for formatMinutes. null without days. */
  medianFirstEntry: z.number().nullable(),
  slots: z
    .object({
      minute: z.number(),
      /** Days when someone had already come in by then. */
      days: z.number(),
      averagePeople: z.number(),
    })
    .array()
    .nonempty(),
});

export type WeekdaySchedule = z.infer<typeof WeekdaySchedule>;

const ScheduleSummary = z.object({
  weekdays: WeekdaySchedule.array().length(5),
  openedDays: z.number(),
  openers: PersonDays.array(),
});

const FirstEntries = z.object({
  month: DaySchema,
  days: z.number(),
  lowerQuartile: z.number(),
  median: z.number(),
  upperQuartile: z.number(),
});

export type FirstEntries = z.infer<typeof FirstEntries>;

export const RoomSchedule = z.object({
  firstDay: DaySchema.nullable(),
  semester: ScheduleSummary,
  year: ScheduleSummary,
  all: ScheduleSummary,
  /** Only months with enough days. */
  firstEntries: FirstEntries.array(),
});

export type RoomSchedule = z.infer<typeof RoomSchedule>;

const fetchAnalytics = async <T>(
  path: string,
  params: Record<string, string>,
  schema: z.ZodType<T>,
  signal: AbortSignal,
): Promise<T> => {
  const authUser = firebaseAuth.currentUser;

  if (!authUser) {
    throw new Error("No pareces estar autenticado");
  }

  const res = await fetch(
    `${BASE_API_URL}/analytics/room/${path}?${new URLSearchParams(params)}`,
    {
      headers: { Authorization: `Bearer ${await authUser.getIdToken()}` },
      signal,
    },
  ).catch((error: unknown) => {
    if (signal.aborted) throw error;

    throw new Error("No fue posible conectar con el servidor");
  });

  // A proxy in front of the API can answer with HTML instead of JSON.
  const data: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const errorParse = NestError.safeParse(data);
    const statusCode = errorParse.success
      ? errorParse.data.statusCode
      : res.status;

    switch (statusCode) {
      case 401:
        throw new Error("Tu sesión no es válida. Vuelve a iniciar sesión");
      case 403:
        throw new Error(
          "No tienes permiso para ver las estadísticas de este salón",
        );
      default:
        throw new Error("No fue posible obtener las estadísticas");
    }
  }

  const parse = schema.safeParse(data);

  if (!parse.success) {
    console.error(parse.error);

    throw new Error("El servidor envió estadísticas con un formato inesperado");
  }

  return parse.data;
};

const analyticsDefaults = {
  staleTime: 5 * 60 * 1000,
  // Attendance of everyone in the room: it is kept only for this session, and
  // never written to the persisted cache. See docs/adr/0001.
  gcTime: 30 * 60 * 1000,
  meta: { persist: false },
};

export const roomAnalyticsQueryOptions = (
  roomId: string | undefined,
  type: PeriodType,
  day: Day,
) => {
  // Every day of a period gives the same answer, so they share one entry.
  const date = type === "all" ? null : getPeriodRange(type, day).start;

  return queryOptions({
    queryKey: ["room-analytics", roomId, type, date],
    queryFn: ({ signal }) =>
      fetchAnalytics(
        `${roomId}`,
        { period: type, ...(date && { date }) },
        RoomAnalytics,
        signal,
      ),
    enabled: !!roomId,
    // Keeps the last period on screen while the next one loads, but never the
    // numbers of another room.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === roomId ? previousData : undefined,
    ...analyticsDefaults,
  });
};

export const useRoomAnalytics = (
  roomId: string | undefined,
  type: PeriodType,
  day: Day,
) => useQuery(roomAnalyticsQueryOptions(roomId, type, day));

export interface VisitorsFilter {
  start: Day;
  end: Day;
  weekday?: number;
  hour?: number;
}

export const roomVisitorsQueryOptions = (
  roomId: string | undefined,
  { start, end, weekday, hour }: VisitorsFilter,
) =>
  queryOptions({
    queryKey: [
      "room-visitors",
      roomId,
      start,
      end,
      weekday ?? null,
      hour ?? null,
    ],
    queryFn: ({ signal }) =>
      fetchAnalytics(
        `${roomId}/visitors`,
        {
          start,
          end,
          ...(weekday !== undefined && { weekday: `${weekday}` }),
          ...(hour !== undefined && { hour: `${hour}` }),
        },
        RoomVisitors,
        signal,
      ),
    enabled: !!roomId,
    ...analyticsDefaults,
  });

export const useRoomVisitors = (
  roomId: string | undefined,
  filter: VisitorsFilter,
) => useQuery(roomVisitorsQueryOptions(roomId, filter));

export const roomHistoryQueryOptions = (roomId: string | undefined) =>
  queryOptions({
    queryKey: ["room-history", roomId],
    queryFn: ({ signal }) =>
      fetchAnalytics(`${roomId}/history`, {}, RoomHistory, signal),
    enabled: !!roomId,
    ...analyticsDefaults,
  });

export const useRoomHistory = (roomId: string | undefined) =>
  useQuery(roomHistoryQueryOptions(roomId));

export const roomGenerationsQueryOptions = (roomId: string | undefined) =>
  queryOptions({
    queryKey: ["room-generations", roomId],
    queryFn: ({ signal }) =>
      fetchAnalytics(`${roomId}/generations`, {}, RoomGenerations, signal),
    enabled: !!roomId,
    ...analyticsDefaults,
  });

export const useRoomGenerations = (roomId: string | undefined) =>
  useQuery(roomGenerationsQueryOptions(roomId));

export const roomPeopleQueryOptions = (roomId: string | undefined) =>
  queryOptions({
    queryKey: ["room-people", roomId],
    queryFn: ({ signal }) =>
      fetchAnalytics(`${roomId}/people`, {}, RoomPeople, signal),
    enabled: !!roomId,
    ...analyticsDefaults,
  });

export const useRoomPeople = (roomId: string | undefined) =>
  useQuery(roomPeopleQueryOptions(roomId));

export const personProfileQueryOptions = (
  roomId: string | undefined,
  personId: string,
) =>
  queryOptions({
    queryKey: ["person-profile", roomId, personId],
    queryFn: ({ signal }) =>
      fetchAnalytics(`${roomId}/people/${personId}`, {}, PersonProfile, signal),
    enabled: !!roomId,
    // Keeps the last person on screen while the next one loads, but never
    // their numbers in another room.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === roomId ? previousData : undefined,
    ...analyticsDefaults,
  });

export const usePersonProfile = (
  roomId: string | undefined,
  personId: string,
) => useQuery(personProfileQueryOptions(roomId, personId));

export const roomScheduleQueryOptions = (roomId: string | undefined) =>
  queryOptions({
    queryKey: ["room-schedule", roomId],
    queryFn: ({ signal }) =>
      fetchAnalytics(`${roomId}/schedule`, {}, RoomSchedule, signal),
    enabled: !!roomId,
    ...analyticsDefaults,
  });

export const useRoomSchedule = (roomId: string | undefined) =>
  useQuery(roomScheduleQueryOptions(roomId));

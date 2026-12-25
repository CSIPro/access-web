import type { NestRole } from "@/hooks/use-roles";
import type { RankingEntry } from "@/hooks/use-room-analytics";

const MIN_ANALYTICS_LEVEL = 40;

export const canViewAnalytics = ({
  isRoot = false,
  role,
}: {
  isRoot?: boolean;
  role?: Partial<NestRole>;
}) => isRoot || (role?.level ?? 0) >= MIN_ANALYTICS_LEVEL;

export const RANKING_MODES = ["accesses", "daysAttended", "bestWeek"] as const;

export type RankingMode = (typeof RANKING_MODES)[number];

const getRankingValue = (entry: RankingEntry, mode: RankingMode) =>
  mode === "bestWeek" ? entry.bestWeek.accesses : entry[mode];

export interface RankedEntry extends RankingEntry {
  /** Shared by everyone with the same value: 1, 1, 3. */
  position: number;
  value: number;
}

export const rankPeople = (
  ranking: RankingEntry[],
  mode: RankingMode,
  { hideFormerMembers = false } = {},
): RankedEntry[] => {
  const sorted = ranking
    .filter((entry) => !hideFormerMembers || !entry.person.isFormerMember)
    .map((entry) => ({ ...entry, value: getRankingValue(entry, mode) }))
    .sort(
      (a, b) =>
        b.value - a.value ||
        formatPersonName(a.person).localeCompare(
          formatPersonName(b.person),
          "es",
        ),
    );

  return sorted.map((entry) => ({
    ...entry,
    position: sorted.findIndex(({ value }) => value === entry.value) + 1,
  }));
};

export const formatPersonName = ({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) => `${firstName} ${lastName}`.trim() || "Desconocido";

const numberFormat = new Intl.NumberFormat("es-MX");

export const formatNumber = (value: number) => numberFormat.format(value);

export const formatCount = (value: number, one: string, many: string) =>
  `${formatNumber(value)} ${value === 1 ? one : many}`;

export interface Change {
  direction: "up" | "down" | "same";
  /** "+52%", or null when there is no percentage of a previous 0. */
  percent: string | null;
}

export const getChange = (current: number, previous: number): Change => {
  if (current === previous) return { direction: "same", percent: null };

  const direction = current > previous ? "up" : "down";

  if (previous === 0) return { direction, percent: null };

  const sign = direction === "up" ? "+" : "-";
  const percent = Math.round((Math.abs(current - previous) / previous) * 100);

  return {
    direction,
    percent:
      percent === 0 ? `menos de ${sign}1%` : `${sign}${formatNumber(percent)}%`,
  };
};

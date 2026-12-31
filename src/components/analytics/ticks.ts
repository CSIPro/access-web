import { formatMonth } from "@/lib/analytics-period";

/** "dic 26", for the first day of a month. */
export const formatMonthTick = (month: string | number) =>
  `${formatMonth(`${month}`)} ${`${month}`.slice(2, 4)}`;

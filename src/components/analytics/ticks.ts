import { useMediaQuery } from "@/hooks/use-media-query";
import { formatMonth, formatSemester } from "@/lib/analytics-period";

/** "dic 26", for the first day of a month. */
export const formatMonthTick = (month: string | number) =>
  `${formatMonth(`${month}`)} ${`${month}`.slice(2, 4)}`;

const formatSemesterTick = (semester: string | number) =>
  formatSemester(`${semester}`);

/** "E26" or "J26", from "Ene-jun 26" or "Jul-dic 26". */
const formatShortSemesterTick = (semester: string | number) => {
  const name = formatSemesterTick(semester);

  return `${name[0]}${name.slice(-2)}`;
};

/** Short enough on a phone for every semester to keep its label. */
export const useSemesterTick = () =>
  useMediaQuery("(min-width: 768px)")
    ? formatSemesterTick
    : formatShortSemesterTick;

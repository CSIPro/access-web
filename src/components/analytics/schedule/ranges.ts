import type { RoomSchedule } from "@/hooks/use-room-analytics";
import { getRoomDay } from "@/lib/analytics-period";

export type ScheduleRange = keyof Pick<
  RoomSchedule,
  "semester" | "year" | "all"
>;

export const getRangeOptions = (): {
  value: ScheduleRange;
  label: string;
}[] => [
  { value: "semester", label: "Este semestre" },
  { value: "year", label: getRoomDay(new Date()).slice(0, 4) },
  { value: "all", label: "Todo" },
];

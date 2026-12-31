import { FC } from "react";

import { useRoomContext } from "@/context/room-context";
import { useRoomSchedule } from "@/hooks/use-room-analytics";

import { FirstEntriesChart } from "./first-entries-chart";
import { OccupancyForecast } from "./occupancy-forecast";
import { Openers } from "./openers";
import { EmptyRoom } from "../empty-room";
import { QueryResult } from "../query-result";

export const ScheduleTab: FC = () => {
  const { selectedRoom } = useRoomContext();

  return (
    <QueryResult query={useRoomSchedule(selectedRoom)}>
      {(schedule) =>
        schedule.firstDay ? (
          <>
            <OccupancyForecast schedule={schedule} />
            <FirstEntriesChart firstEntries={schedule.firstEntries} />
            <Openers schedule={schedule} />
          </>
        ) : (
          <EmptyRoom />
        )
      }
    </QueryResult>
  );
};

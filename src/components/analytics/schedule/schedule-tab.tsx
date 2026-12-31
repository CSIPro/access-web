import { FC, Fragment } from "react";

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
          // Another room starts over, with none of the choices made for this one.
          <Fragment key={selectedRoom}>
            <OccupancyForecast schedule={schedule} />
            <FirstEntriesChart firstEntries={schedule.firstEntries} />
            <Openers schedule={schedule} />
          </Fragment>
        ) : (
          <EmptyRoom />
        )
      }
    </QueryResult>
  );
};

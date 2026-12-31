import { FC, useMemo } from "react";

import { useRoomContext } from "@/context/room-context";
import { PersonActivity, useRoomGenerations } from "@/hooks/use-room-analytics";
import { Day, getRoomDay, listPeriods } from "@/lib/analytics-period";

import { NewcomersChart } from "./newcomers-chart";
import { PeopleTimeline } from "./people-timeline";
import { RetentionGrid } from "./retention-grid";
import { EmptyRoom } from "../empty-room";
import { QueryResult } from "../query-result";
import { StatusMessage } from "../status-message";

export const GenerationsTab: FC = () => {
  const { selectedRoom } = useRoomContext();

  return (
    <QueryResult query={useRoomGenerations(selectedRoom)}>
      {({ firstDay, people }) => {
        if (!firstDay) return <EmptyRoom />;
        if (people.length === 0) {
          return (
            <StatusMessage>
              <p>Los accesos de este salón no tienen una persona registrada.</p>
            </StatusMessage>
          );
        }

        return (
          <Generations key={selectedRoom} firstDay={firstDay} people={people} />
        );
      }}
    </QueryResult>
  );
};

const Generations: FC<{ firstDay: Day; people: PersonActivity[] }> = ({
  firstDay,
  people,
}) => {
  const today = getRoomDay(new Date());
  const semesters = useMemo(
    () => listPeriods("semester", { start: firstDay, end: today }),
    [firstDay, today],
  );

  return (
    <>
      <NewcomersChart people={people} semesters={semesters} />
      <RetentionGrid people={people} semesters={semesters} />
      <PeopleTimeline people={people} firstDay={firstDay} today={today} />
    </>
  );
};

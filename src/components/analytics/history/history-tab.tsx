import { FC } from "react";

import { useRoomContext } from "@/context/room-context";
import { RoomHistory, useRoomHistory } from "@/hooks/use-room-analytics";
import { formatCount, formatNumber } from "@/lib/analytics";
import {
  Day,
  formatShortDay,
  getRoomDay,
  listPeriods,
} from "@/lib/analytics-period";

import { AccessMethods } from "./access-methods";
import { Milestones } from "./milestones";
import { SemesterRace } from "./semester-race";
import { YearCalendars } from "./year-calendars";
import { EmptyRoom } from "../empty-room";
import { QueryResult } from "../query-result";
import { StatNote, StatTile } from "../stat-tiles";

export const HistoryTab: FC = () => {
  const { selectedRoom } = useRoomContext();

  return (
    <QueryResult query={useRoomHistory(selectedRoom)}>
      {(history) =>
        history.firstDay ? (
          // Another room starts over, with none of the choices made for this one.
          <History
            key={selectedRoom}
            history={history}
            firstDay={history.firstDay}
          />
        ) : (
          <EmptyRoom />
        )
      }
    </QueryResult>
  );
};

const History: FC<{ history: RoomHistory; firstDay: Day }> = ({
  history: { totals, days, months, milestones, gaps },
  firstDay,
}) => {
  const today = getRoomDay(new Date());
  const range = { start: firstDay, end: today };

  return (
    <>
      <dl className="grid grid-cols-2 gap-2 md:grid-cols-3">
        <StatTile
          label="Accesos"
          value={formatNumber(totals.accesses)}
          tone="primary"
        >
          <StatNote>
            desde el {formatShortDay(firstDay, { withYear: true })}
          </StatNote>
        </StatTile>
        <StatTile
          label="Personas"
          value={formatNumber(totals.people)}
          tone="tertiary"
        >
          <StatNote>
            {totals.people === 1 ? "ha" : "han"} entrado alguna vez
          </StatNote>
        </StatTile>
        <StatTile
          label="Días con actividad"
          value={formatNumber(totals.activeDays)}
          tone="tertiary"
        >
          <StatNote>
            en{" "}
            {formatCount(
              listPeriods("semester", range).length,
              "semestre",
              "semestres",
            )}
          </StatNote>
        </StatTile>
      </dl>
      <YearCalendars
        days={days}
        gaps={gaps}
        firstDay={firstDay}
        today={today}
      />
      <SemesterRace days={days} firstDay={firstDay} today={today} />
      <AccessMethods months={months} firstDay={firstDay} today={today} />
      <Milestones milestones={milestones} />
    </>
  );
};

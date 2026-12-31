import { FC, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { useRoomContext } from "@/context/room-context";
import {
  RoomAnalytics as RoomAnalyticsData,
  useRoomAnalytics,
} from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import {
  clampDay,
  Day,
  DEFAULT_PERIOD,
  formatPeriod,
  formatWeekdayHour,
  getPeriodNavigation,
  getRoomDay,
  isDay,
  isPeriodType,
  PeriodType,
} from "@/lib/analytics-period";

import { Activity } from "./activity";
import { EmptyRoom } from "./empty-room";
import { Headline } from "./headline";
import { PeriodPicker } from "./period-picker";
import { QueryResult } from "./query-result";
import { Ranking } from "./ranking";
import { Records } from "./records";
import { Section } from "./section";
import { StatusMessage } from "./status-message";
import { describeBucket, formatBucket, Trend } from "./trend";
import { VisitorsSelection, VisitorsSheet } from "./visitors-sheet";

export const RoomAnalytics: FC = () => {
  const { selectedRoom } = useRoomContext();
  const [params, setParams] = useSearchParams();
  const today = getRoomDay(new Date());

  const typeParam = params.get("period");
  const dateParam = params.get("date");
  const type = isPeriodType(typeParam) ? typeParam : DEFAULT_PERIOD;
  const requestedDay = clampDay(isDay(dateParam) ? dateParam : today, {
    today,
  });

  const query = useRoomAnalytics(selectedRoom, type, requestedDay);
  const { data, isPlaceholderData } = query;

  // Outlives a failed request, so the arrows still reach earlier periods.
  const [knownFirstDay, setKnownFirstDay] = useState<{
    roomId?: string;
    firstDay: Day | null;
  }>();

  useEffect(() => {
    if (data) {
      setKnownFirstDay({ roomId: selectedRoom, firstDay: data.firstDay });
    }
  }, [data, selectedRoom]);

  const firstDay =
    data?.firstDay ??
    (knownFirstDay?.roomId === selectedRoom ? knownFirstDay?.firstDay : null);
  const bounds = { firstDay, today };
  const day = clampDay(requestedDay, bounds);

  // Replaces the address instead of adding to the history, so "back" leaves
  // the page no matter how many periods were opened.
  const setPeriod = (nextType: PeriodType, nextDay: Day) =>
    setParams(
      (current) => {
        current.set("period", nextType);
        current.set("date", nextDay);

        return current;
      },
      { replace: true },
    );

  // The address always names the period on screen, so a copied link keeps
  // showing it later, for the room its reader has selected. This also replaces
  // values that aren't valid.
  useEffect(() => {
    if (typeParam !== type || dateParam !== day) {
      setPeriod(type, day);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeParam, type, dateParam, day]);

  return (
    <>
      <PeriodPicker
        type={type}
        day={day}
        navigation={getPeriodNavigation(type, day, bounds)}
        onChange={setPeriod}
      />
      <QueryResult query={query}>
        {(analytics) => (
          <Results
            analytics={analytics}
            today={today}
            isStale={isPlaceholderData}
          />
        )}
      </QueryResult>
    </>
  );
};

type Selection =
  | { kind: "bucket"; index: number }
  | { kind: "hour"; weekday: number; hour: number };

interface ResultsProps {
  analytics: RoomAnalyticsData;
  today: Day;
  /** The numbers belong to the period that was open before this one. */
  isStale: boolean;
}

const Results: FC<ResultsProps> = ({ analytics, today, isStale }) => {
  const [selection, setSelection] = useState<Selection | null>(null);
  const { firstDay, totals, trend } = analytics;

  const select = (nextSelection: Selection) => {
    // A bucket is known by its position, which changes meaning with the period.
    if (!isStale) setSelection(nextSelection);
  };
  const selectBucket = (index: number) => select({ kind: "bucket", index });

  if (!firstDay) {
    return (
      <EmptyRoom>
        {totals.failed > 0 &&
          ` Hasta ahora hay ${formatCount(
            totals.failed,
            "intento fallido",
            "intentos fallidos",
          )}.`}
      </EmptyRoom>
    );
  }

  return (
    <>
      <Headline analytics={analytics} />
      {totals.accesses === 0 ? (
        <>
          <StatusMessage>
            <p>Nadie entró al salón en este periodo.</p>
          </StatusMessage>
          {trend.some(({ previousAccesses }) => !!previousAccesses) && (
            <Section title="Actividad">
              <Trend
                analytics={analytics}
                today={today}
                onSelect={selectBucket}
              />
            </Section>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
            <Ranking analytics={analytics} />
            <Activity
              analytics={analytics}
              today={today}
              onSelectBucket={selectBucket}
              onSelectHour={(weekday, hour) =>
                select({ kind: "hour", weekday, hour })
              }
            />
          </div>
          <Records analytics={analytics} />
        </>
      )}
      <VisitorsSheet
        selection={
          selection &&
          describeSelection(selection, analytics, today, setSelection)
        }
        onClose={() => setSelection(null)}
      />
    </>
  );
};

const describeSelection = (
  selection: Selection,
  { period: { type, range }, trend }: RoomAnalyticsData,
  today: Day,
  onChange: (selection: Selection) => void,
): VisitorsSelection | null => {
  if (selection.kind === "hour") {
    if (!range) return null;

    const { weekday, hour } = selection;

    return {
      title: formatWeekdayHour(weekday, hour),
      description: formatPeriod(type, range.start),
      filter: { ...range, weekday, hour },
      hasNeighbors: false,
    };
  }

  const { index } = selection;
  const bucket = trend.at(index);

  if (!bucket) return null;

  const hasNext = (trend[index + 1]?.accesses ?? null) !== null;

  return {
    title: formatBucket(bucket),
    description: describeBucket(bucket, type, today),
    filter: { start: bucket.start, end: bucket.end },
    hasNeighbors: true,
    onPrevious:
      index > 0
        ? () => onChange({ kind: "bucket", index: index - 1 })
        : undefined,
    onNext: hasNext
      ? () => onChange({ kind: "bucket", index: index + 1 })
      : undefined,
  };
};

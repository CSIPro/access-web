import {
  FC,
  KeyboardEvent,
  memo,
  PointerEvent,
  useMemo,
  useState,
} from "react";

import type { DayActivity } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import {
  addDays,
  capitalize,
  Day,
  DayRange,
  daysBetween,
  formatLongDay,
  formatMonth,
  formatRange,
  formatShortDay,
  getPeriodRange,
  getWeekday,
  isInRange,
  listPeriods,
} from "@/lib/analytics-period";
import { getLevelIndex, getLevels, Level } from "@/lib/room-history";
import { cn } from "@/lib/utils";

import { Legend } from "../legend";
import { Readout } from "../readout";
import { PanelNote, TitledPanel } from "../section";

const HEAT_COLORS = 5;

/** Spreads few levels over the whole scale, so they stay apart. */
const getLevelColor = (index: number, levels: Level[]) => {
  const step =
    levels.length > 1 ? ((HEAT_COLORS - 1) * index) / (levels.length - 1) : 2;

  return `hsl(var(--heat-${Math.round(step) + 1}))`;
};

const formatLevel = ({ from, to }: Level) => {
  if (to === null) return from === 1 ? "1 o más" : `más de ${from - 1}`;

  return from === to ? `${from}` : `${from} a ${to}`;
};

interface Props {
  days: DayActivity[];
  gaps: DayRange[];
  firstDay: Day;
  today: Day;
}

export const YearCalendars: FC<Props> = ({ days, gaps, firstDay, today }) => {
  const [active, setActive] = useState<Day | null>(null);

  const { activity, levels } = useMemo(
    () => ({
      activity: new Map(days.map((day) => [day.day, day])),
      levels: getLevels(days.map(({ accesses }) => accesses)),
    }),
    [days],
  );

  const describe = (day: Day) => {
    const entry = activity.get(day);

    if (entry) {
      return `${formatCount(entry.accesses, "acceso", "accesos")}${
        entry.people > 0
          ? ` de ${formatCount(entry.people, "persona", "personas")}`
          : ""
      }`;
    }
    if (day > today) return "Aún no llega";
    if (day < firstDay) return "Antes del primer acceso registrado";
    if (gaps.some((gap) => isInRange(day, gap))) {
      return "No se guardaron registros";
    }

    return "Sin accesos";
  };

  const years: Day[] = [];

  for (
    let year = getPeriodRange("year", firstDay);
    year.start <= today;
    year = getPeriodRange("year", addDays(year.end, 1))
  ) {
    years.push(year.start);
  }

  return (
    <TitledPanel title="Todos los días del salón">
      <Readout
        hint="Toca un día para ver cuántos entraron."
        text={
          active === null
            ? null
            : {
                title: capitalize(formatLongDay(active)),
                detail: describe(active),
              }
        }
      />
      {/* On a phone the weeks scroll sideways, so each day is wide enough to tap. */}
      <div className="-mr-3 overflow-x-auto pb-2 pr-3 md:mr-0 md:pr-0">
        <div className="grid min-w-[40rem] gap-x-8 gap-y-4 xl:grid-cols-2">
          {years.map((start) => (
            <YearCalendar
              key={start}
              start={start}
              activity={activity}
              levels={levels}
              gaps={gaps}
              firstDay={firstDay}
              today={today}
              active={active?.slice(0, 4) === start.slice(0, 4) ? active : null}
              describe={describe}
              onActiveChange={setActive}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-300">
        <span>Accesos por día:</span>
        <Legend
          items={levels.map((level, index) => ({
            label: formatLevel(level),
            color: getLevelColor(index, levels),
          }))}
        />
      </div>
      <PanelNote>
        Los registros empiezan el {formatShortDay(firstDay, { withYear: true })}
        .
        {gaps.length > 0 &&
          ` Los días con borde punteado no se guardaron: ${gaps
            .map((gap) => formatRange(gap, { withYear: true }))
            .join(", ")}.`}
      </PanelNote>
    </TitledPanel>
  );
};

interface YearCalendarProps {
  /** The first day of the year. */
  start: Day;
  activity: Map<Day, DayActivity>;
  levels: Level[];
  gaps: DayRange[];
  firstDay: Day;
  today: Day;
  active: Day | null;
  describe: (day: Day) => string;
  onActiveChange: (day: Day | null) => void;
}

const WEEKDAY_COUNT = 7;

/**
 * One column per week and one row per weekday. The whole year is one slider,
 * because a button per day would put 365 stops in the way of a screen reader.
 */
const YearCalendar: FC<YearCalendarProps> = ({
  start,
  activity,
  levels,
  gaps,
  firstDay,
  today,
  active,
  describe,
  onActiveChange,
}) => {
  const { end } = getPeriodRange("year", start);
  const offset = getWeekday(start) - 1;
  const lastIndex = daysBetween(start, end);
  const weekCount = Math.ceil((offset + lastIndex + 1) / WEEKDAY_COUNT);
  const getPosition = (day: Day) => {
    const cell = daysBetween(start, day) + offset;

    return {
      left: `${(Math.floor(cell / WEEKDAY_COUNT) / weekCount) * 100}%`,
      top: `${((cell % WEEKDAY_COUNT) / WEEKDAY_COUNT) * 100}%`,
    };
  };

  const current = active ?? (today < end ? today : end);
  const move = (amount: number) => {
    const target = addDays(current, amount);

    onActiveChange(target < start ? start : target > end ? end : target);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Alt and an arrow is the browser's "back".
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const amount = {
      ArrowLeft: -WEEKDAY_COUNT,
      ArrowRight: WEEKDAY_COUNT,
      ArrowUp: -1,
      ArrowDown: 1,
      Home: -lastIndex,
      End: lastIndex,
    }[event.key];

    if (amount === undefined) return;

    event.preventDefault();
    move(amount);
  };

  const handlePointer = (event: PointerEvent) => {
    const { left, top, width, height } =
      event.currentTarget.getBoundingClientRect();
    const week = Math.floor(((event.clientX - left) / width) * weekCount);
    const weekday = Math.floor(
      ((event.clientY - top) / height) * WEEKDAY_COUNT,
    );

    if (weekday < 0 || weekday >= WEEKDAY_COUNT) return;

    const index = week * WEEKDAY_COUNT + weekday - offset;

    onActiveChange(
      index >= 0 && index <= lastIndex ? addDays(start, index) : null,
    );
  };

  return (
    <div>
      <h3 className="text-sm font-medium">{start.slice(0, 4)}</h3>
      <div aria-hidden className="relative h-5 text-xs text-neutral-400">
        {listPeriods("month", { start, end }).map((month) => (
          <span
            key={month}
            className="absolute"
            style={{ left: getPosition(month).left }}
          >
            {formatMonth(month)}
          </span>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Días de ${start.slice(
          0,
          4,
        )}. Izquierda y derecha cambian de semana, arriba y abajo de día.`}
        aria-valuemin={1}
        aria-valuemax={lastIndex + 1}
        aria-valuenow={daysBetween(start, current) + 1}
        aria-valuetext={`${formatLongDay(current)}. ${describe(current)}`}
        onKeyDown={handleKeyDown}
        onFocus={() => onActiveChange(current)}
        // A tap on another year has already picked its day there.
        onBlur={() => active && onActiveChange(null)}
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
        onPointerLeave={({ pointerType }) => {
          if (pointerType === "mouse") onActiveChange(null);
        }}
        className="relative rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        style={{ aspectRatio: `${weekCount} / ${WEEKDAY_COUNT}` }}
      >
        <YearCells
          start={start}
          offset={offset}
          weekCount={weekCount}
          activity={activity}
          levels={levels}
          gaps={gaps}
          firstDay={firstDay}
          today={today}
        />
        {active && (
          <span
            aria-hidden
            className="pointer-events-none absolute rounded-[3px] ring-2 ring-white"
            style={{
              ...getPosition(active),
              width: `${100 / weekCount}%`,
              height: `${100 / WEEKDAY_COUNT}%`,
            }}
          />
        )}
      </div>
    </div>
  );
};

type YearCellsProps = Pick<
  YearCalendarProps,
  "start" | "activity" | "levels" | "gaps" | "firstDay" | "today"
> & { offset: number; weekCount: number };

/** Memoized, because moving over the days changes only the outlined one. */
const YearCells = memo(function YearCells({
  start,
  offset,
  weekCount,
  activity,
  levels,
  gaps,
  firstDay,
  today,
}: YearCellsProps) {
  const { end } = getPeriodRange("year", start);
  const days = Array.from({ length: daysBetween(start, end) + 1 }, (_, index) =>
    addDays(start, index),
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none grid h-full grid-flow-col grid-rows-7"
      style={{ gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` }}
    >
      {days.map((day, index) => {
        const accesses = activity.get(day)?.accesses;

        return (
          <span
            key={day}
            style={{
              gridRowStart: index === 0 ? offset + 1 : undefined,
              backgroundColor: accesses
                ? getLevelColor(getLevelIndex(accesses, levels), levels)
                : undefined,
            }}
            className={cn(
              "m-px rounded-[2px]",
              !accesses &&
                (day < firstDay || day > today
                  ? "bg-white/[0.03]"
                  : "bg-white/10"),
              gaps.some((gap) => isInRange(day, gap)) &&
                "border border-dashed border-neutral-400",
            )}
          />
        );
      })}
    </div>
  );
});

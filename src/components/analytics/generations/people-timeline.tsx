import {
  FC,
  KeyboardEvent,
  memo,
  PointerEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import type { PersonActivity } from "@/hooks/use-room-analytics";
import { formatCount, formatPersonName } from "@/lib/analytics";
import {
  Day,
  formatMonthYear,
  formatShortDay,
  listPeriods,
} from "@/lib/analytics-period";
import { orderPeople, PEOPLE_ORDERS, PeopleOrder } from "@/lib/generations";
import { cn } from "@/lib/utils";

import { ChoiceGroup } from "../choice-group";
import { Legend } from "../legend";
import { Readout } from "../readout";
import { TitledPanel } from "../section";

const COLLAPSED_COUNT = 30;

const ORDER_LABELS: Record<PeopleOrder, string> = {
  firstDay: "Primera vez",
  daysAttended: "Más días",
  lastDay: "Última vez",
};

/** The fewest days in a month for each color. */
const LEVELS = [
  { from: 1, label: "1 a 2" },
  { from: 3, label: "3 a 6" },
  { from: 7, label: "7 a 10" },
  { from: 11, label: "11 a 15" },
  { from: 16, label: "16 o más" },
];

const getColor = (days: number) =>
  `hsl(var(--heat-${LEVELS.filter(({ from }) => days >= from).length}))`;

interface ActiveMonth {
  personId: string;
  month: Day;
}

interface Props {
  people: PersonActivity[];
  firstDay: Day;
  today: Day;
}

export const PeopleTimeline: FC<Props> = ({ people, firstDay, today }) => {
  const gridId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState<PeopleOrder>("firstDay");
  const [isExpanded, setIsExpanded] = useState(false);
  const [active, setActive] = useState<ActiveMonth | null>(null);

  const isCollapsible = people.length > COLLAPSED_COUNT;
  const visible = useMemo(
    () =>
      orderPeople(
        people,
        order,
        isCollapsible && !isExpanded ? COLLAPSED_COUNT : undefined,
      ),
    [people, order, isCollapsible, isExpanded],
  );
  // Whole years, so the marks of each January are evenly spaced.
  const months = useMemo(
    () =>
      listPeriods("month", {
        start: `${firstDay.slice(0, 4)}-01-01`,
        end: `${today.slice(0, 4)}-12-31`,
      }),
    [firstDay, today],
  );

  const getCellId = ({ personId, month }: ActiveMonth) =>
    `${gridId}-${personId}-${month}`;

  const activate = (next: ActiveMonth) => {
    setActive(next);
    document.getElementById(getCellId(next))?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Alt and an arrow is the browser's "back".
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const row = Math.max(
      visible.findIndex(({ person }) => person.id === active?.personId),
      0,
    );
    const current = visible[row];
    const column = Math.max(
      current.months.findIndex(({ month }) => month === active?.month),
      0,
    );

    const isVertical = event.key === "ArrowUp" || event.key === "ArrowDown";
    let target: ActiveMonth | undefined;

    if (isVertical) {
      const next = visible.at(
        event.key === "ArrowUp"
          ? Math.max(row - 1, 0)
          : Math.min(row + 1, visible.length - 1),
      )!;

      target = {
        personId: next.person.id,
        month: findClosestMonth(
          next,
          months,
          months.indexOf(current.months[column].month),
        ),
      };
    } else {
      const nextColumn = {
        ArrowLeft: Math.max(column - 1, 0),
        ArrowRight: Math.min(column + 1, current.months.length - 1),
        Home: 0,
        End: current.months.length - 1,
      }[event.key];

      if (nextColumn !== undefined) {
        target = {
          personId: current.person.id,
          month: current.months[nextColumn].month,
        };
      }
    }

    if (!target) return;

    event.preventDefault();
    activate(target);
  };

  const activePerson = visible.find(
    ({ person }) => person.id === active?.personId,
  );
  const activeDays = activePerson?.months.find(
    ({ month }) => month === active?.month,
  )?.days;

  return (
    <TitledPanel title="El paso de cada persona por el salón">
      <ChoiceGroup
        label="Ordenar personas por"
        value={order}
        options={PEOPLE_ORDERS.map((value) => ({
          value,
          label: ORDER_LABELS[value],
        }))}
        onChange={setOrder}
      />
      {/* Stays in view, because the list is taller than the screen. */}
      <Readout
        className="sticky top-14 z-20 bg-panel pt-2"
        hint="Cada cuadro es un mes. Entre más claro, más días vino esa persona."
        text={
          active && activePerson && activeDays
            ? {
                title: formatPersonName(activePerson.person),
                detail: `${formatMonthYear(active.month)}: ${formatCount(
                  activeDays,
                  "día",
                  "días",
                )}. En total, ${formatCount(
                  activePerson.daysAttended,
                  "día",
                  "días",
                )} desde el ${formatShortDay(activePerson.firstDay, {
                  withYear: true,
                })}.`,
              }
            : null
        }
      />
      <div
        ref={gridRef}
        role="grid"
        tabIndex={0}
        aria-label="Meses con actividad de cada persona. Usa las flechas para moverte."
        aria-activedescendant={
          active && activePerson ? getCellId(active) : undefined
        }
        onKeyDown={handleKeyDown}
        onFocus={() => {
          // A finger or the mouse has already picked a month.
          if (active) return;

          const [first] = visible;

          setActive({
            personId: first.person.id,
            month: first.months[0].month,
          });
        }}
        onBlur={() => setActive(null)}
        onPointerLeave={({ pointerType }) => {
          if (pointerType === "mouse") setActive(null);
        }}
        className="rounded-sm text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <div
          aria-hidden
          className="ml-28 flex text-xs text-neutral-400 md:ml-44"
        >
          {months
            .filter((month) => month.endsWith("-01-01"))
            .map((month) => (
              <span key={month} className="flex-1 border-l border-neutral-700">
                <span className="pl-1">{month.slice(0, 4)}</span>
              </span>
            ))}
        </div>
        {visible.map((activity) => (
          <PersonRow
            key={activity.person.id}
            activity={activity}
            months={months}
            gridId={gridId}
            activeMonth={
              active?.personId === activity.person.id ? active.month : null
            }
            onActiveChange={setActive}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-300">
        <span>Días en el mes:</span>
        <Legend
          items={LEVELS.map(({ from, label }) => ({
            label,
            color: getColor(from),
          }))}
        />
      </div>
      {isCollapsible && (
        <Button
          variant="textPrimary"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="text-white"
        >
          {isExpanded
            ? `Ver solo a las ${COLLAPSED_COUNT} con más días`
            : `Ver a las ${people.length} personas`}
        </Button>
      )}
    </TitledPanel>
  );
};

/** The month with entries closest to a position in `months`. */
const findClosestMonth = (
  { months: activeMonths }: PersonActivity,
  months: Day[],
  index: number,
) =>
  activeMonths.reduce((closest, { month }) =>
    Math.abs(months.indexOf(month) - index) <
    Math.abs(months.indexOf(closest.month) - index)
      ? { ...closest, month }
      : closest,
  ).month;

interface PersonRowProps {
  activity: PersonActivity;
  months: Day[];
  gridId: string;
  activeMonth: Day | null;
  onActiveChange: (active: ActiveMonth) => void;
}

/** Memoized, because moving over the months changes at most two rows. */
const PersonRow = memo(function PersonRow({
  activity,
  months,
  gridId,
  activeMonth,
  onActiveChange,
}: PersonRowProps) {
  const { person, months: activeMonths } = activity;
  const name = formatPersonName(person);
  const getLeft = (month: Day) => (months.indexOf(month) / months.length) * 100;
  const start = getLeft(activeMonths[0].month);
  const end = getLeft(activeMonths[activeMonths.length - 1].month);

  const handlePointer = (event: PointerEvent) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * months.length);

    onActiveChange({
      personId: person.id,
      month: findClosestMonth(activity, months, index),
    });
  };

  return (
    <div role="row" className="flex items-center">
      <span
        role="rowheader"
        title={name}
        className="w-28 shrink-0 truncate pr-2 md:w-44"
      >
        {name}
        {person.isFormerMember && <span className="sr-only">, exmiembro</span>}
      </span>
      <div
        role="presentation"
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
        className="relative h-6 min-w-0 flex-1 touch-pan-y"
      >
        <span
          aria-hidden
          className="absolute top-1/2 h-px bg-neutral-600"
          style={{ left: `${start}%`, width: `${end - start}%` }}
        />
        {activeMonths.map(({ month, days }) => (
          <span
            key={month}
            id={`${gridId}-${person.id}-${month}`}
            role="gridcell"
            aria-label={`${formatMonthYear(month)}: ${formatCount(
              days,
              "día",
              "días",
            )}`}
            className={cn(
              "absolute inset-y-0.5 scroll-mb-24 scroll-mt-40 rounded-sm border-r border-panel",
              month === activeMonth && "ring-2 ring-white",
            )}
            style={{
              left: `${getLeft(month)}%`,
              width: `${100 / months.length}%`,
              backgroundColor: getColor(days),
            }}
          />
        ))}
      </div>
    </div>
  );
});

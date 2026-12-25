import { FC, KeyboardEvent, useRef, useState } from "react";

import type { HeatmapCell } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import {
  capitalize,
  formatWeekday,
  formatWeekdayHour,
  ROOM_HOURS,
} from "@/lib/analytics-period";
import { cn } from "@/lib/utils";

import { Panel } from "./section";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

const LEVELS = [1, 2, 3, 4, 5];

const getLevelColor = (level: number) => `hsl(var(--heat-${level}))`;

interface Position {
  row: number;
  column: number;
}

interface Props {
  heatmap: HeatmapCell[];
  onSelect: (weekday: number, hour: number) => void;
}

export const Heatmap: FC<Props> = ({ heatmap, onSelect }) => {
  const gridRef = useRef<HTMLTableElement>(null);
  const [active, setActive] = useState<Position | null>(null);
  const [tabStop, setTabStop] = useState<Position | null>(null);

  const counts = new Map(
    heatmap.map(({ weekday, hour, accesses }) => [
      `${weekday}-${hour}`,
      accesses,
    ]),
  );
  const highest = Math.max(0, ...heatmap.map(({ accesses }) => accesses));
  const getCount = ({ row, column }: Position) =>
    counts.get(`${WEEKDAYS[row]}-${ROOM_HOURS[column]}`) ?? 0;
  const describe = (position: Position) =>
    formatWeekdayHour(WEEKDAYS[position.row], ROOM_HOURS[position.column]);

  const currentTabStop = tabStop ?? { row: 0, column: 0 };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Alt and an arrow is the browser's "back".
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const { row, column } = currentTabStop;
    const target = {
      ArrowUp: { row: Math.max(row - 1, 0), column },
      ArrowDown: { row: Math.min(row + 1, WEEKDAYS.length - 1), column },
      ArrowLeft: { row, column: Math.max(column - 1, 0) },
      ArrowRight: { row, column: Math.min(column + 1, ROOM_HOURS.length - 1) },
      Home: { row, column: 0 },
      End: { row, column: ROOM_HOURS.length - 1 },
    }[event.key];

    if (!target) return;

    event.preventDefault();
    gridRef.current
      ?.querySelectorAll<HTMLElement>("tbody tr")
      .item(target.row)
      .querySelectorAll("button")
      .item(target.column)
      .focus();
  };

  return (
    <Panel>
      <h3 className="font-medium">Días y horas con más accesos</h3>
      <p aria-hidden className="min-h-16 text-sm text-neutral-300">
        {active ? (
          <>
            <span className="font-medium text-white">{describe(active)}</span>
            <br />
            {formatCount(getCount(active), "acceso", "accesos")}
          </>
        ) : (
          "Toca una hora para ver quién entró."
        )}
      </p>
      {/* On a phone the hours scroll sideways, so each one is wide enough to tap. */}
      <div className="relative -mr-3 scroll-pl-12 overflow-x-auto pb-2 md:mr-0">
        <table
          ref={gridRef}
          role="grid"
          aria-label="Accesos por día de la semana y hora. Usa las flechas para moverte."
          onKeyDown={handleKeyDown}
          onPointerLeave={() => setActive(null)}
          className="w-full min-w-[46rem] table-fixed border-separate border-spacing-0.5 md:min-w-[40rem]"
        >
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-10 bg-panel">
                <span className="sr-only">Día</span>
              </th>
              {ROOM_HOURS.map((hour) => (
                <th
                  key={hour}
                  scope="col"
                  className={cn(
                    "text-xs font-normal tabular-nums text-neutral-400",
                    hour === 0 && "border-l-2 border-neutral-500",
                  )}
                >
                  {hour}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WEEKDAYS.map((weekday, row) => (
              <tr key={weekday}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-panel text-left text-xs font-normal text-neutral-300"
                >
                  <span aria-hidden>
                    {capitalize(formatWeekday(weekday).slice(0, 3))}
                  </span>
                  <span className="sr-only">{formatWeekday(weekday)}</span>
                </th>
                {ROOM_HOURS.map((hour, column) => {
                  const position = { row, column };
                  const count = getCount(position);

                  return (
                    <td
                      key={hour}
                      className={cn(
                        "p-0",
                        hour === 0 && "border-l-2 border-neutral-500",
                      )}
                    >
                      <button
                        type="button"
                        aria-label={`${describe(position)}: ${formatCount(
                          count,
                          "acceso",
                          "accesos",
                        )}`}
                        aria-disabled={count === 0}
                        tabIndex={
                          currentTabStop.row === row &&
                          currentTabStop.column === column
                            ? 0
                            : -1
                        }
                        onFocus={() => {
                          setTabStop(position);
                          setActive(position);
                        }}
                        onBlur={() => setActive(null)}
                        onPointerEnter={() => setActive(position)}
                        onClick={() => count > 0 && onSelect(weekday, hour)}
                        style={
                          count > 0
                            ? {
                                backgroundColor: getLevelColor(
                                  Math.ceil((count / highest) * LEVELS.length),
                                ),
                              }
                            : undefined
                        }
                        className={cn(
                          "block h-8 w-full rounded-sm bg-white/5 outline-2 outline-white focus-visible:outline",
                          count === 0 && "cursor-default",
                          active?.row === row &&
                            active.column === column &&
                            "ring-1 ring-white",
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-1 text-xs text-neutral-300">
        <span className="pr-1">1</span>
        {LEVELS.map((level) => (
          <span
            key={level}
            aria-hidden
            className="h-3 w-5 rounded-sm"
            style={{ backgroundColor: getLevelColor(level) }}
          />
        ))}
        <span className="pl-1">
          {formatCount(highest, "acceso", "accesos")}
        </span>
      </div>
      <p className="text-sm text-neutral-400">
        El día empieza a las 5:00. Las columnas de 0 a 4 son la madrugada
        siguiente y cuentan para la noche de ese día.
      </p>
    </Panel>
  );
};

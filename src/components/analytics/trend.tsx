import { FC, KeyboardEvent, lazy, Suspense, useRef, useState } from "react";

import { LoadingSpinner } from "@/components/ui/spinner";
import type { RoomAnalytics, TrendBucket } from "@/hooks/use-room-analytics";
import { formatCount, formatNumber, getChange } from "@/lib/analytics";
import {
  capitalize,
  Day,
  formatLongDay,
  formatMonth,
  formatPeriod,
  formatRange,
  formatShortDay,
  formatWeekday,
  getWeekday,
  isInProgress,
  PeriodType,
} from "@/lib/analytics-period";
import { cn } from "@/lib/utils";

import { Panel } from "./section";

// A failed download, such as offline or after a new deploy, must not take the
// page down. The table below the chart still has every number.
const TrendChart = lazy(() =>
  import("./trend-chart").catch(() => ({ default: ChartUnavailable })),
);

const ChartUnavailable = () => (
  <p
    role="alert"
    className="relative z-10 flex h-full items-center justify-center bg-muted px-4 text-center text-neutral-300"
  >
    No fue posible descargar la gráfica. Recarga la página o consulta la tabla.
  </p>
);

const ChartLoading = () => (
  <div className="flex h-full items-center justify-center">
    <LoadingSpinner onBackground />
  </div>
);

const PREVIOUS_LABEL: Record<PeriodType, string> = {
  week: "Semana anterior",
  month: "Mes anterior",
  semester: "Semestre anterior",
  year: "Año anterior",
  all: "",
};

export const formatBucket = (bucket: TrendBucket) =>
  bucket.start === bucket.end
    ? capitalize(formatLongDay(bucket.start))
    : capitalize(formatRange(bucket, { withYear: true }));

/**
 * One line with everything about a bucket. The bucket in progress is compared
 * with a whole one, so it gets no percentage.
 */
export const describeBucket = (
  { start, end, accesses, previousAccesses }: TrendBucket,
  type: PeriodType,
  today: Day,
) => {
  if (accesses === null) return "Aún no llega";

  const inProgress = isInProgress({ start, end }, today);
  const parts = [formatCount(accesses, "acceso", "accesos")];

  if (inProgress) parts.push("en curso");

  if (previousAccesses !== null) {
    const { percent } = getChange(accesses, previousAccesses);
    const label = PREVIOUS_LABEL[type].toLowerCase();

    parts.push(
      inProgress
        ? `${label}, completo: ${formatNumber(previousAccesses)}`
        : `${label}: ${formatNumber(previousAccesses)}${
            percent ? ` (${percent})` : ""
          }`,
    );
  }

  return parts.join(" · ");
};

const getTickFormatter = (type: PeriodType) => (start: Day) => {
  switch (type) {
    case "week":
      return formatWeekday(getWeekday(start)).slice(0, 3);
    case "month":
      return `${Number(start.slice(8))}`;
    case "semester":
      return formatShortDay(start);
    case "year":
      return formatMonth(start);
    case "all":
      return `${formatMonth(start)} ${start.slice(2, 4)}`;
  }
};

interface Props {
  analytics: RoomAnalytics;
  today: Day;
  onSelect: (index: number) => void;
}

export const Trend: FC<Props> = ({ analytics, today, onSelect }) => {
  const { trend, period } = analytics;
  const { type, range } = period;
  const hasPrevious = trend.some((bucket) => bucket.previousAccesses !== null);
  const inProgressIndex = trend.findIndex(
    (bucket) => bucket.accesses !== null && isInProgress(bucket, today),
  );

  const [active, setActive] = useState<number | null>(null);
  const activeBucket = active === null ? undefined : trend.at(active);

  return (
    <Panel>
      <h3 className="font-medium">Accesos a lo largo del periodo</h3>
      <p aria-hidden className="min-h-16 text-sm text-neutral-300">
        {activeBucket ? (
          <>
            <span className="font-medium text-white">
              {formatBucket(activeBucket)}
            </span>
            <br />
            {describeBucket(activeBucket, type, today)}
          </>
        ) : (
          "Toca una barra para ver quién entró."
        )}
      </p>
      <div className="relative h-56 md:h-64">
        <Suspense fallback={<ChartLoading />}>
          <TrendChart
            trend={trend}
            inProgressIndex={inProgressIndex}
            formatTick={getTickFormatter(type)}
          />
        </Suspense>
        <BucketButtons
          trend={trend}
          active={active}
          getLabel={(bucket) =>
            `${formatBucket(bucket)}: ${describeBucket(bucket, type, today)}`
          }
          onActiveChange={setActive}
          onSelect={onSelect}
        />
      </div>
      {hasPrevious && range && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-300">
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-3 w-3 rounded-sm bg-primary" />
            {formatPeriod(type, range.start)}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-4 bg-neutral-400" />
            {PREVIOUS_LABEL[type]}
          </li>
        </ul>
      )}
      <TrendTable
        trend={trend}
        type={type}
        today={today}
        hasPrevious={hasPrevious}
        onSelect={onSelect}
      />
    </Panel>
  );
};

interface BucketButtonsProps {
  trend: TrendBucket[];
  active: number | null;
  getLabel: (bucket: TrendBucket) => string;
  onActiveChange: (index: number | null) => void;
  onSelect: (index: number) => void;
}

/**
 * One full-height button per bucket, laid over the plot. Recharts draws SVG
 * that a keyboard or a screen reader can't open. Only one button is a tab stop
 * and the arrow keys move between them. The insets match the axis sizes in
 * trend-chart.tsx.
 */
const BucketButtons: FC<BucketButtonsProps> = ({
  trend,
  active,
  getLabel,
  onActiveChange,
  onSelect,
}) => {
  const groupRef = useRef<HTMLDivElement>(null);
  const [tabStop, setTabStop] = useState(0);
  const currentTabStop = Math.min(tabStop, trend.length - 1);

  const handleKeyDown = (event: KeyboardEvent) => {
    // Alt and an arrow is the browser's "back".
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const last = trend.length - 1;
    const target = {
      ArrowLeft: Math.max(currentTabStop - 1, 0),
      ArrowRight: Math.min(currentTabStop + 1, last),
      Home: 0,
      End: last,
    }[event.key];

    if (target === undefined) return;

    event.preventDefault();
    groupRef.current?.querySelectorAll("button").item(target).focus();
  };

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Accesos por fecha. Usa las flechas para cambiar de fecha."
      onKeyDown={handleKeyDown}
      onPointerLeave={() => onActiveChange(null)}
      className="absolute bottom-6 left-9 right-0 top-2 flex"
    >
      {trend.map((bucket, index) => (
        <button
          key={bucket.start}
          type="button"
          aria-label={getLabel(bucket)}
          aria-disabled={bucket.accesses === null}
          tabIndex={index === currentTabStop ? 0 : -1}
          onFocus={() => {
            setTabStop(index);
            onActiveChange(index);
          }}
          onBlur={() => onActiveChange(null)}
          onPointerEnter={() => onActiveChange(index)}
          onClick={() => bucket.accesses !== null && onSelect(index)}
          className={cn(
            "h-full min-w-0 flex-1 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-white",
            active === index && "bg-white/10",
            bucket.accesses === null && "cursor-default",
          )}
        />
      ))}
    </div>
  );
};

interface TrendTableProps {
  trend: TrendBucket[];
  type: PeriodType;
  today: Day;
  hasPrevious: boolean;
  onSelect: (index: number) => void;
}

const TrendTable: FC<TrendTableProps> = ({
  trend,
  type,
  today,
  hasPrevious,
  onSelect,
}) => (
  <details className="text-sm">
    <summary className="w-fit cursor-pointer rounded-sm py-1 text-neutral-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
      Ver como tabla
    </summary>
    <div className="mt-2 max-h-80 overflow-y-auto">
      <table className="w-full tabular-nums">
        <thead className="sticky top-0 bg-panel text-neutral-300">
          <tr>
            <th scope="col" className="py-2 text-left font-medium">
              Fecha
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Accesos
            </th>
            {hasPrevious && (
              <th scope="col" className="py-2 text-right font-medium">
                {PREVIOUS_LABEL[type]}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {trend.map((bucket, index) => (
            <tr key={bucket.start} className="border-t border-neutral-800">
              <th scope="row" className="text-left font-normal">
                {bucket.accesses === null ? (
                  <span className="flex min-h-10 items-center text-neutral-400">
                    {formatRange(bucket, { withYear: type === "all" })}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(index)}
                    className="flex min-h-10 items-center rounded-sm text-left underline decoration-primary decoration-2 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                  >
                    {formatRange(bucket, { withYear: type === "all" })}
                    {isInProgress(bucket, today) && " (en curso)"}
                  </button>
                )}
              </th>
              <td className="text-right">
                {bucket.accesses === null
                  ? "Aún no llega"
                  : formatNumber(bucket.accesses)}
              </td>
              {hasPrevious && (
                <td className="text-right text-neutral-300">
                  {bucket.previousAccesses === null
                    ? "Sin fecha"
                    : formatNumber(bucket.previousAccesses)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </details>
);

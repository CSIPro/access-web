import { FC, KeyboardEvent, useMemo, useRef, useState } from "react";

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

import { DataTable } from "./data-table";
import { Legend } from "./legend";
import { Plot } from "./plot";
import { getPlotInsets } from "./plot-config";
import { Readout } from "./readout";
import { Panel } from "./section";
import { formatMonthTick } from "./ticks";

const PREVIOUS_COLOR = "#a3a3a3";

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

const formatTick = (type: PeriodType, start: Day) => {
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
      return formatMonthTick(start);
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

  // Moving over the chart must not draw it again.
  const plot = useMemo(
    () => (
      <Plot
        data={trend.map(({ start, accesses, previousAccesses }) => ({
          x: start,
          accesses,
          previousAccesses,
        }))}
        series={[
          {
            key: "accesses",
            type: "bar",
            color: "hsl(var(--primary))",
            inProgressIndex,
          },
          { key: "previousAccesses", type: "line", color: PREVIOUS_COLOR },
        ]}
        formatX={(start) => formatTick(type, `${start}`)}
        formatY={formatNumber}
      />
    ),
    [trend, type, inProgressIndex],
  );

  return (
    <Panel>
      <h3 className="font-medium">Accesos a lo largo del periodo</h3>
      <Readout
        hint="Toca una barra para ver quién entró."
        text={
          activeBucket
            ? {
                title: formatBucket(activeBucket),
                detail: describeBucket(activeBucket, type, today),
              }
            : null
        }
      />
      <div className="relative h-56 md:h-64">
        {plot}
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
        <Legend
          items={[
            {
              label: formatPeriod(type, range.start),
              color: "hsl(var(--primary))",
            },
            {
              label: PREVIOUS_LABEL[type],
              color: PREVIOUS_COLOR,
              shape: "line",
            },
          ]}
        />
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
 * and the arrow keys move between them.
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
      style={getPlotInsets({})}
      className="flex"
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
  <DataTable
    columns={[
      "Fecha",
      "Accesos",
      ...(hasPrevious ? [PREVIOUS_LABEL[type]] : []),
    ]}
    rows={trend.map((bucket, index) => ({
      key: bucket.start,
      cells: [
        bucket.accesses === null ? (
          <span key="date" className="text-neutral-400">
            {formatRange(bucket, { withYear: type === "all" })}
          </span>
        ) : (
          <button
            key="date"
            type="button"
            onClick={() => onSelect(index)}
            className="flex min-h-10 items-center rounded-sm text-left underline decoration-primary decoration-2 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {formatRange(bucket, { withYear: type === "all" })}
            {isInProgress(bucket, today) && " (en curso)"}
          </button>
        ),
        bucket.accesses === null
          ? "Aún no llega"
          : formatNumber(bucket.accesses),
        ...(hasPrevious
          ? [
              bucket.previousAccesses === null
                ? "Sin fecha"
                : formatNumber(bucket.previousAccesses),
            ]
          : []),
      ],
    }))}
  />
);

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { FC } from "react";

import type { RoomAnalytics, Totals } from "@/hooks/use-room-analytics";
import { formatNumber, getChange } from "@/lib/analytics";
import type { PeriodType } from "@/lib/analytics-period";
import { cn } from "@/lib/utils";

const TOTALS: {
  key: keyof Totals;
  label: string;
  className: string;
}[] = [
  {
    key: "accesses",
    label: "Accesos",
    className: "border-primary bg-primary/20",
  },
  {
    key: "people",
    label: "Personas",
    className: "border-tertiary bg-tertiary/20",
  },
  {
    key: "activeDays",
    label: "Días con actividad",
    className: "border-tertiary bg-tertiary/20",
  },
  {
    key: "failed",
    label: "Intentos fallidos",
    className: "border-secondary bg-secondary/20",
  },
];

const COMPARISONS: Record<
  Exclude<PeriodType, "all">,
  { whole: string; elapsed: string }
> = {
  week: {
    whole: "toda la semana anterior",
    elapsed: "el mismo tiempo transcurrido de la semana anterior",
  },
  month: {
    whole: "todo el mes anterior",
    elapsed: "el mismo tiempo transcurrido del mes anterior",
  },
  semester: {
    whole: "todo el semestre anterior",
    elapsed: "el mismo tiempo transcurrido del semestre anterior",
  },
  year: {
    whole: "todo el año anterior",
    elapsed: "el mismo tiempo transcurrido del año anterior",
  },
};

export const Headline: FC<{ analytics: RoomAnalytics }> = ({ analytics }) => {
  const {
    totals,
    previousTotals,
    firstDay,
    period: { type, range, isCurrent },
  } = analytics;

  const comparison = type === "all" ? null : COMPARISONS[type];
  // Before the room's first entry there is nothing to compare with, which is
  // not the same as a period in which nobody came.
  const hasPrevious = !!range && !!firstDay && firstDay < range.start;

  return (
    <section aria-label="Resumen" className="flex flex-col gap-2">
      <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {TOTALS.map(({ key, label, className }) => (
          <div
            key={key}
            className={cn("flex flex-col rounded-md border-2 p-3", className)}
          >
            <dt className="text-sm text-neutral-200">{label}</dt>
            <dd className="text-4xl font-semibold">
              {formatNumber(totals[key])}
            </dd>
            {previousTotals && hasPrevious && (
              <ChangeLabel
                current={totals[key]}
                previous={previousTotals[key]}
              />
            )}
          </div>
        ))}
      </dl>
      {comparison && (
        <p className="text-sm text-neutral-400">
          {hasPrevious
            ? `Comparado con ${
                isCurrent ? comparison.elapsed : comparison.whole
              }.`
            : "Es el primer periodo con accesos, así que no hay comparación."}
        </p>
      )}
    </section>
  );
};

const ICONS = { up: ArrowUp, down: ArrowDown, same: Minus };

const ChangeLabel: FC<{ current: number; previous: number }> = ({
  current,
  previous,
}) => {
  const { direction, percent } = getChange(current, previous);
  const Icon = ICONS[direction];

  return (
    <dd className="flex flex-wrap items-center gap-x-1 pt-1 text-sm text-neutral-300">
      <Icon aria-hidden className="h-4 w-4 shrink-0" />
      {percent && <span className="font-medium text-white">{percent}</span>}
      <span>
        {direction === "same"
          ? "Sin cambio"
          : `antes ${formatNumber(previous)}`}
      </span>
    </dd>
  );
};

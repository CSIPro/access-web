import { FC, useMemo } from "react";

import type { FirstEntries } from "@/hooks/use-room-analytics";
import {
  formatMinutes,
  formatMonthYear,
  listPeriods,
} from "@/lib/analytics-period";

import { DataTable } from "../data-table";
import { Legend } from "../legend";
import type { PlotSeries } from "../plot-config";
import { ReadoutPlot } from "../readout-plot";
import { PanelNote, TitledPanel } from "../section";
import { formatMonthTick } from "../ticks";

const MEDIAN_COLOR = "hsl(var(--heat-4))";
const RANGE_COLOR = "hsl(var(--heat-2))";

const SERIES: PlotSeries[] = [
  { key: "range", type: "bar", color: RANGE_COLOR },
  {
    key: "median",
    type: "line",
    color: MEDIAN_COLOR,
    width: 0,
    dots: "plain",
  },
];

const TWO_HOURS = 120;

interface Props {
  /** At least one. */
  firstEntries: FirstEntries[];
}

export const FirstEntriesChart: FC<Props> = ({ firstEntries }) => (
  <TitledPanel title="A qué hora llega la primera persona">
    {firstEntries.length > 0 ? (
      <Chart firstEntries={firstEntries} />
    ) : (
      <p className="text-neutral-300">
        Aún no hay un mes con suficientes días de actividad.
      </p>
    )}
    <PanelNote>
      De lunes a viernes, en meses con al menos 5 días de actividad.
    </PanelNote>
  </TitledPanel>
);

const Chart: FC<Props> = ({ firstEntries }) => {
  const { data, ticks, domain } = useMemo(() => {
    const byMonth = new Map(firstEntries.map((entry) => [entry.month, entry]));
    const lowest = Math.min(...firstEntries.map((e) => e.lowerQuartile));
    const highest = Math.max(...firstEntries.map((e) => e.upperQuartile));
    const start = Math.floor(lowest / TWO_HOURS) * TWO_HOURS;
    const end = Math.ceil(highest / TWO_HOURS) * TWO_HOURS;

    return {
      data: listPeriods("month", {
        start: firstEntries[0].month,
        end: firstEntries[firstEntries.length - 1].month,
      }).map((month) => {
        const entry = byMonth.get(month);

        return {
          x: month,
          median: entry?.median ?? null,
          range: entry
            ? ([entry.lowerQuartile, entry.upperQuartile] as [number, number])
            : null,
        };
      }),
      ticks: Array.from(
        { length: (end - start) / TWO_HOURS + 1 },
        (_, index) => start + index * TWO_HOURS,
      ),
      domain: [start, end] as [number, number],
    };
  }, [firstEntries]);

  const describe = (index: number) => {
    const month = data[index].x;
    const entry = firstEntries.find((item) => item.month === month);

    if (!entry) {
      return {
        title: formatMonthYear(month),
        detail: "Con menos de 5 días de actividad",
      };
    }

    return {
      title: `${formatMonthYear(month)}: ${formatMinutes(entry.median)}`,
      detail: `En la mitad de los ${
        entry.days
      } días, la primera entrada fue entre ${formatMinutes(
        entry.lowerQuartile,
      )} y ${formatMinutes(entry.upperQuartile)}.`,
    };
  };

  return (
    <>
      <ReadoutPlot
        label="Hora de la primera entrada, por mes"
        hint="Toca un mes para ver el detalle."
        describe={describe}
        data={data}
        series={SERIES}
        formatX={formatMonthTick}
        yTicks={ticks}
        yDomain={domain}
        isYReversed
        formatY={formatMinutes}
      />
      <Legend
        items={[
          { label: "Mediana del mes", color: MEDIAN_COLOR, shape: "dot" },
          { label: "La mitad central de los días", color: RANGE_COLOR },
        ]}
      />
      <DataTable
        columns={["Mes", "Mediana", "Mitad central", "Días"]}
        rows={firstEntries.map((entry) => ({
          key: entry.month,
          cells: [
            formatMonthYear(entry.month),
            formatMinutes(entry.median),
            `${formatMinutes(entry.lowerQuartile)} a ${formatMinutes(
              entry.upperQuartile,
            )}`,
            entry.days,
          ],
        }))}
      />
    </>
  );
};

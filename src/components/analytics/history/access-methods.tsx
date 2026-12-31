import { FC, useMemo } from "react";

import type { AccessTypes, RoomHistory } from "@/hooks/use-room-analytics";
import { formatCount, formatNumber } from "@/lib/analytics";
import { Day, formatMonthYear, listPeriods } from "@/lib/analytics-period";

import { DataTable } from "../data-table";
import { Legend } from "../legend";
import { ReadoutPlot } from "../readout-plot";
import { TitledPanel } from "../section";
import { formatMonthTick } from "../ticks";

const METHODS: { key: keyof AccessTypes; label: string; color: string }[] = [
  { key: "keypad", label: "Teclado", color: "hsl(var(--accent))" },
  { key: "mobile", label: "App móvil", color: "hsl(var(--tertiary))" },
  {
    key: "unidentified",
    label: "Bluetooth, app sin identificar",
    color: "#a3a3a3",
  },
  { key: "webapp", label: "Webapp", color: "hsl(var(--secondary))" },
];

const EMPTY: AccessTypes = {
  keypad: 0,
  mobile: 0,
  webapp: 0,
  unidentified: 0,
};

const getTotal = (types: AccessTypes) =>
  METHODS.reduce((total, { key }) => total + types[key], 0);

interface Props {
  months: RoomHistory["months"];
  firstDay: Day;
  today: Day;
}

export const AccessMethods: FC<Props> = ({
  months: activeMonths,
  firstDay,
  today,
}) => {
  const { data, series, methods } = useMemo(() => {
    const byMonth = new Map(activeMonths.map((month) => [month.month, month]));
    const used = METHODS.filter(({ key }) =>
      activeMonths.some((month) => month[key] > 0),
    );

    return {
      data: listPeriods("month", { start: firstDay, end: today }).map(
        (month) => ({ ...EMPTY, ...byMonth.get(month), x: month }),
      ),
      series: used.map(({ key, color }) => ({
        key,
        color,
        type: "bar" as const,
        isStacked: true,
      })),
      methods: used,
    };
  }, [activeMonths, firstDay, today]);

  return (
    <TitledPanel title="Cómo se ha abierto la puerta">
      <ReadoutPlot
        label="Accesos por mes y método"
        hint="Toca un mes para ver el desglose."
        describe={(index) => {
          const month = data[index];

          return {
            title: `${formatMonthYear(month.x)}: ${formatCount(
              getTotal(month),
              "acceso",
              "accesos",
            )}`,
            detail: methods
              .filter(({ key }) => month[key] > 0)
              .map(({ key, label }) => `${label}: ${formatNumber(month[key])}`)
              .join(" · "),
          };
        }}
        data={data}
        series={series}
        formatX={formatMonthTick}
        formatY={formatNumber}
      />
      <Legend items={methods} />
      <DataTable
        columns={["Mes", ...methods.map(({ label }) => label)]}
        rows={data.map((month) => ({
          key: month.x,
          cells: [
            formatMonthYear(month.x),
            ...methods.map(({ key }) => formatNumber(month[key])),
          ],
        }))}
      />
    </TitledPanel>
  );
};

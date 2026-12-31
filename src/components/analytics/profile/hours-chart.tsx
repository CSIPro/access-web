import { FC, useMemo } from "react";

import type { HourActivity, PersonProfile } from "@/hooks/use-room-analytics";
import { ROOM_HOURS } from "@/lib/analytics-period";

import { DataTable } from "../data-table";
import { Legend } from "../legend";
import type { PlotSeries } from "../plot-config";
import { ReadoutPlot } from "../readout-plot";
import { TitledPanel } from "../section";

const PERSON_COLOR = "hsl(var(--primary))";
const ROOM_COLOR = "#a3a3a3";

const SERIES: PlotSeries[] = [
  { key: "person", type: "bar", color: PERSON_COLOR },
  { key: "room", type: "line", color: ROOM_COLOR },
];

const formatHours = (hour: number) => `${hour}:00 a ${(hour + 1) % 24}:00`;

const formatTick = (hour: string | number) => `${hour}`;

const percentFormat = new Intl.NumberFormat("es-MX", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const getShares = (hours: HourActivity[]) => {
  const total = hours.reduce((sum, { accesses }) => sum + accesses, 0);

  return new Map(hours.map(({ hour, accesses }) => [hour, accesses / total]));
};

export const HoursChart: FC<{ profile: PersonProfile }> = ({
  profile: { person: owner, hours, roomHours },
}) => {
  const data = useMemo(() => {
    const personShares = getShares(hours);
    const roomShares = getShares(roomHours);

    return ROOM_HOURS.map((hour) => ({
      x: hour,
      person: personShares.get(hour) ?? 0,
      room: roomShares.get(hour) ?? 0,
    }));
  }, [hours, roomHours]);

  const yDomain = useMemo(
    (): [number, number] => [
      0,
      Math.max(...data.flatMap(({ person, room }) => [person, room])),
    ],
    [data],
  );

  const favorite = data.reduce((best, row) =>
    row.person > best.person ? row : best,
  );

  return (
    <TitledPanel title={`Su hora más común es de ${formatHours(favorite.x)}`}>
      <ReadoutPlot
        label="Accesos por hora, comparados con los de todo el salón"
        hint="Toca una hora para comparar."
        describe={(index) => {
          const row = data[index];

          return {
            title: `De ${formatHours(row.x)}`,
            detail: `${percentFormat.format(
              row.person,
            )} de sus accesos. En todo el salón, ${percentFormat.format(
              row.room,
            )}.`,
          };
        }}
        hasYAxis={false}
        data={data}
        series={SERIES}
        yDomain={yDomain}
        formatX={formatTick}
      />
      <Legend
        items={[
          {
            label: owner.firstName || "Esta persona",
            color: PERSON_COLOR,
          },
          { label: "Todo el salón", color: ROOM_COLOR, shape: "line" },
        ]}
      />
      <DataTable
        columns={["Hora", "Sus accesos", "Todo el salón"]}
        rows={data.map((row) => ({
          key: `${row.x}`,
          cells: [
            formatHours(row.x),
            percentFormat.format(row.person),
            percentFormat.format(row.room),
          ],
        }))}
      />
    </TitledPanel>
  );
};

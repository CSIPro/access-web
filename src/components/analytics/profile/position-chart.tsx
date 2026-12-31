import { FC, useMemo } from "react";

import type { PersonProfile } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import { formatSemester } from "@/lib/analytics-period";

import { DataTable } from "../data-table";
import type { PlotSeries } from "../plot-config";
import { ReadoutPlot } from "../readout-plot";
import { PanelNote, TitledPanel } from "../section";
import { useSemesterTick } from "../ticks";

const SERIES: PlotSeries[] = [
  {
    key: "position",
    type: "line",
    color: "hsl(var(--heat-4))",
    dots: "numbered",
  },
];

/** Keeps a change of one place from looking like a fall to the bottom. */
const MIN_POSITIONS = 5;

export const PositionChart: FC<Pick<PersonProfile, "semesters">> = ({
  semesters,
}) => {
  const data = useMemo(
    () =>
      semesters.map(({ start, position }) => ({
        x: start,
        position,
      })),
    [semesters],
  );
  const formatTick = useSemesterTick();
  const positions = semesters.flatMap(({ position }) => position ?? []);
  const best = Math.min(...positions);
  const worst = Math.max(...positions, MIN_POSITIONS);
  // Half a dot of room above the first place and below the last one.
  const yDomain = useMemo((): [number, number] => {
    const margin = (worst - 1) * 0.12;

    return [1 - margin, worst + margin];
  }, [worst]);

  const timesAtBest = positions.filter((position) => position === best).length;
  const firstIndex = semesters.findIndex(({ position }) => position !== null);
  const hasGaps = semesters
    .slice(firstIndex)
    .some(({ position }) => position === null);

  return (
    <TitledPanel title="Lugar en el ranking de cada semestre">
      <ReadoutPlot
        label="Lugar en el ranking por semestre"
        hint="Toca un semestre para ver el detalle."
        describe={(index) => {
          const { start, position, people, accesses } = semesters[index];

          return {
            title: formatSemester(start),
            detail:
              position === null
                ? "Sin accesos"
                : `Lugar ${position} de ${people}, con ${formatCount(
                    accesses,
                    "acceso",
                    "accesos",
                  )}`,
          };
        }}
        hasYAxis={false}
        data={data}
        series={SERIES}
        yDomain={yDomain}
        isYReversed
        formatX={formatTick}
      />
      <DataTable
        columns={["Semestre", "Lugar", "Personas", "Accesos"]}
        rows={semesters.map(({ start, position, people, accesses }) => ({
          key: start,
          cells: [
            formatSemester(start),
            position ?? "Ninguno",
            people,
            accesses,
          ],
        }))}
      />
      <PanelNote>
        Mejor lugar: {best}, en{" "}
        {formatCount(timesAtBest, "semestre", "semestres")}.
        {hasGaps && " Los huecos son semestres sin accesos."}
      </PanelNote>
    </TitledPanel>
  );
};

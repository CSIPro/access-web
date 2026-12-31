import { FC, useMemo } from "react";

import type { PersonActivity } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import { Day, formatSemester } from "@/lib/analytics-period";
import { countNewcomers, SemesterPeople } from "@/lib/generations";

import { DataTable } from "../data-table";
import { Legend } from "../legend";
import type { PlotSeries } from "../plot-config";
import { ReadoutPlot } from "../readout-plot";
import { TitledPanel } from "../section";
import { useSemesterTick } from "../ticks";

const RETURNING_COLOR = "hsl(var(--primary))";
const NEWCOMERS_COLOR = "hsl(var(--tertiary))";

const SERIES: PlotSeries[] = [
  { key: "returning", type: "bar", color: RETURNING_COLOR, isStacked: true },
  { key: "newcomers", type: "bar", color: NEWCOMERS_COLOR, isStacked: true },
  // Only its labels show, over each pair of bars.
  { key: "total", type: "line", color: "transparent", hasLabels: true },
];

interface Props {
  people: PersonActivity[];
  semesters: Day[];
}

export const NewcomersChart: FC<Props> = ({ people, semesters }) => {
  const data = useMemo(
    () =>
      countNewcomers(people, semesters).map((row) => ({
        ...row,
        x: row.semester,
        total: row.newcomers + row.returning,
      })),
    [people, semesters],
  );
  const formatTick = useSemesterTick();
  const highest = Math.max(...data.map(({ total }) => total), 1);
  const yDomain = useMemo(
    (): [number, number] => [0, highest * 1.15],
    [highest],
  );

  return (
    <TitledPanel title={getTitle(data[data.length - 1], data.length === 1)}>
      <ReadoutPlot
        label="Personas nuevas y que ya venían, por semestre"
        hint="Toca un semestre para ver el detalle."
        describe={(index) => {
          const { semester, total, newcomers, returning } = data[index];

          return {
            title: `${formatSemester(semester)}: ${formatCount(
              total,
              "persona",
              "personas",
            )}`,
            detail:
              index === 0
                ? "Es el primer semestre con registros, así que todas cuentan como nuevas."
                : `${formatCount(
                    newcomers,
                    "nueva",
                    "nuevas",
                  )} y ${returning} que ya ${
                    returning === 1 ? "venía" : "venían"
                  }.`,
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
          { label: "Ya venían", color: RETURNING_COLOR },
          { label: "Entraron por primera vez", color: NEWCOMERS_COLOR },
        ]}
      />
      <DataTable
        columns={["Semestre", "Nuevas", "Ya venían", "Total"]}
        rows={data.map(({ semester, newcomers, returning, total }) => ({
          key: semester,
          cells: [formatSemester(semester), newcomers, returning, total],
        }))}
      />
    </TitledPanel>
  );
};

const getTitle = (
  { newcomers, returning }: SemesterPeople,
  isFirstSemester: boolean,
) => {
  const total = newcomers + returning;

  if (total === 0) return "Nadie registrado ha entrado este semestre";
  // Nobody knows who came before there were records.
  if (isFirstSemester) {
    return `${formatCount(total, "persona", "personas")} ${
      total === 1 ? "ha" : "han"
    } entrado este semestre`;
  }
  if (total === 1) {
    return `La única persona de este semestre ${
      newcomers === 1 ? "es nueva" : "ya venía"
    }`;
  }
  if (newcomers === 0) {
    return `Las ${total} personas de este semestre ya venían`;
  }

  return `${newcomers} de las ${total} personas de este semestre ${
    newcomers === 1 ? "es nueva" : "son nuevas"
  }`;
};

import { FC, useMemo, useState } from "react";

import type { DayActivity } from "@/hooks/use-room-analytics";
import { formatCount, formatNumber } from "@/lib/analytics";
import { Day, daysBetween, formatSemester } from "@/lib/analytics-period";
import {
  compareSemesters,
  getAccumulated,
  getSemesterProgress,
} from "@/lib/room-history";

import { ChoiceGroup } from "../choice-group";
import { DataTable } from "../data-table";
import { Legend } from "../legend";
import { OTHER_COLOR, SELECTED_COLOR } from "../plot-config";
import { ReadoutPlot } from "../readout-plot";
import { PanelNote, TitledPanel } from "../section";

/** Where each month of a semester begins, give or take a day. */
const MONTH_STARTS = [0, 31, 61, 92, 122, 153];

const formatMonthTick = (index: string | number) =>
  `Mes ${MONTH_STARTS.indexOf(Number(index)) + 1}`;

interface Props {
  days: DayActivity[];
  firstDay: Day;
  today: Day;
}

export const SemesterRace: FC<Props> = ({ days, firstDay, today }) => {
  const semesters = useMemo(
    () => getSemesterProgress(days, { firstDay, today }),
    [days, firstDay, today],
  );
  const current = semesters[semesters.length - 1];
  const [selectedStart, setSelectedStart] = useState(current.start);
  const selected =
    semesters.find(({ start }) => start === selectedStart) ?? current;
  const others = semesters.filter((semester) => semester !== selected);
  const selectedName = formatSemester(selected.start);

  const plot = useMemo(() => {
    const longest = Math.max(
      ...semesters.map(
        ({ start, end }) =>
          // The current semester still has days ahead.
          daysBetween(start, end) + 1,
      ),
    );

    return {
      data: Array.from({ length: longest }, (_, index) => ({
        x: index,
        ...Object.fromEntries(
          semesters.map(({ start, accumulated }) => [
            start,
            accumulated[index] ?? null,
          ]),
        ),
      })),
      // The selected one goes last, to be drawn over the others.
      series: [
        ...semesters
          .filter(({ start }) => start !== selected.start)
          .map(({ start }) => ({
            key: start,
            type: "line" as const,
            color: OTHER_COLOR,
            width: 1.5,
          })),
        {
          key: selected.start,
          type: "line" as const,
          color: SELECTED_COLOR,
          width: 3,
          highlightedIndex: selected.accumulated.length - 1,
        },
      ],
    };
  }, [semesters, selected]);

  const describe = (index: number) => {
    const title = `Día ${index + 1} de ${selectedName.toLowerCase()}`;
    const comparison = compareSemesters(semesters, selected, index, today);

    if (!comparison) return { title, detail: "Aún no llega" };

    const { accesses, position, leader, semesterCount } = comparison;
    const total = formatCount(accesses, "acceso", "accesos");

    if (semesterCount === 1) return { title, detail: total };

    return {
      title: `${title}: ${total}`,
      detail:
        position === 1
          ? `Primer lugar de los ${semesterCount} semestres.`
          : `Lugar ${position} de ${semesterCount}. El más alto llevaba ${formatNumber(
              getAccumulated(leader, index),
            )} (${formatSemester(leader.start).toLowerCase()}).`,
    };
  };

  const todayIndex = current.accumulated.length - 1;

  return (
    <TitledPanel title="¿Cómo va este semestre contra los demás?">
      <ChoiceGroup
        label="Semestre resaltado"
        value={selected.start}
        options={semesters.map(({ start }) => ({
          value: start,
          label: formatSemester(start),
        }))}
        onChange={setSelectedStart}
      />
      <ReadoutPlot
        label={`Accesos acumulados en ${selectedName.toLowerCase()}, por día del semestre`}
        hint="Toca la gráfica para comparar en el mismo día del semestre."
        describe={describe}
        initialIndex={selected.accumulated.length - 1}
        align="point"
        data={plot.data}
        series={plot.series}
        xTicks={MONTH_STARTS}
        formatX={formatMonthTick}
        formatY={formatNumber}
      />
      <Legend
        items={[
          { label: selectedName, color: SELECTED_COLOR, shape: "line" },
          ...(others.length > 0
            ? [
                {
                  label: "Los otros semestres",
                  color: OTHER_COLOR,
                  shape: "line" as const,
                },
              ]
            : []),
        ]}
      />
      <DataTable
        columns={["Semestre", `Al día ${todayIndex + 1}`, "Total"]}
        rows={semesters.map((semester) => ({
          key: semester.start,
          cells: [
            formatSemester(semester.start),
            formatNumber(getAccumulated(semester, todayIndex)),
            `${formatNumber(getAccumulated(semester, Infinity))}${
              semester === current ? " (en curso)" : ""
            }`,
          ],
        }))}
      />
      <PanelNote>
        Accesos acumulados desde el primer día de cada semestre.
      </PanelNote>
    </TitledPanel>
  );
};

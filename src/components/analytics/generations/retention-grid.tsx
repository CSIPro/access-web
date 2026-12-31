import { FC, KeyboardEvent, useMemo, useRef, useState } from "react";

import type { PersonActivity } from "@/hooks/use-room-analytics";
import { formatCount, formatNumber } from "@/lib/analytics";
import { Day, formatSemester } from "@/lib/analytics-period";
import { getGenerations } from "@/lib/generations";
import { cn } from "@/lib/utils";

import { PersonName } from "../person-name";
import { Readout } from "../readout";
import { PanelNote, TitledPanel } from "../section";

const LEVEL_COUNT = 5;

/** `column` counts from the generation's own semester. */
interface Cell {
  row: number;
  column: number;
}

interface Props {
  people: PersonActivity[];
  semesters: Day[];
}

export const RetentionGrid: FC<Props> = ({ people, semesters }) => {
  const generations = useMemo(
    () => getGenerations(people, semesters),
    [people, semesters],
  );
  const gridRef = useRef<HTMLTableElement>(null);
  const [active, setActive] = useState<Cell | null>(null);
  const [selected, setSelected] = useState<Cell | null>(null);
  const [tabStop, setTabStop] = useState<Cell>(() => ({
    // A generation without people has no cells.
    row: Math.max(
      generations.findIndex(({ size }) => size > 0),
      0,
    ),
    column: 0,
  }));

  const describe = ({ row, column }: Cell) => {
    const { semester, size, attendance } = generations[row];
    const { semester: later, people: present } = attendance[column];

    return {
      title: `De quienes empezaron en ${formatSemester(
        semester,
      ).toLowerCase()}`,
      detail:
        column === 0
          ? size === 1
            ? "Fue 1 persona."
            : `Fueron ${formatNumber(size)} personas.`
          : `${present.length} de ${size} ${
              present.length === 1 ? "entró" : "entraron"
            } en ${formatSemester(later).toLowerCase()}.`,
    };
  };

  /** The next row with people, or -1. */
  const findRow = (from: number, step: 1 | -1) => {
    let row = from + step;

    while (generations[row]?.size === 0) row += step;

    return generations[row] ? row : -1;
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Alt and an arrow is the browser's "back".
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const { row, column } = tabStop;
    // Each row starts one semester later, so going up or down in the same
    // semester changes the column.
    const above = findRow(row, -1);
    const below = findRow(row, 1);
    const target = {
      ArrowLeft: { row, column: column - 1 },
      ArrowRight: { row, column: column + 1 },
      ArrowUp: { row: above, column: column + row - above },
      ArrowDown: { row: below, column: column + row - below },
      Home: { row, column: 0 },
      End: { row, column: semesters.length - row - 1 },
    }[event.key];

    if (!target) return;

    event.preventDefault();
    gridRef.current
      ?.querySelector<HTMLElement>(
        `[data-cell="${target.row}-${target.column}"]`,
      )
      ?.focus();
  };

  return (
    <TitledPanel title="Cuántos de cada generación siguen viniendo">
      <Readout
        hint="Cada fila es la gente que entró por primera vez ese semestre. Elige una celda para ver quiénes son."
        text={active && describe(active)}
      />
      <div className="relative -mr-3 overflow-x-auto pb-2 md:mr-0">
        <table
          ref={gridRef}
          role="grid"
          aria-label="Porcentaje de cada generación que volvió en cada semestre. Usa las flechas para moverte."
          onKeyDown={handleKeyDown}
          onPointerLeave={({ pointerType }) => {
            if (pointerType === "mouse") setActive(null);
          }}
          className="w-full table-fixed border-separate border-spacing-0.5 text-sm"
          style={{ minWidth: `${8 + semesters.length * 4}rem` }}
        >
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 w-28 bg-panel text-left text-xs font-normal text-neutral-400"
              >
                Generación
              </th>
              {semesters.map((semester) => (
                <th
                  key={semester}
                  scope="col"
                  className="py-1 text-xs font-normal text-neutral-400"
                >
                  {formatSemester(semester)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {generations.map(({ semester, size, attendance }, row) => (
              <tr key={semester}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-panel pr-2 text-left font-medium"
                >
                  <span className="flex justify-between gap-2">
                    {formatSemester(semester)}
                    <span className="font-normal tabular-nums text-neutral-400">
                      {size}
                      <span className="sr-only">
                        {size === 1 ? " persona" : " personas"}
                      </span>
                    </span>
                  </span>
                </th>
                {row > 0 && <td colSpan={row} />}
                {attendance.map(
                  ({ semester: later, people: present }, column) => {
                    const cell = { row, column };

                    return (
                      <td key={later} className="p-0">
                        {size > 0 && (
                          <RetentionCell
                            cell={cell}
                            share={present.length / size}
                            label={Object.values(describe(cell)).join(": ")}
                            isTabStop={isSameCell(tabStop, cell)}
                            isSelected={isSameCell(selected, cell)}
                            onActiveChange={setActive}
                            onFocus={() => {
                              setTabStop(cell);
                              setActive(cell);
                            }}
                            onSelect={() => setSelected(cell)}
                          />
                        )}
                      </td>
                    );
                  },
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div aria-live="polite">
        {selected && (
          <SelectedPeople
            generation={generations[selected.row].semester}
            {...generations[selected.row].attendance[selected.column]}
          />
        )}
      </div>
      <PanelNote>
        La primera fila incluye a quienes ya venían antes de que hubiera
        registros.
      </PanelNote>
    </TitledPanel>
  );
};

const isSameCell = (a: Cell | null, b: Cell) =>
  a?.row === b.row && a.column === b.column;

interface RetentionCellProps {
  cell: Cell;
  share: number;
  label: string;
  isTabStop: boolean;
  isSelected: boolean;
  onActiveChange: (cell: Cell | null) => void;
  onFocus: () => void;
  onSelect: () => void;
}

const RetentionCell: FC<RetentionCellProps> = ({
  cell,
  share,
  label,
  isTabStop,
  isSelected,
  onActiveChange,
  onFocus,
  onSelect,
}) => {
  const level = Math.min(Math.floor(share * LEVEL_COUNT) + 1, LEVEL_COUNT);

  return (
    <button
      type="button"
      data-cell={`${cell.row}-${cell.column}`}
      aria-label={label}
      aria-pressed={isSelected}
      tabIndex={isTabStop ? 0 : -1}
      onFocus={onFocus}
      onBlur={() => onActiveChange(null)}
      onPointerEnter={() => onActiveChange(cell)}
      onClick={onSelect}
      style={
        share > 0 ? { backgroundColor: `hsl(var(--heat-${level}))` } : undefined
      }
      className={cn(
        "block h-10 w-full rounded-sm bg-white/5 font-medium tabular-nums outline-2 outline-white focus-visible:outline",
        level > 3 && share > 0 ? "text-black" : "text-white",
        isSelected && "ring-2 ring-white",
      )}
    >
      {Math.round(share * 100)}%
    </button>
  );
};

interface SelectedPeopleProps {
  generation: Day;
  semester: Day;
  people: PersonActivity[];
}

const SelectedPeople: FC<SelectedPeopleProps> = ({
  generation,
  semester,
  people,
}) =>
  people.length === 0 ? (
    <p className="text-sm text-neutral-300">
      Nadie de {formatSemester(generation).toLowerCase()} entró en{" "}
      {formatSemester(semester).toLowerCase()}.
    </p>
  ) : (
    <>
      <h3 className="pb-1 text-sm font-medium">
        {formatSemester(generation)}, vistos en{" "}
        {formatSemester(semester).toLowerCase()} (
        {formatCount(people.length, "persona", "personas")})
      </h3>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-300">
        {people.map(({ person }) => (
          <li key={person.id}>
            <PersonName person={person} />
          </li>
        ))}
      </ul>
    </>
  );

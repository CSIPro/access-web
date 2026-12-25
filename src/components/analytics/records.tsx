import { FC, useState } from "react";

import { Button } from "@/components/ui/button";
import type { AccessRecord, RoomAnalytics } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import { DayRange, formatRange, formatShortDay } from "@/lib/analytics-period";

import { PersonName } from "./person-name";
import { Panel, Section } from "./section";

const COLLAPSED_COUNT = 3;

interface RecordDefinition {
  key: keyof RoomAnalytics["records"];
  title: string;
  note?: string;
  formatValue: (value: number) => string;
  formatDates: (range: DayRange, withYear: boolean) => string;
}

const formatDates = (range: DayRange, withYear: boolean) =>
  formatRange(range, { withYear });

const RECORDS: RecordDefinition[] = [
  {
    key: "weekAccesses",
    title: "Más accesos en una semana",
    formatValue: (value) => formatCount(value, "acceso", "accesos"),
    formatDates,
  },
  {
    key: "dayAccesses",
    title: "Más accesos en un día",
    formatValue: (value) => formatCount(value, "acceso", "accesos"),
    formatDates,
  },
  {
    key: "longestStreak",
    title: "Racha más larga",
    note: "Cuenta de lunes a viernes. El fin de semana no la rompe ni la alarga.",
    formatValue: (value) => formatCount(value, "día seguido", "días seguidos"),
    formatDates,
  },
  {
    key: "firstArrivals",
    title: "Más veces en llegar primero",
    formatValue: (value) => formatCount(value, "día", "días"),
    formatDates: ({ start, end }, withYear) =>
      start === end
        ? formatShortDay(start, { withYear })
        : `Primera vez: ${formatShortDay(start, {
            withYear,
          })}. Última: ${formatShortDay(end, { withYear })}`,
  },
];

export const Records: FC<{ analytics: RoomAnalytics }> = ({
  analytics: { records, period },
}) => (
  <Section title="Récords del periodo">
    <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {RECORDS.map((definition) => {
        const record = records[definition.key];

        return (
          record && (
            <RecordCard
              key={definition.key}
              definition={definition}
              record={record}
              withYear={period.type === "all"}
            />
          )
        );
      })}
    </div>
  </Section>
);

interface RecordCardProps {
  definition: RecordDefinition;
  record: AccessRecord;
  withYear: boolean;
}

const RecordCard: FC<RecordCardProps> = ({
  definition,
  record: { value, holders },
  withYear,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // One more name takes the same room as the button that would hide it.
  const isCollapsible = holders.length > COLLAPSED_COUNT + 1;
  const visible =
    isCollapsible && !isExpanded ? holders.slice(0, COLLAPSED_COUNT) : holders;

  return (
    <Panel>
      <div>
        <h3 className="text-sm text-neutral-300">{definition.title}</h3>
        <p className="text-2xl font-semibold">
          {definition.formatValue(value)}
        </p>
        {holders.length > 1 && (
          <p className="text-sm text-neutral-300">
            Empate entre {holders.length} personas
          </p>
        )}
      </div>
      <ul className="flex flex-col gap-2">
        {visible.map(({ person, ...range }) => (
          <li key={`${person.id}-${range.start}`}>
            <PersonName person={person} />
            <span className="text-sm text-neutral-400">
              {definition.formatDates(range, withYear)}
            </span>
          </li>
        ))}
      </ul>
      {isCollapsible && (
        <Button
          variant="textPrimary"
          size="sm"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-white"
        >
          {isExpanded
            ? "Ver menos"
            : `Ver ${holders.length - COLLAPSED_COUNT} más`}
        </Button>
      )}
      {definition.note && (
        <p className="text-sm text-neutral-400">{definition.note}</p>
      )}
    </Panel>
  );
};

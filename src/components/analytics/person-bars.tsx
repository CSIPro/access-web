import { FC } from "react";

import type { Person } from "@/hooks/use-room-analytics";

import { PersonName } from "./person-name";

interface Props {
  /** `share` is the length of the bar, from 0 to 1. */
  items: { person: Person; value: string; share: number }[];
}

export const PersonBars: FC<Props> = ({ items }) => (
  <ol className="flex flex-col gap-3">
    {items.map(({ person, value, share }) => (
      <li key={person.id} className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <PersonName person={person} />
          <span className="shrink-0 text-right font-medium tabular-nums">
            {value}
          </span>
        </div>
        <div
          aria-hidden
          className="h-2 rounded-r bg-primary"
          style={{ width: `${share * 100}%` }}
        />
      </li>
    ))}
  </ol>
);

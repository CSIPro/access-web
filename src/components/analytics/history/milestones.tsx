import { FC, ReactNode } from "react";

import type { Milestone, Person } from "@/hooks/use-room-analytics";
import { formatCount, formatNumber } from "@/lib/analytics";
import { formatShortDay } from "@/lib/analytics-period";

import { PersonName } from "../person-name";
import { TitledPanel } from "../section";

export const Milestones: FC<{ milestones: Milestone[] }> = ({ milestones }) => (
  <TitledPanel title="Momentos del salón">
    <ol className="flex flex-col gap-3">
      {milestones.map((milestone) => {
        const { title, detail } = describe(milestone);

        return (
          <li
            key={title}
            className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3"
          >
            <time
              dateTime={milestone.day}
              className="tabular-nums text-neutral-400"
            >
              {formatShortDay(milestone.day, { withYear: true })}
            </time>
            <div>
              <p className="font-medium">{title}</p>
              {detail && (
                <div className="text-sm text-neutral-300">{detail}</div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  </TitledPanel>
);

const describe = (
  milestone: Milestone,
): { title: string; detail?: ReactNode } => {
  switch (milestone.type) {
    case "firstEntry":
      return { title: "Primer acceso registrado" };
    case "entryCount":
      return {
        title: `Acceso número ${formatNumber(milestone.count)}`,
        detail: describePerson(milestone.person),
      };
    case "mostAccesses":
      return {
        title: "El día con más accesos",
        detail: `${formatCount(milestone.accesses, "acceso", "accesos")}${
          milestone.people > 0
            ? ` de ${formatCount(milestone.people, "persona", "personas")}`
            : ""
        }`,
      };
    case "mostPeople":
      return {
        title: "El día con más personas",
        detail: formatCount(
          milestone.people,
          "persona distinta",
          "personas distintas",
        ),
      };
    case "firstWebapp":
      return {
        title: "Primera entrada registrada desde la webapp",
        detail: describePerson(milestone.person),
      };
  }
};

const describePerson = (person: Person | null) =>
  person ? <PersonName person={person} /> : "Alguien sin registro";

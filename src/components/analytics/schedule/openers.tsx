import { FC, useState } from "react";

import type { RoomSchedule } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";

import { getRangeOptions, ScheduleRange } from "./ranges";
import { ChoiceGroup } from "../choice-group";
import { PersonBars } from "../person-bars";
import { PanelNote, TitledPanel } from "../section";

export const Openers: FC<{ schedule: RoomSchedule }> = ({ schedule }) => {
  const [range, setRange] = useState<ScheduleRange>("semester");
  const { openers, openedDays } = schedule[range];

  return (
    <TitledPanel title="Quién abre el salón">
      <ChoiceGroup
        label="Datos que se usan"
        value={range}
        options={getRangeOptions()}
        onChange={setRange}
      />
      {openers.length > 0 ? (
        <PersonBars
          items={openers.map(({ person, days }) => ({
            person,
            value: `${formatCount(days, "día", "días")} (${Math.round(
              (days / openedDays) * 100,
            )}%)`,
            share: days / openers[0].days,
          }))}
        />
      ) : (
        <p className="text-neutral-300">
          Aún no hay accesos de una persona registrada en estas fechas.
        </p>
      )}
      <PanelNote>
        Días en que cada persona fue la primera en entrar, de lunes a viernes.
      </PanelNote>
    </TitledPanel>
  );
};

import { FC, useId, useMemo, useState } from "react";

import type { RoomSchedule, WeekdaySchedule } from "@/hooks/use-room-analytics";
import {
  capitalize,
  formatMinutes,
  formatWeekday,
  getRoomDay,
  getWeekday,
} from "@/lib/analytics-period";

import { getRangeOptions, ScheduleRange } from "./ranges";
import { ChoiceGroup } from "../choice-group";
import { DataTable } from "../data-table";
import { Legend } from "../legend";
import { Plot } from "../plot";
import { PanelNote, TitledPanel } from "../section";

const SELECTED_COLOR = "hsl(var(--heat-4))";
const OTHER_COLOR = "#737373";

const DEFAULT_MINUTE = 10 * 60;

const TWO_HOURS = 120;

const formatPercent = (share: number) => `${Math.round(share * 100)}%`;

const formatTick = (minute: string | number) => formatMinutes(Number(minute));

const averageFormat = new Intl.NumberFormat("es-MX", {
  maximumFractionDigits: 1,
});

const getShare = ({ days, slots }: WeekdaySchedule, slotIndex: number) =>
  days > 0 ? slots[slotIndex].days / days : null;

/** Today, or Monday during the weekend. */
const getDefaultWeekday = () => {
  const weekday = getWeekday(getRoomDay(new Date()));

  return weekday <= 5 ? weekday : 1;
};

export const OccupancyForecast: FC<{ schedule: RoomSchedule }> = ({
  schedule,
}) => {
  const sliderId = useId();
  const [weekday, setWeekday] = useState(getDefaultWeekday);
  const [minute, setMinute] = useState(DEFAULT_MINUTE);
  const [range, setRange] = useState<ScheduleRange>("semester");

  const { weekdays } = schedule[range];
  const selected =
    weekdays.find((day) => day.weekday === weekday) ?? weekdays[0];
  const { slots } = selected;
  const slotIndex = Math.max(
    slots.findIndex((slot) => slot.minute === minute),
    0,
  );
  const share = getShare(selected, slotIndex);
  const name = capitalize(formatWeekday(weekday));

  const { data, series, ticks } = useMemo(
    () => ({
      data: selected.slots.map((slot, index) => ({
        x: slot.minute,
        ...Object.fromEntries(
          weekdays.map((day) => [`day${day.weekday}`, getShare(day, index)]),
        ),
      })),
      // The selected one goes last, to be drawn over the others.
      series: [...weekdays.filter((day) => day !== selected), selected].map(
        (day) => ({
          key: `day${day.weekday}`,
          type: "line" as const,
          color: day === selected ? SELECTED_COLOR : OTHER_COLOR,
          width: day === selected ? 3 : 1.5,
        }),
      ),
      ticks: selected.slots
        .map((slot) => slot.minute)
        .filter((slotMinute) => slotMinute % TWO_HOURS === 0),
    }),
    [weekdays, selected],
  );

  return (
    <TitledPanel title="¿Habrá alguien si voy?">
      <ChoiceGroup
        label="Día de la semana"
        value={`${weekday}`}
        options={weekdays.map((day) => ({
          value: `${day.weekday}`,
          label: capitalize(formatWeekday(day.weekday)),
        }))}
        onChange={(value) => setWeekday(Number(value))}
      />
      <div>
        <label htmlFor={sliderId} className="text-sm text-neutral-300">
          Hora:{" "}
          <span className="font-medium text-white">
            {formatMinutes(slots[slotIndex].minute)}
          </span>
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={slots.length - 1}
          value={slotIndex}
          aria-valuetext={formatMinutes(slots[slotIndex].minute)}
          onChange={({ target }) =>
            setMinute(slots[target.valueAsNumber].minute)
          }
          className="block h-11 w-full cursor-pointer rounded-sm accent-primary [color-scheme:dark] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        />
      </div>
      <div aria-live="polite" className="flex min-h-24 flex-col gap-1">
        <Answer schedule={selected} slotIndex={slotIndex} />
      </div>
      <div aria-hidden className="h-48 md:h-56">
        <Plot
          align="point"
          data={data}
          series={series}
          xTicks={ticks}
          formatX={formatTick}
          yTicks={PERCENT_TICKS}
          yDomain={PERCENT_DOMAIN}
          formatY={formatPercent}
          marker={
            share === null
              ? undefined
              : { x: slots[slotIndex].minute, y: share }
          }
        />
      </div>
      <Legend
        items={[
          { label: name, color: SELECTED_COLOR, shape: "line" },
          { label: "Los otros días", color: OTHER_COLOR, shape: "line" },
        ]}
      />
      <ChoiceGroup
        label="Datos que se usan"
        value={range}
        options={getRangeOptions()}
        onChange={setRange}
      />
      <DataTable
        columns={["Hora", "Días con alguien", "Personas en promedio"]}
        rows={slots.map((slot) => ({
          key: `${slot.minute}`,
          cells: [
            formatMinutes(slot.minute),
            `${slot.days} de ${selected.days}`,
            averageFormat.format(slot.averagePeople),
          ],
        }))}
      />
      <PanelNote>
        Solo cuenta los días en que alguien entró, sin el de hoy. Se registran
        las entradas, no las salidas, así que no garantiza que sigan ahí.
      </PanelNote>
    </TitledPanel>
  );
};

const PERCENT_TICKS = [0, 0.5, 1];
const PERCENT_DOMAIN: [number, number] = [0, 1];

const Answer: FC<{ schedule: WeekdaySchedule; slotIndex: number }> = ({
  schedule: { weekday, days, medianFirstEntry, slots },
  slotIndex,
}) => {
  const { minute, days: daysWithSomeone, averagePeople } = slots[slotIndex];
  // Monday to Friday are the same in plural.
  const name = formatWeekday(weekday);

  if (days === 0 || medianFirstEntry === null) {
    return (
      <p className="text-xl font-medium">
        Aún no hay {name} con accesos en estas fechas.
      </p>
    );
  }

  const people = averageFormat.format(averagePeople);

  return (
    <>
      <p className="text-xl font-medium">
        {daysWithSomeone} de {days} {name} ya había entrado alguien a las{" "}
        {formatMinutes(minute)}.
      </p>
      <p className="text-neutral-300">
        En promedio, para esa hora {people === "1" ? "ha" : "han"} entrado{" "}
        {people} {people === "1" ? "persona" : "personas"}. La primera llega
        normalmente cerca de las {formatMinutes(medianFirstEntry)}.
      </p>
    </>
  );
};

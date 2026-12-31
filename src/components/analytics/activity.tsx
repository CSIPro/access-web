import { FC } from "react";

import type { RoomAnalytics } from "@/hooks/use-room-analytics";
import { formatCount, formatNumber } from "@/lib/analytics";
import {
  capitalize,
  Day,
  formatLongDay,
  formatWeekday,
} from "@/lib/analytics-period";

import { Heatmap } from "./heatmap";
import { Panel, Section } from "./section";
import { Trend } from "./trend";

interface Props {
  analytics: RoomAnalytics;
  today: Day;
  onSelectBucket: (index: number) => void;
  onSelectHour: (weekday: number, hour: number) => void;
}

export const Activity: FC<Props> = ({
  analytics,
  today,
  onSelectBucket,
  onSelectHour,
}) => {
  const { heatmap, busiestWeekday, mostActiveDay, accessTypes } = analytics;

  return (
    <Section title="Actividad">
      <Trend analytics={analytics} today={today} onSelect={onSelectBucket} />
      <Heatmap heatmap={heatmap} onSelect={onSelectHour} />
      <div className="grid gap-3 sm:grid-cols-2">
        {busiestWeekday && (
          <Panel className="gap-1">
            <h3 className="text-sm text-neutral-300">
              Día de la semana con más accesos
            </h3>
            <p className="text-xl font-medium">
              {capitalize(formatWeekday(busiestWeekday.weekday))}
            </p>
            <p className="text-sm text-neutral-300">
              {formatCount(busiestWeekday.accesses, "acceso", "accesos")} en
              total
            </p>
          </Panel>
        )}
        {mostActiveDay && (
          <Panel className="gap-1">
            <h3 className="text-sm text-neutral-300">Fecha con más accesos</h3>
            <p className="text-xl font-medium">
              {capitalize(formatLongDay(mostActiveDay.day))}
            </p>
            <p className="text-sm text-neutral-300">
              {formatCount(mostActiveDay.accesses, "acceso", "accesos")} de{" "}
              {formatCount(mostActiveDay.people, "persona", "personas")}
            </p>
          </Panel>
        )}
      </div>
      <AccessTypes {...accessTypes} />
    </Section>
  );
};

const AccessTypes: FC<RoomAnalytics["accessTypes"]> = ({
  keypad,
  mobile,
  webapp,
  unidentified,
}) => {
  const types = [
    { label: "App móvil", value: mobile, className: "bg-tertiary" },
    { label: "Webapp", value: webapp, className: "bg-secondary" },
    { label: "Teclado", value: keypad, className: "bg-accent" },
  ];

  return (
    <Panel>
      <h3 className="font-medium">App móvil, webapp y teclado</h3>
      {mobile + webapp + keypad > 0 && (
        <div aria-hidden className="flex h-2 gap-0.5">
          {types
            .filter(({ value }) => value > 0)
            .map(({ label, value, className }) => (
              <div
                key={label}
                className={`rounded-full ${className}`}
                style={{ flex: `${value} 0 4px` }}
              />
            ))}
        </div>
      )}
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        {types.map(({ label, value, className }) => (
          <div key={label} className="flex items-center gap-2">
            <span
              aria-hidden
              className={`h-3 w-3 shrink-0 rounded-sm ${className}`}
            />
            <dt className="text-sm text-neutral-300">{label}</dt>
            <dd className="font-medium">{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-neutral-400">
        El teclado ya no se usa.
        {unidentified > 0 &&
          ` ${
            unidentified === 1
              ? "Aquí falta 1 acceso"
              : `Aquí faltan ${formatNumber(unidentified)} accesos`
          } por Bluetooth, porque no se sabe con qué app se abrió la puerta.`}
      </p>
    </Panel>
  );
};

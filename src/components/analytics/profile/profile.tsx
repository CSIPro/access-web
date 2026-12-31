import { FC } from "react";

import type { PersonProfile } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import {
  capitalize,
  formatMinutes,
  formatShortDay,
  formatWeekday,
} from "@/lib/analytics-period";

import { HoursChart } from "./hours-chart";
import { PositionChart } from "./position-chart";
import { PersonBars } from "../person-bars";
import { PanelNote, TitledPanel } from "../section";
import { StatNote, StatTile } from "../stat-tiles";

export const Profile: FC<{ profile: PersonProfile }> = ({ profile }) => {
  const {
    firstDay,
    lastDay,
    accesses,
    daysAttended,
    longestStreak,
    firstArrivals,
    medianArrival,
    bestWeek,
    favoriteWeekday,
    companions,
  } = profile;

  const stats: { label: string; value: string; note: string }[] = [
    {
      label: "Racha más larga",
      value: formatCount(longestStreak?.length ?? 0, "día", "días"),
      note: longestStreak
        ? "sin contar fines de semana"
        : "solo ha venido en fin de semana",
    },
    {
      label: "Llegó primero",
      value: formatCount(firstArrivals, "día", "días"),
      note: `${Math.round((firstArrivals / daysAttended) * 100)}% de sus días`,
    },
    {
      label: "Suele llegar a las",
      value: formatMinutes(medianArrival),
      note: "mediana de su primera entrada",
    },
    {
      label: "Mejor semana",
      value: formatCount(bestWeek.accesses, "acceso", "accesos"),
      note: `desde el ${formatShortDay(bestWeek.start, { withYear: true })}`,
    },
    {
      label: "Día favorito",
      value: capitalize(formatWeekday(favoriteWeekday.weekday)),
      note: formatCount(favoriteWeekday.days, "día", "días"),
    },
  ];

  return (
    <>
      <p className="text-neutral-300">
        {firstDay === lastDay
          ? `Su único día con accesos registrados es el ${formatShortDay(
              firstDay,
              {
                withYear: true,
              },
            )}.`
          : `Su primer acceso registrado fue el ${formatShortDay(firstDay, {
              withYear: true,
            })} y el último, el ${formatShortDay(lastDay, {
              withYear: true,
            })}.`}{" "}
        En total lleva{" "}
        <strong className="font-medium text-white">
          {formatCount(accesses, "acceso", "accesos")}
        </strong>{" "}
        en{" "}
        <strong className="font-medium text-white">
          {formatCount(daysAttended, "día", "días")}
        </strong>
        .
      </p>
      <dl className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value, note }, index) => (
          <StatTile
            key={label}
            label={label}
            value={value}
            tone={index % 2 === 0 ? "primary" : "tertiary"}
            valueClassName="text-xl"
          >
            <StatNote>{note}</StatNote>
          </StatTile>
        ))}
      </dl>
      <PositionChart semesters={profile.semesters} />
      <HoursChart profile={profile} />
      <TitledPanel title="Con quién coincide más">
        {companions.length > 0 ? (
          <PersonBars
            items={companions.map(({ person, days }) => ({
              person,
              value: formatCount(days, "día", "días"),
              share: days / daysAttended,
            }))}
          />
        ) : (
          <p className="text-neutral-300">Nunca ha coincidido con nadie.</p>
        )}
        <PanelNote>
          Días en los que ambos entraron. No sabemos si estuvieron al mismo
          tiempo, porque solo se registran las entradas.
        </PanelNote>
      </TitledPanel>
    </>
  );
};

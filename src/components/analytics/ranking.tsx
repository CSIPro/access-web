import { FC, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { RoomAnalytics } from "@/hooks/use-room-analytics";
import {
  formatCount,
  RANKING_MODES,
  RankingMode,
  rankPeople,
} from "@/lib/analytics";
import { formatRange } from "@/lib/analytics-period";

import { PersonName } from "./person-name";
import { Panel, Section } from "./section";

const COLLAPSED_COUNT = 10;

const MODE_LABELS: Record<RankingMode, string> = {
  accesses: "Accesos",
  daysAttended: "Días asistidos",
  bestWeek: "Mejor semana",
};

export const Ranking: FC<{ analytics: RoomAnalytics }> = ({
  analytics: { ranking, period },
}) => {
  const [mode, setMode] = useState<RankingMode>("accesses");
  const [hideFormerMembers, setHideFormerMembers] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const switchId = useId();

  const hasFormerMembers = ranking.some((entry) => entry.person.isFormerMember);
  const ranked = rankPeople(ranking, mode, { hideFormerMembers });
  const visible = isExpanded ? ranked : ranked.slice(0, COLLAPSED_COUNT);
  const highest = ranked.at(0)?.value ?? 0;

  return (
    <Section title="Ranking">
      <Panel>
        <ToggleGroup
          type="single"
          value={mode}
          onValueChange={(value) => {
            const nextMode = RANKING_MODES.find((option) => option === value);

            if (nextMode) setMode(nextMode);
          }}
          aria-label="Ordenar ranking por"
          className="justify-start"
        >
          {RANKING_MODES.map((value) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="flex-auto px-2 lg:flex-none lg:px-3"
            >
              {MODE_LABELS[value]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {hasFormerMembers && (
          <div className="flex min-h-6 items-center gap-2">
            <Switch
              id={switchId}
              checked={hideFormerMembers}
              onCheckedChange={setHideFormerMembers}
              className="data-[state=unchecked]:bg-neutral-600"
            />
            <label htmlFor={switchId} className="cursor-pointer text-sm">
              Ocultar exmiembros
            </label>
          </div>
        )}
        {ranked.length === 0 && (
          <p className="py-4 text-center text-neutral-300">
            {ranking.length > 0
              ? "Solo entraron exmiembros en este periodo."
              : "Los accesos de este periodo no tienen una persona registrada."}
          </p>
        )}
        <ol className="flex flex-col gap-3">
          {visible.map(({ person, position, value, bestWeek }) => (
            <li key={person.id} className="flex gap-2">
              <span className="w-7 shrink-0 text-right tabular-nums text-neutral-400">
                <span className="sr-only">Posición </span>
                {position}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-3">
                  <PersonName person={person} />
                  <span className="shrink-0 text-right font-medium tabular-nums">
                    {mode === "daysAttended"
                      ? formatCount(value, "día", "días")
                      : formatCount(value, "acceso", "accesos")}
                  </span>
                </div>
                <div
                  aria-hidden
                  className="h-2 rounded-r bg-primary"
                  style={{ width: `${highest ? (value / highest) * 100 : 0}%` }}
                />
                {mode === "bestWeek" && (
                  <span className="text-sm text-neutral-400">
                    {formatRange(bestWeek, { withYear: period.type === "all" })}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
        {ranked.length > COLLAPSED_COUNT && (
          <Button
            variant="textPrimary"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            className="text-white"
          >
            {isExpanded
              ? `Ver solo ${COLLAPSED_COUNT}`
              : `Ver a las ${ranked.length} personas`}
          </Button>
        )}
      </Panel>
    </Section>
  );
};

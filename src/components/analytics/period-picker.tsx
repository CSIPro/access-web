import { ChevronLeft, ChevronRight } from "lucide-react";
import { FC } from "react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Day,
  formatPeriod,
  isPeriodType,
  PERIOD_TYPES,
  PeriodNavigation,
  PeriodType,
} from "@/lib/analytics-period";

const PERIOD_LABELS: Record<PeriodType, string> = {
  week: "Semana",
  month: "Mes",
  semester: "Semestre",
  year: "Año",
  all: "Todo",
};

interface Props {
  type: PeriodType;
  day: Day;
  navigation: PeriodNavigation;
  onChange: (type: PeriodType, day: Day) => void;
}

export const PeriodPicker: FC<Props> = ({
  type,
  day,
  navigation,
  onChange,
}) => {
  // The arrows use aria-disabled because a disabled button drops the focus
  // when a keyboard user reaches the last period.
  const { previous, next } = navigation;

  return (
    <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
      <ToggleGroup
        type="single"
        value={type}
        onValueChange={(value) => {
          // Radix sends an empty value when the active item is pressed again.
          if (isPeriodType(value)) onChange(value, day);
        }}
        aria-label="Periodo"
        className="justify-between rounded-md border-2 border-primary/50 p-0.5"
      >
        {PERIOD_TYPES.map((value) => (
          <ToggleGroupItem
            key={value}
            value={value}
            className="flex-auto px-1.5 md:px-4"
          >
            {PERIOD_LABELS[value]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex h-11 items-center justify-between gap-2 md:min-w-80">
        {type !== "all" && (
          <Button
            variant="textPrimary"
            size="icon"
            aria-label="Periodo anterior"
            aria-disabled={!previous}
            onClick={() => previous && onChange(type, previous)}
            className="h-11 w-11 text-white aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            <ChevronLeft />
          </Button>
        )}
        <p
          aria-live="polite"
          className="flex-1 text-center text-lg font-medium"
        >
          {formatPeriod(type, day)}
        </p>
        {type !== "all" && (
          <Button
            variant="textPrimary"
            size="icon"
            aria-label="Periodo siguiente"
            aria-disabled={!next}
            onClick={() => next && onChange(type, next)}
            className="h-11 w-11 text-white aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            <ChevronRight />
          </Button>
        )}
      </div>
    </div>
  );
};

import { ReactNode } from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}

/** Picks one option that is always set. */
export const ChoiceGroup = <T extends string>({
  label,
  value,
  options,
  onChange,
}: Props<T>) => (
  <ToggleGroup
    type="single"
    value={value}
    onValueChange={(nextValue) => {
      // Radix sends an empty value when the active item is pressed again.
      const next = options.find((option) => option.value === nextValue);

      if (next) onChange(next.value);
    }}
    aria-label={label}
    className="flex-wrap justify-start"
  >
    {options.map((option) => (
      <ToggleGroupItem
        key={option.value}
        value={option.value}
        className="px-2.5"
      >
        {option.label}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);

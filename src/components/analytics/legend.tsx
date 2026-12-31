import { FC } from "react";

import { cn } from "@/lib/utils";

interface Props {
  items: { label: string; color: string; shape?: "square" | "line" | "dot" }[];
}

const SHAPES = {
  square: "h-3 w-3 rounded-sm",
  line: "h-0.5 w-4",
  dot: "h-3 w-3 rounded-full",
};

export const Legend: FC<Props> = ({ items }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-300">
    {items.map(({ label, color, shape = "square" }) => (
      <li key={label} className="flex items-center gap-2">
        <span
          aria-hidden
          className={cn("shrink-0", SHAPES[shape])}
          style={{ backgroundColor: color }}
        />
        {label}
      </li>
    ))}
  </ul>
);

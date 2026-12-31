import { FC, ReactNode } from "react";

import { cn } from "@/lib/utils";

const TONES = {
  primary: "border-primary bg-primary/20",
  secondary: "border-secondary bg-secondary/20",
  tertiary: "border-tertiary bg-tertiary/20",
};

export const StatTile: FC<{
  label: string;
  value: string;
  tone: keyof typeof TONES;
  valueClassName?: string;
  children?: ReactNode;
}> = ({ label, value, tone, valueClassName = "text-4xl", children }) => (
  <div
    className={cn(
      // On a phone the grid has two columns, and an odd last tile fills its row.
      "flex flex-col rounded-md border-2 p-3 max-md:last:odd:col-span-2",
      TONES[tone],
    )}
  >
    <dt className="text-sm text-neutral-200">{label}</dt>
    <dd className={cn("font-semibold", valueClassName)}>{value}</dd>
    {children}
  </div>
);

export const StatNote: FC<{ children: ReactNode }> = ({ children }) => (
  <dd className="pt-1 text-sm text-neutral-300">{children}</dd>
);

import { FC, ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface ReadoutText {
  title: string;
  detail: string;
}

interface Props {
  /** Shown while nothing is selected. */
  hint: ReactNode;
  text: ReadoutText | null;
  className?: string;
}

/**
 * Explains the part of a chart under the pointer, in a place that a finger
 * can't cover. Hidden from screen readers, which get the same text from the
 * chart.
 */
export const Readout: FC<Props> = ({ hint, text, className }) => (
  <p aria-hidden className={cn("min-h-16 text-sm text-neutral-300", className)}>
    {text ? (
      <>
        <span className="font-medium text-white">{text.title}</span>
        <br />
        {text.detail}
      </>
    ) : (
      hint
    )}
  </p>
);

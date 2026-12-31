import {
  FC,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
  useMemo,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils";

import { Plot } from "./plot";
import { getPlotInsets, PlotProps } from "./plot-config";
import { Readout, ReadoutText } from "./readout";

const PAGE_STEP = 10;

interface Props extends PlotProps {
  /** Names the chart for screen readers. */
  label: string;
  /** Shown while nothing is selected. */
  hint: ReactNode;
  /** Explains one row of the data. */
  describe: (index: number) => ReadoutText;
  /** The row a keyboard starts from. The last one if not given. */
  initialIndex?: number;
  className?: string;
}

/**
 * A chart that explains the row under the pointer. Recharts draws SVG that a
 * keyboard or a screen reader can't explore, so a slider is laid over it: the
 * arrow keys move through the rows and each one is read aloud.
 */
export const ReadoutPlot: FC<Props> = ({
  label,
  hint,
  describe,
  initialIndex,
  className,
  ...plot
}) => {
  const [active, setActive] = useState<number | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const { data, align = "band", hasYAxis } = plot;
  const last = data.length - 1;
  // The data can get shorter while a row is active, as when another person is
  // chosen.
  const current = Math.min(active ?? initialIndex ?? last, last);
  const { title, detail } = describe(current);

  // Moving over the chart must not draw it again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const canvas = useMemo(() => <Plot {...plot} />, Object.values(plot));

  const handlePointer = (event: PointerEvent) => {
    const { left, width } = sliderRef.current!.getBoundingClientRect();
    const fraction = (event.clientX - left) / width;
    const index =
      align === "band"
        ? Math.floor(fraction * data.length)
        : Math.round(fraction * last);

    setActive(Math.min(Math.max(index, 0), last));
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Alt and an arrow is the browser's "back".
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const target = {
      ArrowLeft: current - 1,
      ArrowDown: current - 1,
      ArrowRight: current + 1,
      ArrowUp: current + 1,
      PageDown: current - PAGE_STEP,
      PageUp: current + PAGE_STEP,
      Home: 0,
      End: last,
    }[event.key];

    if (target === undefined) return;

    event.preventDefault();
    setActive(Math.min(Math.max(target, 0), last));
  };

  return (
    <>
      <Readout hint={hint} text={active === null ? null : { title, detail }} />
      <div className={cn("relative h-56 md:h-64", className)}>
        {canvas}
        <div
          ref={sliderRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={1}
          aria-valuemax={data.length}
          aria-valuenow={current + 1}
          aria-valuetext={`${title}. ${detail}`}
          onKeyDown={handleKeyDown}
          onFocus={() => setActive(current)}
          onBlur={() => setActive(null)}
          onPointerDown={handlePointer}
          onPointerMove={handlePointer}
          // A finger leaves when it lifts, and the reader still needs the text.
          onPointerLeave={({ pointerType }) => {
            if (pointerType === "mouse") setActive(null);
          }}
          style={getPlotInsets({ align, hasYAxis })}
          className="touch-pan-y rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          {active !== null && (
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-y-0",
                align === "band" ? "rounded-sm bg-white/10" : "w-px bg-white",
              )}
              style={
                align === "band"
                  ? {
                      left: `${(current / data.length) * 100}%`,
                      width: `${100 / data.length}%`,
                    }
                  : { left: `${(current / Math.max(last, 1)) * 100}%` }
              }
            />
          )}
        </div>
      </div>
    </>
  );
};

import type { CSSProperties } from "react";

/** One line against the others. */
export const SELECTED_COLOR = "hsl(var(--heat-4))";
export const OTHER_COLOR = "#737373";

/** One position on the horizontal axis, with a value per series key. */
export interface PlotRow {
  x: string | number;
  [key: string]: string | number | null | [number, number];
}

export interface PlotSeries {
  key: string;
  /** A bar whose value is a pair goes from the first number to the second. */
  type: "bar" | "line";
  color: string;
  /** Line width. */
  width?: number;
  /** Stacks the bars on top of each other. */
  isStacked?: boolean;
  /** Bar drawn lighter because it is still in progress. */
  inProgressIndex?: number;
  dots?: "plain" | "numbered";
  /** Writes each value above its point. */
  hasLabels?: boolean;
  /** Marks one row with a dot and its value. */
  highlightedIndex?: number;
}

export interface PlotLayout {
  /**
   * Whether each row takes a band, as bars do, or a point, so the first and
   * last rows touch the edges.
   */
  align?: "band" | "point";
  hasYAxis?: boolean;
}

export interface PlotProps extends PlotLayout {
  data: PlotRow[];
  series: PlotSeries[];
  formatX: (x: string | number) => string;
  xTicks?: (string | number)[];
  formatY?: (value: number) => string;
  yTicks?: number[];
  yDomain?: [number, number];
  /** Puts the lowest value at the top. */
  isYReversed?: boolean;
  /** A vertical line, with a dot at `y`. */
  marker?: { x: string | number; y: number };
}

export const X_AXIS_HEIGHT = 24;
export const Y_AXIS_WIDTH = 40;
export const TOP_MARGIN = 8;
/** Room for the last point, which is centered on the edge. */
export const POINT_MARGIN = 8;

/** Places an element exactly over the area where the data is drawn. */
export const getPlotInsets = ({
  align = "band",
  hasYAxis = true,
}: PlotLayout): CSSProperties => ({
  position: "absolute",
  top: TOP_MARGIN,
  bottom: X_AXIS_HEIGHT,
  left: hasYAxis ? Y_AXIS_WIDTH : align === "point" ? POINT_MARGIN : 0,
  right: align === "point" ? POINT_MARGIN : 0,
});

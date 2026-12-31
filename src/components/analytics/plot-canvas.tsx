import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ReferenceDot,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import { ChartContainer } from "@/components/ui/chart";

import {
  PlotProps,
  PlotSeries,
  POINT_MARGIN,
  TOP_MARGIN,
  X_AXIS_HEIGHT,
  Y_AXIS_WIDTH,
} from "./plot-config";

const CHART_CONFIG = {};

const STACK_ID = "stack";

/**
 * The only way into Recharts, also through ui/chart. It is loaded lazily, and
 * vite.config.ts keeps its chunk out of the service worker's precache by name.
 */
const PlotCanvas = ({
  data,
  series,
  align = "band",
  hasYAxis = true,
  formatX,
  xTicks,
  formatY,
  yTicks,
  yDomain,
  isYReversed,
  marker,
}: PlotProps) => {
  const sideMargin = align === "point" ? POINT_MARGIN : 0;

  return (
    <ChartContainer
      config={CHART_CONFIG}
      // The label under the last row can be wider than the row.
      className="aspect-auto h-full w-full [&_.recharts-cartesian-axis-tick_text]:fill-neutral-400 [&_.recharts-surface]:overflow-visible"
    >
      <ComposedChart
        data={data}
        margin={{
          top: TOP_MARGIN,
          right: sideMargin,
          bottom: 0,
          left: hasYAxis ? 0 : sideMargin,
        }}
        accessibilityLayer={false}
      >
        {hasYAxis && <CartesianGrid vertical={false} stroke="#404040" />}
        <XAxis
          dataKey="x"
          height={X_AXIS_HEIGHT}
          tickFormatter={formatX}
          ticks={xTicks}
          tickLine={false}
          axisLine={{ stroke: "#525252" }}
          minTickGap={12}
        />
        <YAxis
          hide={!hasYAxis}
          width={Y_AXIS_WIDTH}
          tickFormatter={formatY}
          ticks={yTicks}
          domain={yDomain}
          reversed={isYReversed}
          allowDecimals={false}
          // Every tick, also the ones Recharts would drop near the edges.
          interval={0}
          tickLine={false}
          tickSize={0}
          tickMargin={6}
          axisLine={false}
        />
        {/* Recharts gives each row a band only when there is a bar. */}
        {align === "band" && !series.some(({ type }) => type === "bar") && (
          <Bar dataKey={() => null} isAnimationActive={false} />
        )}
        {series.map((item) =>
          item.type === "bar"
            ? renderBar(item, data.length)
            : renderLine(item, data.length, formatY),
        )}
        {marker && (
          <ReferenceLine x={marker.x} stroke="white" strokeDasharray="3 3" />
        )}
        {marker && (
          <ReferenceDot
            x={marker.x}
            y={marker.y}
            r={5}
            fill="white"
            stroke="hsl(var(--panel))"
            strokeWidth={2}
          />
        )}
      </ComposedChart>
    </ChartContainer>
  );
};

const renderBar = (
  { key, color, isStacked, inProgressIndex }: PlotSeries,
  count: number,
) => (
  <Bar
    key={key}
    dataKey={key}
    fill={color}
    stackId={isStacked ? STACK_ID : undefined}
    maxBarSize={isStacked ? 44 : 24}
    radius={isStacked ? 0 : [4, 4, 0, 0]}
    isAnimationActive={false}
  >
    {inProgressIndex !== undefined &&
      Array.from({ length: count }, (_, index) => (
        <Cell key={index} fillOpacity={index === inProgressIndex ? 0.5 : 1} />
      ))}
  </Bar>
);

// Without this, Recharts draws a dot of its own for a line with one point.
const renderNoDot = ({ index }: { index: number }) => <g key={index} />;

const renderLine = (
  { key, color, width = 2, dots, hasLabels, highlightedIndex }: PlotSeries,
  count: number,
  formatY?: PlotProps["formatY"],
) => (
  <Line
    key={key}
    dataKey={key}
    type="linear"
    stroke={color}
    strokeWidth={width}
    dot={
      dots === "numbered"
        ? renderNumberedDot
        : dots === "plain"
          ? {
              r: 4,
              fill: color,
              stroke: "hsl(var(--panel))",
              strokeWidth: 1,
            }
          : highlightedIndex !== undefined
            ? renderHighlight({ color, highlightedIndex, count, formatY })
            : hasLabels
              ? renderNoDot
              : false
    }
    activeDot={false}
    isAnimationActive={false}
  >
    {hasLabels && (
      <LabelList
        dataKey={key}
        position="top"
        className="fill-white font-medium"
      />
    )}
  </Line>
);

interface DotProps {
  cx?: number;
  cy?: number | null;
  index: number;
  value?: number | null;
}

const renderHighlight = ({
  color,
  highlightedIndex,
  count,
  formatY = String,
}: {
  color: string;
  highlightedIndex: number;
  count: number;
  formatY?: PlotProps["formatY"];
}) =>
  function Highlight({ cx, cy, index, value }: DotProps) {
    if (index !== highlightedIndex || typeof cy !== "number") {
      return <g key={index} />;
    }

    return (
      <g key={index}>
        <circle
          cx={cx}
          cy={cy}
          r={5}
          fill={color}
          stroke="hsl(var(--panel))"
          strokeWidth={2}
        />
        <text
          x={cx}
          y={cy - 12}
          // Near an edge the number grows towards the inside.
          textAnchor={
            index > count * 0.9
              ? "end"
              : index < count * 0.1
                ? "start"
                : "middle"
          }
          stroke="hsl(var(--panel))"
          strokeWidth={4}
          paintOrder="stroke"
          className="fill-white font-medium"
        >
          {formatY(value ?? 0)}
        </text>
      </g>
    );
  };

const renderNumberedDot = ({ cx, cy, index, value }: DotProps) =>
  typeof cy === "number" && typeof value === "number" ? (
    <g key={index}>
      <circle
        cx={cx}
        cy={cy}
        r={14}
        fill="hsl(var(--primary))"
        stroke="hsl(var(--panel))"
        strokeWidth={2}
      />
      <text
        x={cx}
        y={cy}
        dy="0.35em"
        textAnchor="middle"
        className="fill-white font-medium"
      >
        {value}
      </text>
    </g>
  ) : (
    <g key={index} />
  );

export default PlotCanvas;

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";

import { ChartConfig, ChartContainer } from "@/components/ui/chart";
import type { TrendBucket } from "@/hooks/use-room-analytics";

// The buttons in trend.tsx are laid over the plot with these same sizes.
const AXIS_WIDTH = 36;
const AXIS_HEIGHT = 24;
const TOP_MARGIN = 8;

const chartConfig = {
  accesses: { color: "hsl(var(--primary))" },
  previousAccesses: { color: "#a3a3a3" },
} satisfies ChartConfig;

interface Props {
  trend: TrendBucket[];
  inProgressIndex: number;
  formatTick: (start: string) => string;
}

/**
 * The only way into Recharts, also through ui/chart. It is loaded lazily, and
 * vite.config.ts keeps its chunk out of the service worker's precache by name.
 */
const TrendChart = ({ trend, inProgressIndex, formatTick }: Props) => (
  <ChartContainer
    config={chartConfig}
    className="aspect-auto h-full w-full [&_.recharts-cartesian-axis-tick_text]:fill-neutral-400"
  >
    <ComposedChart
      data={trend}
      margin={{ top: TOP_MARGIN, right: 0, bottom: 0, left: 0 }}
      accessibilityLayer={false}
    >
      <CartesianGrid vertical={false} stroke="#404040" />
      <XAxis
        dataKey="start"
        height={AXIS_HEIGHT}
        tickFormatter={formatTick}
        tickLine={false}
        axisLine={{ stroke: "#525252" }}
        minTickGap={12}
      />
      <YAxis
        width={AXIS_WIDTH}
        allowDecimals={false}
        tickLine={false}
        axisLine={false}
      />
      <Bar
        dataKey="accesses"
        fill="var(--color-accesses)"
        maxBarSize={24}
        radius={[4, 4, 0, 0]}
        isAnimationActive={false}
      >
        {trend.map(({ start }, index) => (
          <Cell key={start} fillOpacity={index === inProgressIndex ? 0.5 : 1} />
        ))}
      </Bar>
      <Line
        dataKey="previousAccesses"
        type="linear"
        stroke="var(--color-previousAccesses)"
        strokeWidth={2}
        dot={false}
        activeDot={false}
        isAnimationActive={false}
      />
    </ComposedChart>
  </ChartContainer>
);

export default TrendChart;

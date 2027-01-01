"use client";
import { chartStrings } from "@weiui/core";
import { forwardRef, type ReactNode } from "react";
import {
  Area,
  Bar,
  Brush,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  Pie,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  AreaChart as ReAreaChart,
  BarChart as ReBarChart,
  LineChart as ReLineChart,
  PieChart as RePieChart,
  RadarChart as ReRadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useEnvironment } from "../../headless/hooks/use-environment";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";
import { EmptyState } from "../EmptyState";
import { VisuallyHidden } from "../VisuallyHidden";

const COLORS = [
  "var(--wui-color-primary)",
  "var(--wui-color-success)",
  "var(--wui-color-warning)",
  "var(--wui-color-destructive)",
  "oklch(0.6 0.15 340)",
  "oklch(0.7 0.15 300)",
  "oklch(0.6 0.15 180)",
  "oklch(0.65 0.15 60)",
];

/** A series is drawn, and follows new data, in the 400ms of --wui-motion-duration-entrance. */
const SERIES_MOTION = { animationBegin: 0, animationDuration: 400 } as const;

/** Axis tick / grid stroke tokens — threaded into Recharts so dark mode flips with the theme. */
const AXIS_TICK_STYLE = { fill: "var(--wui-color-muted-foreground)", fontSize: 12 };
const GRID_STROKE = "var(--wui-color-border)";
const BRUSH_STROKE = "var(--wui-color-primary)";

/**
 * A brush handle: Recharts' own drawing (an 8px bar with two grip lines), and around it a
 * transparent square that is its hit area. The handle is a slider (`role="slider"`, the element
 * Recharts renders around this), so it is a target like any other control: the square is
 * --wui-size-target either way, centred across the bar and standing on its foot: it reaches up over
 * the axis labels, never down onto the legend the chart draws right under the brush (chart.css;
 * the 44 the attributes give is the default target, for an engine that does not size a rect from
 * CSS — still placed so, as the move is a share of the square's own box).
 */
function BrushHandle({
  x,
  y,
  width,
  height,
  stroke,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  stroke?: string | undefined;
}) {
  const lineY = Math.floor(y + height / 2) - 1;
  return (
    <>
      <rect
        className="wui-chart__brush-hit"
        x={x + width / 2}
        y={y + height}
        width={44}
        height={44}
        fill="transparent"
      />
      <rect x={x} y={y} width={width} height={height} fill={stroke} stroke="none" />
      <line x1={x + 1} y1={lineY} x2={x + width - 1} y2={lineY} fill="none" stroke="#fff" />
      <line x1={x + 1} y1={lineY + 2} x2={x + width - 1} y2={lineY + 2} fill="none" stroke="#fff" />
    </>
  );
}

/** Whether the reader asked for less motion: `false` on the server and until hydrated. */
const usePrefersReducedMotion = () => useEnvironment("reducedMotion");

interface DataTableProps {
  columns: string[];
  rows: (string | number)[][];
  caption?: string;
}

/**
 * Each item with a key from its name: the name, numbered by how many items of that name came
 * before it, so that two points of one name stay apart and a point keeps its key as others are
 * added or removed around it.
 */
function keyedByName<Item>(
  items: readonly Item[],
  nameOf: (item: Item) => unknown,
): { key: string; item: Item }[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const name = String(nameOf(item));
    const count = (seen.get(name) ?? 0) + 1;
    seen.set(name, count);
    return { key: `${count}:${name}`, item };
  });
}

function ChartDataTable({ columns, rows, caption }: DataTableProps) {
  return (
    <VisuallyHidden>
      <table>
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {keyedByName(rows, (row) => row[0]).map(({ key, item: row }) => (
            <tr key={key}>
              {columns.map((column, j) => (
                <td key={column}>{row[j]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </VisuallyHidden>
  );
}

interface ChartWrapperProps {
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
  children: ReactNode;
  height?: number;
  dataTable?: DataTableProps;
}

const ChartWrapper = forwardRef<HTMLDivElement, ChartWrapperProps>(
  ({ title, description, className, children, height = 300, dataTable }, ref) => (
    <div ref={ref} className={cn("wui-chart", className)} data-wui-component="chart">
      {title && <div className="wui-chart__title">{title}</div>}
      {description && <div className="wui-chart__description">{description}</div>}
      <ResponsiveContainer width="100%" height={height}>
        {children as React.ReactElement}
      </ResponsiveContainer>
      {dataTable && <ChartDataTable {...dataTable} />}
    </div>
  ),
);
ChartWrapper.displayName = "ChartWrapper";

/** Formatter used by Recharts tick / tooltip APIs. */
export type AxisFormatter = (value: unknown) => string;

/**
 * Custom legend / tooltip pattern
 * --------------------------------
 * All chart components accept `legend` and `tooltip` slots. Pass a Recharts
 * `<Legend content={...} />` or `<Tooltip content={...} />` to fully replace
 * the default UI — useful when you need branded tooltips or a filterable
 * legend. If `legend`/`tooltip` is `null`, the slot is omitted entirely.
 *
 * @example
 *   import { Legend, Tooltip } from "recharts";
 *   <BarChart
 *     data={data}
 *     dataKeys={["sales"]}
 *     legend={<Legend verticalAlign="top" iconType="circle" />}
 *     tooltip={<Tooltip cursor={{ fill: "var(--wui-color-muted)" }} />}
 *   />
 */
export interface ChartProps {
  /** Array of data rows; each row is a record keyed by `xKey` plus each `dataKeys` entry. */
  data: Record<string, unknown>[];
  /** Keys within each row used as series (one line/bar/area per key). */
  dataKeys: string[];
  /** Key within each row used for the x-axis category. @default "name" */
  xKey?: string;
  /** Chart title rendered above the plot and used as `aria-label` fallback. */
  title?: ReactNode;
  /** Secondary description rendered under the title. */
  description?: ReactNode;
  /** Plot height in pixels. */
  height?: number;
  /** Additional CSS classes merged onto the chart wrapper. */
  className?: string;
  /** Palette for series colors. Cycles if there are more series than colors. */
  colors?: string[];
  /** When true, stacks all series under a shared `stackId`. Pass a string to supply a custom stack id. */
  stacked?: boolean | string;
  /** Formatter applied to x-axis ticks. */
  xAxisFormatter?: AxisFormatter;
  /** Formatter applied to y-axis ticks and tooltip values. */
  yAxisFormatter?: AxisFormatter;
  /** Render a Recharts Brush under the plot for zoom / pan. */
  showBrush?: boolean;
  /** Node rendered when `data` is empty. Defaults to an `EmptyState` with the strings table's `chart` text. */
  emptyState?: ReactNode;
  /** Replace the default tooltip. Pass `null` to remove it. */
  tooltip?: ReactNode;
  /** Replace the default legend. Pass `null` to remove it. */
  legend?: ReactNode;
}

function stringify(v: unknown): string | number {
  if (typeof v === "number" || typeof v === "string") return v;
  if (v == null) return "";
  return String(v);
}

function buildTable(
  data: Record<string, unknown>[],
  dataKeys: string[],
  xKey: string,
): DataTableProps {
  return {
    columns: [xKey, ...dataKeys],
    rows: data.map((d) => [stringify(d[xKey]), ...dataKeys.map((k) => stringify(d[k]))]),
  };
}

/**
 * The role of the plot's `svg`. A plot is one image, and what is inside an image is not offered to
 * assistive technology; a brush's two handles are sliders a keyboard reaches, so a plot with a
 * brush is a named group instead, in which they are found and operated.
 */
const plotRole = (showBrush: boolean | undefined) => (showBrush ? "group" : "img");

/** Coerce `stacked` prop to a concrete stackId string, or undefined when disabled. */
function resolveStackId(stacked: boolean | string | undefined): string | undefined {
  if (!stacked) return undefined;
  return typeof stacked === "string" ? stacked : "stack-1";
}

interface EmptyShellProps {
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
  emptyState?: ReactNode;
}

const EmptyShell = forwardRef<HTMLDivElement, EmptyShellProps>(
  ({ title, description, className, emptyState }, ref) => {
    const strings = useGroupStrings("chart", chartStrings);
    return (
      <div ref={ref} className={cn("wui-chart", className)} data-wui-component="chart">
        {title && <div className="wui-chart__title">{title}</div>}
        {description && <div className="wui-chart__description">{description}</div>}
        {emptyState ?? <EmptyState title={strings.empty} description={strings.emptyDescription} />}
      </div>
    );
  },
);
EmptyShell.displayName = "ChartEmptyShell";

/** Tooltip / legend defaults respect `null` opt-out while allowing user slots. */
function resolveTooltip(tooltip: ReactNode, yFormatter?: AxisFormatter): ReactNode {
  if (tooltip === null) return null;
  if (tooltip !== undefined) return tooltip;
  return yFormatter ? <Tooltip formatter={(value) => yFormatter(value)} /> : <Tooltip />;
}

function resolveLegend(legend: ReactNode): ReactNode {
  if (legend === null) return null;
  if (legend !== undefined) return legend;
  return <Legend />;
}

/**
 * Bar chart with stacked / brush / axis-formatter / empty-state / token-themed axes.
 *
 * @see {@link ChartProps} for custom legend / tooltip slot examples.
 */
export const BarChart = forwardRef<HTMLDivElement, ChartProps>(
  (
    {
      data,
      dataKeys,
      xKey = "name",
      colors = COLORS,
      stacked,
      xAxisFormatter,
      yAxisFormatter,
      showBrush,
      emptyState,
      tooltip,
      legend,
      ...rest
    },
    ref,
  ) => {
    const reduced = usePrefersReducedMotion();
    const animated = !reduced;
    const stackId = resolveStackId(stacked);
    if (!data || data.length === 0) {
      return <EmptyShell ref={ref} {...rest} emptyState={emptyState} />;
    }
    return (
      <ChartWrapper ref={ref} {...rest} dataTable={buildTable(data, dataKeys, xKey)}>
        <ReBarChart
          data={data}
          role={plotRole(showBrush)}
          aria-label={typeof rest.title === "string" ? rest.title : "Bar chart"}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis
            dataKey={xKey}
            tick={AXIS_TICK_STYLE}
            stroke={GRID_STROKE}
            tickFormatter={xAxisFormatter}
          />
          <YAxis tick={AXIS_TICK_STYLE} stroke={GRID_STROKE} tickFormatter={yAxisFormatter} />
          {resolveTooltip(tooltip, yAxisFormatter)}
          {resolveLegend(legend)}
          {dataKeys.map((key, i) => (
            <Bar
              key={key}
              dataKey={key}
              fill={colors[i % colors.length]}
              radius={[4, 4, 0, 0]}
              isAnimationActive={animated}
              {...SERIES_MOTION}
              stackId={stackId}
            />
          ))}
          {showBrush && (
            <Brush
              dataKey={xKey}
              height={24}
              stroke={BRUSH_STROKE}
              travellerWidth={8}
              traveller={BrushHandle}
            />
          )}
        </ReBarChart>
      </ChartWrapper>
    );
  },
);
BarChart.displayName = "BarChart";

/**
 * Line chart with brush / axis-formatter / empty-state / token-themed axes.
 *
 * @see {@link ChartProps} for custom legend / tooltip slot examples.
 */
export const LineChart = forwardRef<HTMLDivElement, ChartProps>(
  (
    {
      data,
      dataKeys,
      xKey = "name",
      colors = COLORS,
      xAxisFormatter,
      yAxisFormatter,
      showBrush,
      emptyState,
      tooltip,
      legend,
      ...rest
    },
    ref,
  ) => {
    const reduced = usePrefersReducedMotion();
    const animated = !reduced;
    if (!data || data.length === 0) {
      return <EmptyShell ref={ref} {...rest} emptyState={emptyState} />;
    }
    return (
      <ChartWrapper ref={ref} {...rest} dataTable={buildTable(data, dataKeys, xKey)}>
        <ReLineChart
          data={data}
          role={plotRole(showBrush)}
          aria-label={typeof rest.title === "string" ? rest.title : "Line chart"}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis
            dataKey={xKey}
            tick={AXIS_TICK_STYLE}
            stroke={GRID_STROKE}
            tickFormatter={xAxisFormatter}
          />
          <YAxis tick={AXIS_TICK_STYLE} stroke={GRID_STROKE} tickFormatter={yAxisFormatter} />
          {resolveTooltip(tooltip, yAxisFormatter)}
          {resolveLegend(legend)}
          {dataKeys.map((key, i) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={colors[i % colors.length]}
              strokeWidth={2}
              dot={{ r: 3 }}
              isAnimationActive={animated}
              {...SERIES_MOTION}
            />
          ))}
          {showBrush && (
            <Brush
              dataKey={xKey}
              height={24}
              stroke={BRUSH_STROKE}
              travellerWidth={8}
              traveller={BrushHandle}
            />
          )}
        </ReLineChart>
      </ChartWrapper>
    );
  },
);
LineChart.displayName = "LineChart";

/**
 * Area chart with stacked / brush / axis-formatter / empty-state / token-themed axes.
 *
 * @see {@link ChartProps} for custom legend / tooltip slot examples.
 */
export const AreaChart = forwardRef<HTMLDivElement, ChartProps>(
  (
    {
      data,
      dataKeys,
      xKey = "name",
      colors = COLORS,
      stacked,
      xAxisFormatter,
      yAxisFormatter,
      showBrush,
      emptyState,
      tooltip,
      legend,
      ...rest
    },
    ref,
  ) => {
    const reduced = usePrefersReducedMotion();
    const animated = !reduced;
    const stackId = resolveStackId(stacked);
    if (!data || data.length === 0) {
      return <EmptyShell ref={ref} {...rest} emptyState={emptyState} />;
    }
    return (
      <ChartWrapper ref={ref} {...rest} dataTable={buildTable(data, dataKeys, xKey)}>
        <ReAreaChart
          data={data}
          role={plotRole(showBrush)}
          aria-label={typeof rest.title === "string" ? rest.title : "Area chart"}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis
            dataKey={xKey}
            tick={AXIS_TICK_STYLE}
            stroke={GRID_STROKE}
            tickFormatter={xAxisFormatter}
          />
          <YAxis tick={AXIS_TICK_STYLE} stroke={GRID_STROKE} tickFormatter={yAxisFormatter} />
          {resolveTooltip(tooltip, yAxisFormatter)}
          {resolveLegend(legend)}
          {dataKeys.map((key, i) => (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              stroke={colors[i % colors.length]}
              fill={colors[i % colors.length]}
              fillOpacity={0.2}
              isAnimationActive={animated}
              {...SERIES_MOTION}
              stackId={stackId}
            />
          ))}
          {showBrush && (
            <Brush
              dataKey={xKey}
              height={24}
              stroke={BRUSH_STROKE}
              travellerWidth={8}
              traveller={BrushHandle}
            />
          )}
        </ReAreaChart>
      </ChartWrapper>
    );
  },
);
AreaChart.displayName = "AreaChart";

export interface PieChartProps {
  /** Slice data — each entry is `{ name, value }`. */
  data: { name: string; value: number }[];
  /** Chart title rendered above the plot. */
  title?: ReactNode;
  /** Secondary description rendered under the title. */
  description?: ReactNode;
  /** Plot height in pixels. */
  height?: number;
  /** Additional CSS classes merged onto the chart wrapper. */
  className?: string;
  /** Palette for slice colors. Cycles if there are more slices than colors. */
  colors?: string[];
  /** When true, renders as a donut (inner radius cut-out). */
  donut?: boolean;
  /** Node rendered when `data` is empty. */
  emptyState?: ReactNode;
  /** Replace the default tooltip. Pass `null` to remove it. */
  tooltip?: ReactNode;
  /** Replace the default legend. Pass `null` to remove it. */
  legend?: ReactNode;
  /** Formatter applied to tooltip values. */
  valueFormatter?: AxisFormatter;
}

/**
 * Pie chart with empty-state / token-themed defaults.
 *
 * @see {@link ChartProps} for custom legend / tooltip slot examples.
 */
export const PieChart = forwardRef<HTMLDivElement, PieChartProps>(
  ({ data, colors = COLORS, donut, emptyState, tooltip, legend, valueFormatter, ...rest }, ref) => {
    const reduced = usePrefersReducedMotion();
    const animated = !reduced;
    if (!data || data.length === 0) {
      return <EmptyShell ref={ref} {...rest} emptyState={emptyState} />;
    }
    return (
      <ChartWrapper
        ref={ref}
        {...rest}
        dataTable={{
          columns: ["name", "value"],
          rows: data.map((d) => [d.name, d.value]),
        }}
      >
        <RePieChart
          role="img"
          aria-label={typeof rest.title === "string" ? rest.title : "Pie chart"}
        >
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={donut ? "50%" : 0}
            outerRadius="80%"
            label
            isAnimationActive={animated}
            {...SERIES_MOTION}
          >
            {keyedByName(data, (point) => point.name).map(({ key }, i) => (
              <Cell key={key} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          {resolveTooltip(tooltip, valueFormatter)}
          {resolveLegend(legend)}
        </RePieChart>
      </ChartWrapper>
    );
  },
);
PieChart.displayName = "PieChart";

export const DonutChart = forwardRef<HTMLDivElement, Omit<PieChartProps, "donut">>((props, ref) => (
  <PieChart ref={ref} {...props} donut />
));
DonutChart.displayName = "DonutChart";

export interface RadarChartProps {
  /** Array of data rows; each row is a record keyed by `angleKey` plus each `dataKeys` entry. */
  data: Record<string, unknown>[];
  /** Keys within each row used as series (one radar polygon per key). */
  dataKeys: string[];
  /** Key within each row used for the radial axis label. @default "subject" */
  angleKey?: string;
  /** Chart title rendered above the plot. */
  title?: ReactNode;
  /** Secondary description rendered under the title. */
  description?: ReactNode;
  /** Plot height in pixels. */
  height?: number;
  /** Additional CSS classes merged onto the chart wrapper. */
  className?: string;
  /** Palette for series colors. Cycles if there are more series than colors. */
  colors?: string[];
  /** Node rendered when `data` is empty. */
  emptyState?: ReactNode;
  /** Replace the default tooltip. Pass `null` to remove it. */
  tooltip?: ReactNode;
  /** Replace the default legend. Pass `null` to remove it. */
  legend?: ReactNode;
}

/**
 * Radar chart with empty-state / token-themed defaults.
 *
 * @see {@link ChartProps} for custom legend / tooltip slot examples.
 */
export const RadarChart = forwardRef<HTMLDivElement, RadarChartProps>(
  (
    { data, dataKeys, angleKey = "subject", colors = COLORS, emptyState, tooltip, legend, ...rest },
    ref,
  ) => {
    const reduced = usePrefersReducedMotion();
    const animated = !reduced;
    if (!data || data.length === 0) {
      return <EmptyShell ref={ref} {...rest} emptyState={emptyState} />;
    }
    return (
      <ChartWrapper ref={ref} {...rest} dataTable={buildTable(data, dataKeys, angleKey)}>
        <ReRadarChart
          data={data}
          cx="50%"
          cy="50%"
          outerRadius="80%"
          role="img"
          aria-label={typeof rest.title === "string" ? rest.title : "Radar chart"}
        >
          <PolarGrid stroke={GRID_STROKE} />
          <PolarAngleAxis dataKey={angleKey} tick={AXIS_TICK_STYLE} stroke={GRID_STROKE} />
          <PolarRadiusAxis tick={{ ...AXIS_TICK_STYLE, fontSize: 10 }} stroke={GRID_STROKE} />
          {dataKeys.map((key, i) => (
            <Radar
              key={key}
              dataKey={key}
              stroke={colors[i % colors.length]}
              fill={colors[i % colors.length]}
              fillOpacity={0.2}
              isAnimationActive={animated}
              {...SERIES_MOTION}
            />
          ))}
          {resolveTooltip(tooltip)}
          {resolveLegend(legend)}
        </ReRadarChart>
      </ChartWrapper>
    );
  },
);
RadarChart.displayName = "RadarChart";

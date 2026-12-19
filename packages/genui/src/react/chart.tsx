"use client";

/*
 * `@weiui/genui/react/chart`: what Chart (opt-in, React only) renders with. It imports only
 * `@weiui/react/chart`, so a host that opts in to anything else never bundles Recharts:
 *
 *   <GenUI components={{ ...standardComponents, ...chartComponents }} adapters={chartAdapters} />
 */

import {
  AreaChart,
  BarChart,
  DonutChart,
  LineChart,
  PieChart,
  RadarChart,
} from "@weiui/react/chart";
import type { ReactNode } from "react";
import type { JsonValue } from "../format";
import { type Adapter, Contents, omit, open, type ReactComponents, records } from "./adapters";

export const chartComponents: ReactComponents = {
  AreaChart,
  BarChart,
  DonutChart,
  LineChart,
  PieChart,
  RadarChart,
};

/** The chart export each `kind` draws with. */
const KINDS: Readonly<Record<string, string>> = {
  bar: "BarChart",
  line: "LineChart",
  area: "AreaChart",
  pie: "PieChart",
  donut: "DonutChart",
  radar: "RadarChart",
};

const keysOf = (value: JsonValue | undefined): string[] =>
  Array.isArray(value) ? value.filter((key): key is string => typeof key === "string") : [];

export const chartAdapters: Readonly<Record<string, Adapter>> = {
  Chart: {
    uses: Object.values(KINDS),
    render: ({ C, props, attrs }) => {
      const kind =
        typeof props.kind === "string" && Object.hasOwn(KINDS, props.kind) ? props.kind : "bar";
      const Component = open(C[KINDS[kind] as string]);
      const rows = records(props.data);
      const dataKeys = keysOf(props.dataKeys);
      const xKey = typeof props.xKey === "string" ? props.xKey : "name";
      // Stacking and the brush are the cartesian charts' only.
      const common = omit(props, "kind", "data", "dataKeys", "xKey", "stacked", "showBrush");
      let chart: ReactNode;
      if (kind === "pie" || kind === "donut") {
        // One series: each row is a slice, named by `xKey`, of the first key's number.
        const [series] = dataKeys;
        const slices = rows.flatMap((row) => {
          const value = series === undefined ? undefined : row[series];
          return typeof value === "number" ? [{ name: String(row[xKey] ?? ""), value }] : [];
        });
        chart = <Component {...common} data={slices} />;
      } else if (kind === "radar") {
        chart = <Component {...common} data={rows} dataKeys={dataKeys} angleKey={xKey} />;
      } else {
        chart = (
          <Component
            {...omit(props, "kind", "data", "dataKeys")}
            data={rows}
            dataKeys={dataKeys}
            xKey={xKey}
          />
        );
      }
      return <Contents attrs={attrs}>{chart}</Contents>;
    },
  },
};

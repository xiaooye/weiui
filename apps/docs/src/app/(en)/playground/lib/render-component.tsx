"use client";
import * as Main from "@weiui/react";
import { Spinner } from "@weiui/react";
import { createElement, lazy, type ReactNode, Suspense } from "react";

const heavyLazy: Record<string, ReturnType<typeof lazy>> = {
  // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  Editor: lazy(() => import("@weiui/react/editor").then((m) => ({ default: m.Editor as any }))),
  DataTable: lazy(() =>
    // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    import("@weiui/react/data-table").then((m) => ({ default: m.DataTable as any })),
  ),
  // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  BarChart: lazy(() => import("@weiui/react/chart").then((m) => ({ default: m.BarChart as any }))),
  LineChart: lazy(() =>
    // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    import("@weiui/react/chart").then((m) => ({ default: m.LineChart as any })),
  ),
  AreaChart: lazy(() =>
    // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    import("@weiui/react/chart").then((m) => ({ default: m.AreaChart as any })),
  ),
  // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  PieChart: lazy(() => import("@weiui/react/chart").then((m) => ({ default: m.PieChart as any }))),
  DonutChart: lazy(() =>
    // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    import("@weiui/react/chart").then((m) => ({ default: m.DonutChart as any })),
  ),
  RadarChart: lazy(() =>
    // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    import("@weiui/react/chart").then((m) => ({ default: m.RadarChart as any })),
  ),
};

export function renderComponent(name: string, props: Record<string, unknown>): ReactNode {
  if (name in heavyLazy) {
    // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    const Heavy = heavyLazy[name]!;
    // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    return <Suspense fallback={<Spinner />}>{createElement(Heavy as any, props as any)}</Suspense>;
  }
  // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  const Comp = (Main as any)[name];
  if (!Comp) return <div role="alert">Unknown component: {name}</div>;
  return createElement(Comp, props);
}

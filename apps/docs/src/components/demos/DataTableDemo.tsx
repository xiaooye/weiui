"use client";

import dynamic from "next/dynamic";

const DataTableDemoInner = dynamic(() => import("./DataTableDemoInner"), {
  ssr: false,
  loading: () => <div className="wui-skeleton wui-preview__table-placeholder" />,
});

export function DataTableDemo() {
  return <DataTableDemoInner />;
}

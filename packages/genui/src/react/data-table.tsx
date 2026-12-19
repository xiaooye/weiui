"use client";

/*
 * `@weiui/genui/react/data-table`: what DataTable (opt-in, React only) renders with. It imports
 * only `@weiui/react/data-table`, so a host that opts in to anything else never bundles TanStack
 * Table:
 *
 *   <GenUI components={{ ...standardComponents, ...dataTableComponents }} adapters={dataTableAdapters} />
 */

import { DataTable } from "@weiui/react/data-table";
import type { JsonValue } from "../format";
import { type Adapter, Contents, omit, open, type ReactComponents, records } from "./adapters";

export const dataTableComponents: ReactComponents = { DataTable };

export const dataTableAdapters: Readonly<Record<string, Adapter>> = {
  DataTable: {
    uses: ["DataTable"],
    render: ({ C, node, props, attrs, fire }) => {
      const Component = open(C.DataTable);
      const changed = node.on.change === undefined ? undefined : () => fire("change");
      return (
        <Contents attrs={attrs}>
          <Component
            {...omit(props, "data", "columns")}
            data={records(props.data)}
            // A column's cell shows its row's value as text: TanStack's own default cell.
            columns={records(props.columns)}
            onSortingChange={changed}
            onGlobalFilterChange={changed}
            onRowSelectionChange={changed}
            onRowClick={
              node.on.press === undefined
                ? undefined
                : (row: Readonly<Record<string, JsonValue>>) => fire("press", { ...row })
            }
          />
        </Contents>
      );
    },
  },
};

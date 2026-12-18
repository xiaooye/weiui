/*
 * React's three ecosystem integrations — Editor (Tiptap), the charts (Recharts) and DataTable
 * (TanStack Table) — as fixture pages. They exist in React only and have no Core controller, so
 * the shared scenarios (`@weiui/scenarios`) do not mount them; these pages put them under the
 * same audits as every other component (`src/page/integrations.ts` holds their names and their
 * scenarios).
 */
import type { ComponentType } from "react";
import { BarChart, LineChart } from "../../../react/src/components/Chart";
import { createColumnHelper, DataTable } from "../../../react/src/components/DataTable";
import { Editor } from "../../../react/src/components/Editor";
import type { IntegrationFixtureName } from "../page/integrations";

const VISITS = [
  { name: "Mon", visits: 120, signups: 12 },
  { name: "Tue", visits: 180, signups: 20 },
  { name: "Wed", visits: 150, signups: 16 },
  { name: "Thu", visits: 210, signups: 28 },
  { name: "Fri", visits: 170, signups: 18 },
];

interface Person {
  name: string;
  role: string;
  city: string;
}
const PEOPLE: Person[] = [
  { name: "Mira", role: "Designer", city: "Lisbon" },
  { name: "Ada", role: "Engineer", city: "London" },
  { name: "Noor", role: "Manager", city: "Oslo" },
  { name: "Bo", role: "Engineer", city: "Berlin" },
  { name: "Kai", role: "Designer", city: "Kyoto" },
  { name: "Zed", role: "Analyst", city: "Zagreb" },
];
const column = createColumnHelper<Person>();
const COLUMNS = [
  column.accessor("name", { header: "Name" }),
  column.accessor("role", { header: "Role" }),
  column.accessor("city", { header: "City" }),
];

export const integrationFixtures: Record<IntegrationFixtureName, ComponentType> = {
  editor: () => (
    <>
      <Editor label="Notes" defaultValue="<p>First draft.</p>" showCount />
      <button type="button">After</button>
    </>
  ),
  chart: () => (
    <>
      <BarChart title="Signups" description="Signups a day" data={VISITS} dataKeys={["signups"]} />
      <LineChart
        title="Visits"
        description="Visits a day, with a brush to narrow the days shown"
        data={VISITS}
        dataKeys={["visits"]}
        showBrush
      />
      <button type="button">After</button>
    </>
  ),
  "data-table": () => (
    <>
      <DataTable
        data={PEOPLE}
        columns={COLUMNS}
        searchable
        selectable
        pageSize={4}
        pageSizeOptions={[4, 8]}
        getRowId={(person) => person.name}
      />
      <button type="button">After</button>
    </>
  ),
};

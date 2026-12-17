import { createColumnHelper, DataTable } from "@weiui/react/data-table";

interface User {
  name: string;
  email: string;
  role: string;
}

const columnHelper = createColumnHelper<User>();
const columns = [
  columnHelper.accessor("name", { header: "Name" }),
  columnHelper.accessor("email", { header: "Email" }),
  columnHelper.accessor("role", { header: "Role" }),
];
const users: User[] = [
  { name: "Ada Lovelace", email: "ada@example.com", role: "Admin" },
  { name: "Grace Hopper", email: "grace@example.com", role: "Editor" },
  { name: "Alan Turing", email: "alan@example.com", role: "Viewer" },
  { name: "Edsger Dijkstra", email: "edsger@example.com", role: "Editor" },
];

export default function App() {
  return <DataTable data={users} columns={columns} searchable pageSize={10} />;
}

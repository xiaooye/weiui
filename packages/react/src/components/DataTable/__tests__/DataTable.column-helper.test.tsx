import { createColumnHelper } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable } from "../DataTable";

interface Person {
  name: string;
  age: number;
}

describe("DataTable columns made by createColumnHelper", () => {
  it("are accepted as they are, whatever the type of each column's value", () => {
    const helper = createColumnHelper<Person>();
    const columns = [
      helper.accessor("name", { header: "Name", cell: (info) => info.getValue().toUpperCase() }),
      helper.accessor("age", { header: "Age" }),
      helper.display({ id: "actions", header: "", cell: () => "edit" }),
    ];
    render(<DataTable data={[{ name: "Ada", age: 36 }]} columns={columns} />);
    expect(screen.getByText("ADA")).toBeInTheDocument();
    expect(screen.getByText("36")).toBeInTheDocument();
  });
});

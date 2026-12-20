/** Representative public value for a registry family. */
export function reactExport(name: string): string {
  return name === "Chart" ? "BarChart" : name;
}

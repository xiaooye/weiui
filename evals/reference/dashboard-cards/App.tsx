import { Badge, Card, CardContent, CardHeader } from "@weiui/react";

const stats = [
  { label: "Revenue", value: "$12,400", badge: "Up", color: "success" },
  { label: "Orders", value: "318", badge: "Steady", color: "primary" },
  { label: "Refunds", value: "4", badge: "Watch", color: "warning" },
] as const;

export default function App() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))",
        gap: "var(--wui-spacing-4)",
      }}
    >
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardHeader>{stat.label}</CardHeader>
          <CardContent>
            <strong style={{ fontSize: "var(--wui-font-size-2xl)" }}>{stat.value}</strong>{" "}
            <Badge color={stat.color}>{stat.badge}</Badge>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

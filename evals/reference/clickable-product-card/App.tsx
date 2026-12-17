import { Card, CardContent } from "@weiui/react";

export default function App() {
  return (
    <Card>
      <CardContent>
        <a href="/products/aurora" style={{ color: "inherit", textDecoration: "none" }}>
          <strong>Aurora lamp</strong>
          <p>$49</p>
        </a>
      </CardContent>
    </Card>
  );
}

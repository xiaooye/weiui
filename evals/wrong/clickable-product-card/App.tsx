import { Card, CardContent } from "@weiui/react";

export default function App() {
  return (
    <Card>
      <CardContent>
        <div onClick={() => window.location.assign("/products/aurora")}>
          <strong>Aurora lamp</strong>
          <p>$49</p>
        </div>
      </CardContent>
    </Card>
  );
}

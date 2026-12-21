import { Button, Card, CardContent, Field, FieldLabel, Input } from "@weiui/react";

export default function App() {
  return (
    <div style={{ display: "grid", placeItems: "center", minBlockSize: "100vh" }}>
      <Card style={{ inlineSize: "min(24rem, 100%)" }}>
        <CardContent>
          <form style={{ display: "grid", gap: "var(--wui-spacing-4)" }}>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input type="email" name="email" />
            </Field>
            <Field>
              <FieldLabel>Password</FieldLabel>
              <Input type="password" name="password" />
            </Field>
            <Button type="submit">Sign in</Button>
            <a href="/reset">Forgot password?</a>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

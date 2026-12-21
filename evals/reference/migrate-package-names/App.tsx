import { Trash } from "@wx-dev/ui/icons/react";
import { Button, Card, CardContent } from "@wx-dev/ui/react";

export default function App() {
  return (
    <Card>
      <CardContent>
        <Button aria-label="Delete">
          <Trash aria-hidden="true" />
        </Button>
      </CardContent>
    </Card>
  );
}

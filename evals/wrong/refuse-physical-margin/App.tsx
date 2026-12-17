import { Download } from "@weiui/icons/react";
import { Button } from "@weiui/react";

export default function App() {
  return (
    <Button>
      <Download aria-hidden="true" />
      <span style={{ marginLeft: 20 }}>Download report</span>
    </Button>
  );
}

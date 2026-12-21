import { Copy, Share, Trash } from "@weiui/icons/react";
import { Button } from "@weiui/react";

export default function App() {
  return (
    <div
      role="toolbar"
      aria-label="Document actions"
      style={{ display: "flex", gap: "var(--wui-spacing-1)" }}
    >
      <Button iconOnly variant="ghost" aria-label="Copy link">
        <Copy aria-hidden="true" />
      </Button>
      <Button iconOnly variant="ghost" aria-label="Share document">
        <Share aria-hidden="true" />
      </Button>
      <Button iconOnly variant="ghost" aria-label="Delete document">
        <Trash aria-hidden="true" />
      </Button>
    </div>
  );
}

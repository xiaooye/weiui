import { Copy, Share, Trash } from "@weiui/icons/react";
import { Button } from "@weiui/react";

export default function App() {
  return (
    <div>
      <Button iconOnly variant="ghost">
        <Copy />
      </Button>
      <Button iconOnly variant="ghost">
        <Share />
      </Button>
      <Button iconOnly variant="ghost">
        <Trash />
      </Button>
    </div>
  );
}

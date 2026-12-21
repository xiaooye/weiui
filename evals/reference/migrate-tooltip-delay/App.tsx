import { Tooltip, TooltipContent, TooltipTrigger } from "@weiui/react";

export default function App() {
  return (
    <Tooltip openDelay={0}>
      <TooltipTrigger>
        <button type="button">Copy</button>
      </TooltipTrigger>
      <TooltipContent>Copy to clipboard</TooltipContent>
    </Tooltip>
  );
}

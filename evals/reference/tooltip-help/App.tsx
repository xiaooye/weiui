import { Tooltip, TooltipContent, TooltipTrigger } from "@weiui/react";

export default function App() {
  return (
    <Tooltip>
      <TooltipTrigger>
        <button type="button">Help</button>
      </TooltipTrigger>
      <TooltipContent>Opens the help centre</TooltipContent>
    </Tooltip>
  );
}

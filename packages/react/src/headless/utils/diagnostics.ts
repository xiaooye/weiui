import { invariant, outsideRootMessage } from "@weiui/core";

declare const process: { env: { NODE_ENV?: string } };

/**
 * The checks behind WeiUI's diagnostics are Core's (`@weiui/core`, `diagnostics-checks.ts`): every
 * runtime raises the same ones. This module hands them on under the names React's code uses.
 */
export {
  checkAccessibleName,
  checkControlLabel,
  checkOverlayName,
  checkTooltipTrigger,
  hasAccessibleName,
  hasControlLabel,
  isKeyboardFocusable,
  warnDuplicate,
  warnDuplicates,
  warnUnnamedOverlay,
} from "@weiui/core";

/**
 * The context of the root a part was rendered under; throws WUI101 when there is none.
 * `part` names what the reader rendered, when the caller knows it.
 */
export function requireRoot<Value>(context: Value | null, root: string, part?: string): Value {
  invariant(
    context,
    "WUI101",
    // In a production build the error is the code alone (`invariant`): the text falls out of it.
    process.env.NODE_ENV === "production" ? "" : outsideRootMessage(root, part, "@weiui/react"),
  );
  return context;
}

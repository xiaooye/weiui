/*
 * The Svelte side of WeiUI's diagnostics (the checks are Core's, `diagnostics-checks.ts`). Each
 * export asks `process.env.NODE_ENV`, written as that exact expression so that a bundler replaces
 * it, once, as the module is read: a production build keeps the branch that does nothing, and the
 * checks, their messages and Core's reporting fall out of the bundle.
 */
import {
  diagnosePart,
  invariant,
  outsideRootMessage,
  type PartChecks,
  registerUniqueValue,
} from "@weiui/core";
import { untrack } from "svelte";

declare const process: { env: { NODE_ENV?: string } };

type Attachment = ((element: Element) => void) | undefined;

const nothing = (): undefined => undefined;

function checkedDev(checks: PartChecks, skip?: boolean): Attachment {
  if (skip) return undefined;
  // Read once, as the element is attached; nothing it reads makes it run again.
  return (element) => untrack(() => diagnosePart(element, checks));
}

/**
 * An attachment for a part's element (`{@attach diagnosed(…)}`): the element is checked once, when
 * it is mounted (WUI102, WUI103, WUI104, WUI108). `skip`: the part renders the consumer's own
 * element (`child`), which checks itself.
 */
export const diagnosed: (checks: PartChecks, skip?: boolean) => Attachment =
  process.env.NODE_ENV === "production" ? nothing : checkedDev;

function uniqueValueDev(group: object, component: string, item: string, value: () => string): void {
  $effect(() => registerUniqueValue(group, component, item, value()));
}

/**
 * Registers an item of a group (the group is what its root shares) while its component lives, and
 * reports WUI107 when another item of the group holds the same value. Called as the component
 * starts.
 */
export const uniqueValue: (
  group: object,
  component: string,
  item: string,
  value: () => string,
) => void = process.env.NODE_ENV === "production" ? nothing : uniqueValueDev;

/**
 * Throws WUI101: `part` was rendered outside `root`. In production the error is the code alone
 * (what Core's `invariant` throws there), written here so that the build keeps none of Core's
 * reporting for it.
 */
export function outsideRoot(root: string, part: string): never {
  if (process.env.NODE_ENV !== "production")
    invariant(false, "WUI101", outsideRootMessage(root, part, "@weiui/svelte"));
  throw new Error("[WeiUI WUI101]");
}

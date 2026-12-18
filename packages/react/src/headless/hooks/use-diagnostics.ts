import { describeDiagnostic, warnOnce } from "@weiui/core";
import { type Ref, useEffect, useMemo, useRef } from "react";
import {
  checkAccessibleName,
  checkControlLabel,
  checkOverlayName,
  checkTooltipTrigger,
  warnDuplicate,
  warnDuplicates,
} from "../utils/diagnostics";
import { mergeRefs } from "../utils/merge-refs";

/**
 * The React side of WeiUI's diagnostics. Each hook here asks `process.env.NODE_ENV`, written as
 * that exact expression so that a bundler replaces it: in a production build the hook does
 * nothing and calls no hook (no state, ref or effect), and the checks, their messages and Core's
 * reporting fall out of the bundle. In development a check reads an element once, as it is
 * attached, and never during render. Each hook is chosen once, as the module is read, by a
 * conditional on that expression: a bundler keeps the one branch, and drops what only the other
 * names.
 */
declare const process: { env: { NODE_ENV?: string } };

type ElementCheck<Node extends Element> = (element: Node) => void;

/** A production build's hook of a check with nothing to give back. */
const nothing = () => {};

function useDiagnosticRefDev<Node extends Element>(
  check: ElementCheck<Node>,
  outer: Ref<Node> | undefined,
): Ref<Node> | undefined {
  const latest = useRef(check);
  latest.current = check;
  const checked = useRef<Element | null>(null);
  return useMemo(
    () =>
      mergeRefs<Node>(outer, (node) => {
        if (node === null || checked.current === node) return;
        checked.current = node;
        latest.current(node);
      }),
    [outer],
  );
}

/**
 * A ref to put on an element, which checks it once, when it is attached. The consumer's own ref
 * (`outer`) keeps working: the result hands the element to both.
 */
export const useDiagnosticRef: <Node extends Element>(
  check: ElementCheck<Node>,
  outer?: Ref<Node>,
) => Ref<Node> | undefined =
  process.env.NODE_ENV === "production" ? (_check, outer) => outer : useDiagnosticRefDev;

/** A prop an owner holds, and the handler that lets the component ask the owner to change it. */
export type OwnerHeldProp = readonly [prop: string, handler: string | readonly string[]];

type Options = Record<string, unknown>;

function useOwnerHeldDev(component: string, options: object, props: readonly OwnerHeldProp[]) {
  const record = options as Options;
  const held = useRef<Map<string, boolean>>(new Map());
  const readOnly = record.readOnly === true || record.disabled === true;
  // A component that looks at its consumer's props itself, under the names the consumer uses.
  const checked = record.diagnostics !== false;
  useEffect(() => {
    if (!checked) return;
    // Looked at after the render has committed: a check costs nothing the user can see.
    for (const [prop, handlers] of props) {
      const names = typeof handlers === "string" ? [handlers] : handlers;
      const handler = names.join(" or ");
      const isHeld = record[prop] !== undefined;
      const before = held.current.get(prop);
      held.current.set(prop, isHeld);
      if (before !== undefined && before !== isHeld) {
        warnOnce(
          "WUI106",
          describeDiagnostic(
            `${component} switched from ${before ? "owner-held" : "self-held"} to ${isHeld ? "owner-held" : "self-held"} \`${prop}\` while mounted`,
            before
              ? `keep \`${prop}\` defined on every render (use "" or [] or false instead of undefined), or use \`default${prop[0]?.toUpperCase()}${prop.slice(1)}\` and never pass \`${prop}\``
              : `choose once: pass \`${prop}\` from the first render, or only \`default${prop[0]?.toUpperCase()}${prop.slice(1)}\` and never \`${prop}\``,
          ),
        );
      }
      if (isHeld && !readOnly && !names.some((name) => typeof record[name] === "function")) {
        warnOnce(
          "WUI105",
          describeDiagnostic(
            `${component} is given \`${prop}\` but no \`${handler}\`, so it can never change: every interaction is ignored`,
            `add ${names[0]}={(next) => …} that stores the new value, or use \`default${prop[0]?.toUpperCase()}${prop.slice(1)}\` to let the component hold it, or add readOnly / disabled if it is meant to stay fixed`,
          ),
        );
      }
    }
  });
}

/**
 * Checks the owner-held props of a component (WUI105, WUI106): a `value` without `onValueChange`,
 * and a prop that is defined in one render and not in another.
 */
export const useOwnerHeldDiagnostics: (
  component: string,
  options: object,
  props: readonly OwnerHeldProp[],
) => void = process.env.NODE_ENV === "production" ? nothing : useOwnerHeldDev;

/** The values each group's mounted items hold, and how many items hold each. */
const mounted = new WeakMap<object, Map<string, number>>();

function useUniqueValueDev(group: object, component: string, item: string, value: string): void {
  useEffect(() => {
    const values = mounted.get(group) ?? new Map<string, number>();
    mounted.set(group, values);
    const count = (values.get(value) ?? 0) + 1;
    values.set(value, count);
    if (count > 1) warnDuplicate(component, item, value);
    return () => {
      const left = (values.get(value) ?? 1) - 1;
      if (left > 0) values.set(value, left);
      else values.delete(value);
    };
  }, [group, component, item, value]);
}

/**
 * Registers an item of a group (the group is its controller) while it is mounted, and reports
 * WUI107 when another item of the same group already holds the value.
 */
export const useUniqueValue: (
  group: object,
  component: string,
  item: string,
  value: string,
) => void = process.env.NODE_ENV === "production" ? nothing : useUniqueValueDev;

function useUniqueValuesDev<Source>(
  component: string,
  item: string,
  source: Source,
  collect: (source: Source) => Iterable<string>,
): void {
  const latest = useRef(collect);
  latest.current = collect;
  useEffect(
    () => warnDuplicates(component, item, latest.current(source)),
    [component, item, source],
  );
}

/** WUI107 for data-driven items: the values `collect` reads from `source` are checked when it changes. */
export const useUniqueValues: <Source>(
  component: string,
  item: string,
  source: Source,
  collect: (source: Source) => Iterable<string>,
) => void = process.env.NODE_ENV === "production" ? nothing : useUniqueValuesDev;

function useAccessibleNameRefDev<Node extends HTMLElement>(
  component: string,
  asChild: boolean | undefined,
  outer?: Ref<Node>,
): Ref<Node> | undefined {
  // With `asChild` the element is the consumer's own, and it checks itself if it is a WeiUI part.
  return useDiagnosticRefDev<Node>((element) => {
    if (!asChild) checkAccessibleName(element, component);
  }, outer);
}

/** A ref for a button-like part: WUI103 when it is attached with nothing a screen reader could say. */
export const useAccessibleNameRef: <Node extends HTMLElement>(
  component: string,
  asChild: boolean | undefined,
  outer?: Ref<Node>,
) => Ref<Node> | undefined =
  process.env.NODE_ENV === "production"
    ? (_component, _asChild, outer) => outer
    : useAccessibleNameRefDev;

function useOverlayNameRefDev<Node extends HTMLElement>(
  component: string,
  titlePart: string | undefined,
  outer?: Ref<Node>,
): Ref<Node> | undefined {
  return useDiagnosticRefDev<Node>((element) => {
    const role = element.getAttribute("role");
    if (element.tagName === "DIALOG" || role === "dialog" || role === "alertdialog")
      checkOverlayName(element, component, titlePart);
  }, outer);
}

/**
 * A ref for an overlay's content: WUI102 when a dialog (a `<dialog>`, or `role` dialog or
 * alertdialog) is attached with no accessible name. `titlePart` is the part that names it, if the
 * component has one. (Added 2026-12-17, for generated overlays.)
 */
export const useOverlayNameRef: <Node extends HTMLElement>(
  component: string,
  titlePart: string | undefined,
  outer?: Ref<Node>,
) => Ref<Node> | undefined =
  process.env.NODE_ENV === "production"
    ? (_component, _titlePart, outer) => outer
    : useOverlayNameRefDev;

function useControlLabelRefDev<Node extends HTMLElement>(
  component: string,
  outer?: Ref<Node>,
): Ref<Node> | undefined {
  return useDiagnosticRefDev<Node>((element) => checkControlLabel(element, component), outer);
}

/** A ref for a form control: WUI104 when it is attached with no label. */
export const useControlLabelRef: <Node extends HTMLElement>(
  component: string,
  outer?: Ref<Node>,
) => Ref<Node> | undefined =
  process.env.NODE_ENV === "production" ? (_component, outer) => outer : useControlLabelRefDev;

function useTooltipTriggerRefDev<Node extends HTMLElement>(
  outer?: Ref<Node>,
): Ref<Node> | undefined {
  return useDiagnosticRefDev<Node>(checkTooltipTrigger, outer);
}

/** A ref for a tooltip's trigger: WUI108 when the keyboard cannot reach it. */
export const useTooltipTriggerRef: <Node extends HTMLElement>(
  outer?: Ref<Node>,
) => Ref<Node> | undefined =
  process.env.NODE_ENV === "production" ? (outer) => outer : useTooltipTriggerRefDev;

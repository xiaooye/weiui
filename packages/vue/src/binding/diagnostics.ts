/*
 * The Vue side of WeiUI's diagnostics (the checks are Core's, `diagnostics-checks.ts`). Each
 * export asks `process.env.NODE_ENV`, written as that exact expression so that a bundler replaces
 * it, once, as the module is read: a production build keeps the branch that does nothing, and the
 * checks, their messages and Core's reporting fall out of the bundle.
 */
import {
  describeDiagnostic,
  diagnosePart,
  invariant,
  outsideRootMessage,
  type PartChecks,
  registerUniqueValue,
  warnOnce,
} from "@weiui/core";
import {
  getCurrentInstance,
  onMounted,
  onScopeDispose,
  onUpdated,
  type VNode,
  watchEffect,
} from "vue";

declare const process: { env: { NODE_ENV?: string } };

/** An element's props that check it once, as it is mounted (`onVnodeMounted`). */
type Mounted = { onVnodeMounted: (vnode: VNode) => void } | undefined;

const nothing = (): undefined => undefined;

function checkedDev(checks: PartChecks, skip?: boolean): Mounted {
  if (skip) return undefined;
  return {
    onVnodeMounted(vnode) {
      const element = vnode.el as Element | null;
      if (element !== null && element.nodeType === 1) diagnosePart(element, checks);
    },
  };
}

/**
 * Props for a part's element, to spread among its own: the element is checked once, when it is
 * mounted (WUI102, WUI103, WUI104, WUI108). `skip`: the part's `asChild`, whose element is the
 * consumer's own.
 */
export const diagnosed: (checks: PartChecks, skip?: boolean) => Mounted =
  process.env.NODE_ENV === "production" ? nothing : checkedDev;

function uniqueValueDev(group: object, component: string, item: string, value: () => string): void {
  let leave: (() => void) | undefined;
  watchEffect(() => {
    leave?.();
    leave = registerUniqueValue(group, component, item, value());
  });
  onScopeDispose(() => leave?.());
}

/**
 * Registers an item of a group (the group is its controller) while its component lives, and
 * reports WUI107 when another item of the group holds the same value. Called in `setup`.
 */
export const uniqueValue: (
  group: object,
  component: string,
  item: string,
  value: () => string,
) => void = process.env.NODE_ENV === "production" ? nothing : uniqueValueDev;

function ownerHeldDev(
  component: string,
  props: Readonly<Record<string, unknown>>,
  models: readonly string[],
): void {
  const instance = getCurrentInstance();
  const held = new Map<string, boolean>();
  const check = () => {
    const given = instance?.vnode.props ?? {};
    const fixed = props.readOnly === true || props.disabled === true;
    for (const model of models) {
      const isHeld = props[model] !== undefined;
      const before = held.get(model);
      held.set(model, isHeld);
      const written = model === "modelValue" ? "v-model" : `v-model:${model}`;
      if (before !== undefined && before !== isHeld)
        warnOnce(
          "WUI106",
          describeDiagnostic(
            `${component} switched from ${before ? "owner-held" : "self-held"} to ${isHeld ? "owner-held" : "self-held"} \`${model}\` while mounted`,
            `choose once: bind it with ${written} from the first render and keep it defined (use "" or [] or false instead of undefined), or never pass \`${model}\` and let the component hold it`,
          ),
        );
      // A native control's own events keep an owner's value too (`@change`, `@input`).
      const listens = [`onUpdate:${model}`, "onChange", "onInput", "onValueCommit"].some(
        (name) => given[name] !== undefined,
      );
      if (isHeld && !fixed && !listens)
        warnOnce(
          "WUI105",
          describeDiagnostic(
            `${component} is given \`${model}\` but no \`update:${model}\` listener, so it can never change: every interaction is ignored`,
            `write ${written}="…" (or add @update:${model}="next => …" that stores the new value), or leave \`${model}\` out to let the component hold it, or add readOnly / disabled if it is meant to stay fixed`,
          ),
        );
    }
  };
  onMounted(check);
  onUpdated(check);
}

/**
 * Checks a component's models (WUI105, WUI106), once it is mounted and after each update: one
 * given with no `update:` listener, and one defined in one render and not in another. Called in
 * `setup`; `models` are the props (`modelValue`, `open`).
 */
export const ownerHeld: (
  component: string,
  props: Readonly<Record<string, unknown>>,
  models: readonly string[],
) => void = process.env.NODE_ENV === "production" ? nothing : ownerHeldDev;

/**
 * Throws WUI101: `part` was rendered outside `root`. In production the error is the code alone
 * (what Core's `invariant` throws there), written here so that the build keeps none of Core's
 * reporting for it.
 */
export function outsideRoot(root: string, part: string): never {
  if (process.env.NODE_ENV !== "production")
    invariant(false, "WUI101", outsideRootMessage(root, part, "@weiui/vue"));
  throw new Error("[WeiUI WUI101]");
}

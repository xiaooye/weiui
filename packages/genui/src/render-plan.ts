import { createCatalog } from "./catalog/catalog";

// Scope of the native adapter pilot, not a new catalog or an extension to its permissions.
export const nativeParts = ["Stack", "Heading", "Text", "Button", "Switch"] as const;
export type NativePart = (typeof nativeParts)[number];
const parts = createCatalog({ components: [...nativeParts] }).components;

/** The host owns event dispatch and the current value. No React or host attributes here. */
export function planPart<T>(
  component: NativePart,
  props: Readonly<Record<string, T>>,
  value?: unknown,
) {
  const entry = parts.get(component);
  if (!entry) throw new Error(`Missing GenUI component: ${component}`);
  const press = entry.events.includes("press");
  const result = { component, children: entry.children, press };
  if (entry.state === "checked") {
    const { checked, ...rest } = props;
    return { ...result, props: rest, checked: (value === undefined ? checked : value) === true };
  }
  return {
    ...result,
    checked: undefined,
    props: press ? { ...props, type: props.type ?? "button" } : props,
  };
}

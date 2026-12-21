import { anatomies, dayOf, elementless, slotNames } from "@weiui/composer-engine/catalog";

export const target = document.getElementById("preview");
const own = (object, key) => Object.hasOwn(object, key);
const text = (value) => typeof value === "string" && value.length <= 10000;
const record = (value) =>
  value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const PROP = /^[a-zA-Z][a-zA-Z0-9-]*$/;
const PROPERTY = /^[a-z][a-z-]*$/;
const DECLARED = /^[\w %().*,+-]{1,200}$/;
/** A node's layout style: CSS declarations by property, as the engine's `layoutStyle` writes them. */
const styleOf = (style) =>
  record(style) &&
  Object.keys(style).length <= 40 &&
  Object.entries(style).every(
    ([property, value]) =>
      PROPERTY.test(property) && typeof value === "string" && DECLARED.test(value),
  );
const ID = /^[A-Za-z][\w-]{0,63}$/;

/**
 * The message is a plan the parent page built from a validated document; it is checked again
 * here, as data from another window: bounded in size and depth, every component one the bindings
 * hold, every family and part one of the anatomy, prop names no event handler, values JSON.
 */
function validPlan(plan, bindings) {
  let budget = 20000;
  function value(item, depth) {
    if (--budget < 0 || depth > 8) return false;
    if (item === null || typeof item === "boolean" || text(item)) return true;
    if (typeof item === "number") return Number.isFinite(item);
    if (Array.isArray(item))
      return item.length <= 1000 && item.every((each) => value(each, depth + 1));
    if (!record(item)) return false;
    if (own(item, "$date")) return dayOf(item) !== undefined;
    return Object.entries(item).every(([key, each]) => PROP.test(key) && value(each, depth + 1));
  }
  function node(child, depth) {
    if (--budget < 0 || depth > 32) return false;
    if (typeof child === "string") return text(child);
    if (!record(child)) return false;
    const { id, family, part, export: name, props, slots, children, style, wrapper } = child;
    if (id !== undefined && !(typeof id === "string" && ID.test(id))) return false;
    if (style !== undefined && !styleOf(style)) return false;
    if (wrapper !== undefined && wrapper !== true) return false;
    // A family no anatomy holds (a React-only chart) has no parts; the bindings say who has it.
    if (typeof family !== "string") return false;
    if (!own(anatomies, family)) {
      if (!elementless.includes(family) || part !== undefined) return false;
    } else if (
      part !== undefined &&
      !(typeof part === "string" && own(anatomies[family].parts, part))
    )
      return false;
    if (typeof name !== "string" || !own(bindings, name)) return false;
    if (!record(props)) return false;
    for (const [key, each] of Object.entries(props)) {
      if (!PROP.test(key) || /^on/i.test(key) || !value(each, 0)) return false;
    }
    if (slots !== undefined) {
      if (!record(slots)) return false;
      for (const [slot, list] of Object.entries(slots)) {
        if (!slotNames.includes(slot) || !Array.isArray(list)) return false;
        if (!list.every((each) => node(each, depth + 1))) return false;
      }
    }
    return Array.isArray(children) && children.every((each) => node(each, depth + 1));
  }
  return record(plan) && node(plan, 0);
}

/** A plan's value as the runtimes take it: a date a `Date`, the rest as it is. */
export function native(item) {
  const day = dayOf(item);
  if (day) return new Date(day[0], day[1] - 1, day[2]);
  if (Array.isArray(item)) return item.map(native);
  if (record(item))
    return Object.fromEntries(Object.entries(item).map(([key, each]) => [key, native(each)]));
  return item;
}

/** Renders each valid plan the parent page posts; `bindings` are the components by export name. */
export function listen(bindings, render) {
  window.addEventListener("message", ({ source, origin, data }) => {
    if (source !== window.parent || source === window || origin !== location.origin) return;
    if (record(data) && data.type === "weiui:composer-plan" && validPlan(data.plan, bindings)) {
      document.documentElement.lang = data.lang === "zh" ? "zh" : "en";
      render(data.plan);
    }
  });
}

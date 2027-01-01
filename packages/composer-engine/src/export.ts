import { publicModule } from "@weiui/core/distribution";
import { anatomies } from "./anatomy.generated.js";
import { cssText, dayOf, hasFamily, markupOf, moduleOf, slotNames } from "./bindings.js";
import { DocumentError, type Issue } from "./document.js";
import { pageOf } from "./markup.generated.js";
import type { Json, PlanChild, PlanNode, Runtime } from "./plan.js";

/*
 * A plan as code. Nothing from a document is ever written outside an attribute value, a string
 * literal or escaped text: names come from the catalog and are checked here again.
 */

function modulePath(unit: string): string {
  const path = publicModule(`@weiui/${unit}`);
  if (!path) throw new Error(`No public module for ${unit}`);
  return JSON.stringify(path);
}

// Keep user content inside a string literal, including through SFC template parsing.
function literal(value: string): string {
  return JSON.stringify(value).replace(
    /[<>&{}'\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

/** A value as a JavaScript expression: strings as literals, a date as the `Date` it is. */
function expression(value: Json): string {
  const day = dayOf(value);
  if (day) return `new Date(${day[0]}, ${day[1] - 1}, ${day[2]})`;
  if (typeof value === "string") return literal(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Invalid number");
    return String(value);
  }
  if (typeof value === "boolean" || value === null) return String(value);
  if (Array.isArray(value)) return `[${value.map(expression).join(", ")}]`;
  const entries = Object.entries(value as Readonly<Record<string, Json>>).map(
    ([key, each]) => `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : literal(key)}: ${expression(each)}`,
  );
  return entries.length ? `{ ${entries.join(", ")} }` : "{}";
}

/** A prop becomes an attribute name: a plain name, and never an event handler (`on*`). */
function propName(name: string): void {
  if (!/^[a-z][a-zA-Z0-9-]*$/.test(name) || /^on/i.test(name)) {
    throw new Error(`Invalid prop name: ${name}`);
  }
}

function attribute(target: Runtime, name: string, value: Json): string {
  propName(name);
  if (typeof value === "string" && /^[\w -]+$/.test(value)) return ` ${name}="${value}"`;
  if (value === true) return ` ${name}`;
  if (target === "vue") return ` :${name}='${expression(value).replaceAll("'", "&#39;")}'`;
  return ` ${name}={${expression(value)}}`;
}

/** A slot's name comes from the catalog; checked against it, not against `on*` (`onLabel`). */
function slotName(name: string): string {
  if (!slotNames.includes(name) || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(name))
    throw new Error(`Invalid slot: ${name}`);
  return name;
}

const TAG = /^[A-Z][A-Za-z0-9]*$/;

function jsx(plan: PlanNode, target: Exclude<Runtime, "elements">): string {
  // The names each entry exports, the runtime's root first (an AI component is `…/ai`'s).
  const used = new Map<string, Set<string>>([[target, new Set()]]);
  const text = (value: string) =>
    target === "vue" ? `{{ ${literal(value)} }}` : `{${literal(value)}}`;
  const inline = (list: readonly PlanChild[]) => list.every((child) => typeof child === "string");
  const child = (each: PlanChild, indent: string, flat: boolean, spread = ""): string =>
    typeof each === "string"
      ? `${flat ? "" : indent}${text(each)}`
      : element(each, indent, flat, spread);
  const block = (list: readonly PlanChild[], indent: string, flat: boolean) =>
    flat || inline(list)
      ? list.map((each) => child(each, indent, true)).join("")
      : `\n${list.map((each) => child(each, `${indent}  `, false)).join("\n")}\n${indent}`;

  /** A plan's style as Vue and Svelte write it on an element. React's code has none: see `boxed`. */
  const styled = (style: Readonly<Record<string, string>>) => ` style="${cssText(style)}"`;

  /**
   * React: the node with its box as props, its own and those of the item around it, on the node's
   * element (`asChild`) where its component passes it on, else on one of the item's own.
   */
  function boxed(node: PlanNode, indent: string, flat: boolean): string {
    const { item, own: given = {} } = node.box ?? {};
    const inner = { ...node, props: { ...given, ...node.props } };
    if (item === undefined) return own(inner, indent, flat, "", "");
    used.get(target)?.add(item.component);
    const attrs = `${node.wrapper ? "" : " asChild"}${Object.entries(item.props)
      .map(([key, value]) => attribute(target, key, value))
      .join("")}`;
    const [open, close] = [`<${item.component}${attrs}>`, `</${item.component}>`];
    return flat
      ? `${open}${own(inner, "", true, "", "")}${close}`
      : `${indent}${open}\n${own(inner, `${indent}  `, false, "", "")}\n${indent}${close}`;
  }

  /**
   * A node, with its style on it; or, for a node whose component has no box that takes it
   * (`wrapper`), inside a `<div>` with the style, as GenUI's canvas draws it.
   */
  function element(node: PlanNode, indent: string, flat: boolean, spread = ""): string {
    if (target === "react") return boxed(node, indent, flat);
    if (node.style === undefined) return own(node, indent, flat, spread, "");
    if (!node.wrapper) return own(node, indent, flat, spread, styled(node.style));
    const open = `<div${styled(node.style)}>`;
    return flat
      ? `${open}${own(node, "", true, spread, "")}</div>`
      : `${indent}${open}\n${own(node, `${indent}  `, false, spread, "")}\n${indent}</div>`;
  }

  /** `spread`: what a Svelte part's `child` snippet hands its one child, spread on it. */
  function own(
    node: PlanNode,
    indent: string,
    flat: boolean,
    spread: string,
    style: string,
  ): string {
    const name = node.export;
    if (!TAG.test(name)) throw new Error(`Invalid component: ${name}`);
    const unit = moduleOf(target, node.family);
    used.set(unit, (used.get(unit) ?? new Set()).add(name));
    let attrs = `${spread}${Object.entries({ ...node.props, ...node.host })
      .map(([key, value]) => attribute(target, key, value))
      .join("")}${style}`;
    const inner: string[] = [];
    // The one child takes the part's element: React and Vue by `asChild` where the part offers
    // it (a part with no element of its own always passes it on), Svelte by a `child` snippet.
    const only = node.children[0];
    if (node.merge && typeof only === "object" && node.children.length === 1) {
      if (target !== "svelte") {
        if (node.merge === "asChild") attrs += " asChild";
      } else {
        const body = child(only, `${indent}    `, flat, " {...props}");
        const [open, close] = ["{#snippet child({ props })}", "{/snippet}"];
        return flat
          ? `<${name}${attrs}>${open}${body}${close}</${name}>`
          : `${indent}<${name}${attrs}>\n${indent}  ${open}\n${body}\n${indent}  ${close}\n${indent}</${name}>`;
      }
    }
    for (const [slot, list] of Object.entries(node.slots ?? {})) {
      const named = slotName(slot);
      if (target === "react") {
        const only = list.length === 1 ? list[0] : undefined;
        const value =
          typeof only === "string"
            ? literal(only)
            : only !== undefined
              ? element(only, "", true)
              : `<>${list.map((each) => child(each, "", true)).join("")}</>`;
        attrs += ` ${named}={${value}}`;
      } else {
        const [open, close] =
          target === "vue"
            ? [`<template #${named}>`, "</template>"]
            : [`{#snippet ${named}()}`, "{/snippet}"];
        inner.push(
          `${flat ? "" : `${indent}  `}${open}${block(list, `${indent}  `, flat)}${close}`,
        );
      }
    }
    const { children } = node;
    if (!inner.length && !children.length) return `${flat ? "" : indent}<${name}${attrs} />`;
    let body: string;
    if (flat) body = [...inner, ...children.map((each) => child(each, "", true))].join("");
    else if (!inner.length && inline(children)) body = block(children, indent, true);
    else
      body = `\n${[...inner, ...children.map((each) => child(each, `${indent}  `, false))].join("\n")}\n${indent}`;
    return `${flat ? "" : indent}<${name}${attrs}>${body}</${name}>`;
  }

  const markup = element(plan, target === "react" ? "    " : target === "vue" ? "  " : "", false);
  const imports = [
    ...[...used]
      .filter(([, names]) => names.size)
      .map(([unit, names]) => `import { ${[...names].join(", ")} } from ${modulePath(unit)};`),
    `import ${modulePath("css")};`,
  ].join("\n");
  if (target === "react")
    return `${imports}\n\nexport default function App() {\n  return (\n${markup}\n  );\n}\n`;
  if (target === "vue")
    return `<script setup lang="ts">\n${imports}\n</script>\n\n<template>\n${markup}\n</template>\n`;
  return `<script lang="ts">\n${imports}\n</script>\n\n${markup}\n`;
}

function elements(plan: PlanNode): string {
  const families = new Set<string>();
  const collect = (each: PlanChild) => {
    if (typeof each === "string") return;
    families.add(each.family);
    for (const name of Object.keys(each.props)) propName(name);
    for (const list of Object.values(each.slots ?? {})) list.forEach(collect);
    each.children.forEach(collect);
  };
  collect(plan);
  const defined = [...families].map((name) => {
    const anatomy = anatomies[name];
    if (!anatomy || !TAG.test(anatomy.name) || !/^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(anatomy.file))
      throw new Error(`No element family ${name}`);
    return anatomy;
  });
  const imports = defined.map(
    ({ name, file }) => `import { define${name} } from ${modulePath(`elements/${file}`)};`,
  );
  const calls = defined.map(({ name }) => `define${name}();`);
  let page = pageOf(markupOf(plan));
  // The properties' script holds the document's strings: no `</script>` may end it early.
  const script = '\n<script type="module">\n';
  const at = page.lastIndexOf(script);
  if (at !== -1)
    page = `${page.slice(0, at + script.length)}${page.slice(at + script.length).replace(/<(?!\/script>$)/g, "\\u003c")}`;
  return `<script type="module">\n${[...imports, `import ${modulePath("css")};`, ...calls].join("\n")}\n</script>\n${page}\n`;
}

const RUNTIME: Readonly<Record<Runtime, string>> = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  elements: "Elements",
};
const RUNTIMES = Object.keys(RUNTIME) as Runtime[];

/**
 * Why a plan has no code for `target`: each design node whose component that runtime does not
 * have (a React-only integration, for Vue, Svelte or Elements). Empty when it has code.
 */
export function exportIssues(plan: PlanNode, target: Runtime): Issue[] {
  const issues: Issue[] = [];
  const visit = (each: PlanChild) => {
    if (typeof each === "string") return;
    if (each.id !== undefined && !hasFamily(target, each.family)) {
      const allowed = RUNTIMES.filter((runtime) => hasFamily(runtime, each.family));
      const only = allowed.length === 1 ? `${RUNTIME[allowed[0] as Runtime]} only` : undefined;
      issues.push({
        code: "not-in-runtime",
        path: "target",
        nodeId: each.id,
        message: `"${each.id}" is ${/^[AEIOU]/.test(each.family) ? "an" : "a"} ${each.family}, which is ${only ?? `not in ${RUNTIME[target]}`}: ${RUNTIME[target]} has no code for it.`,
        hint: `Export to ${allowed.map((runtime) => RUNTIME[runtime]).join(" or ")}, or remove "${each.id}".`,
        severity: "error",
        allowed,
      });
    }
    // React's code has no style: a box no prop says is said here, not written as one.
    if (target === "react")
      for (const { path, message, hint } of each.box?.problems ?? [])
        issues.push({
          code: "invalid-layout",
          path: `nodes.${each.id}.layout.${path}`,
          ...(each.id === undefined ? {} : { nodeId: each.id }),
          message,
          hint,
          severity: "error",
        });
    for (const list of Object.values(each.slots ?? {})) list.forEach(visit);
    each.children.forEach(visit);
  };
  visit(plan);
  return issues;
}

/** The plan as code for `target`; a `DocumentError` with `exportIssues` when it has none. */
export function exportCode(plan: PlanNode, target: Runtime): string {
  const issues = exportIssues(plan, target);
  if (issues.length) throw new DocumentError(issues);
  return target === "elements" ? elements(plan) : jsx(plan, target);
}

import { publicModule } from "@weiui/core/distribution";
import { elementParts } from "./catalog.js";
import type { RenderNode, Runtime } from "./plan.js";

type Value = RenderNode["props"][string];

function modulePath(unit: string): string {
  const path = publicModule(`@weiui/${unit}`);
  if (!path) throw new Error(`No public module for ${unit}`);
  return JSON.stringify(path);
}

function html(value: Value): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("\r", "&#13;");
}

// Keep user content inside a string literal, including through SFC template parsing.
function literal(value: Value): string {
  return JSON.stringify(value).replace(
    /[<>&{}\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

function attribute(target: Runtime, name: string, value: Value): string {
  if (!/^[a-z][a-zA-Z0-9-]*$/.test(name) || /^on/i.test(name)) {
    throw new Error(`Invalid prop name: ${name}`);
  }
  if (target === "elements") {
    const key = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    if (typeof value === "boolean") return value ? ` ${key}` : "";
    return ` ${key}="${html(value)}"`;
  }
  if (typeof value === "string" && /^[\w -]+$/.test(value)) return ` ${name}="${value}"`;
  if (target === "vue") return ` :${name}='${literal(value).replaceAll("'", "&#39;")}'`;
  return ` ${name}={${literal(value)}}`;
}

function attributes(target: Runtime, props: RenderNode["props"]) {
  return Object.entries(props)
    .map(([name, value]) => attribute(target, name, value))
    .join("");
}

export function exportCode(plan: RenderNode, target: Runtime): string {
  const used = new Set<RenderNode["component"]>();
  const elements = target === "elements";
  function render(node: RenderNode, indent: string): string {
    const { component, text, children } = node;
    used.add(component);
    const element = elements ? elementParts(node) : undefined;
    const tag = element?.tag ?? component;
    if (!elements && node.checked !== undefined) {
      const attrs = attributes(target, { ...node.props, defaultChecked: node.checked });
      return `${indent}<${tag}${attrs} />`;
    }
    const attrs = attributes(target, element?.attrs ?? node.props);
    let content = "";
    if (element) {
      for (const part of element.parts) {
        content += `<${part.tag}${attributes(target, part.attrs)}>`;
        if (part.tag !== "input") content += `${html(part.text ?? "")}</${part.tag}>`;
      }
    } else if (text !== undefined) {
      content = target === "vue" ? `{{ ${literal(text)} }}` : `{${literal(text)}}`;
    }
    if (children.length) {
      content += `\n${children.map((child) => render(child, `${indent}  `)).join("\n")}\n${indent}`;
    }
    return `${indent}<${tag}${attrs}>${content}</${tag}>`;
  }

  const markup = render(plan, target === "react" ? "    " : target === "vue" ? "  " : "");
  const names = [...used];
  const css = `import ${modulePath("css")};`;
  if (elements) {
    const imports = names.map(
      (name) => `import { define${name} } from ${modulePath(`elements/${name.toLowerCase()}`)};`,
    );
    const calls = names.map((name) => `define${name}();`);
    return `<script type="module">\n${[...imports, css, ...calls].join("\n")}\n</script>\n${markup}\n`;
  }
  const imports = `import { ${names.join(", ")} } from ${modulePath(target)};\n${css}`;
  if (target === "react") {
    return `${imports}\n\nexport default function App() {\n  return (\n${markup}\n  );\n}\n`;
  }
  if (target === "vue") {
    return `<script setup lang="ts">\n${imports}\n</script>\n\n<template>\n${markup}\n</template>\n`;
  }
  return `<script lang="ts">\n${imports}\n</script>\n\n${markup}\n`;
}

<script lang="ts">
import { onDestroy } from "svelte";
import { AiProvider, CodeBlock } from "../../../../ai.ts";

const code = `const greeting = "hello";\nconsole.log(${JSON.stringify("x".repeat(600))});`;

// A test DOM lays nothing out: a code element is given the widths a browser would (900 px of
// content in a 400 px box) while the fixture is on the page, before the block measures it. A
// server has no elements to give them to.
if (typeof HTMLPreElement === "function") {
  const prototype = HTMLPreElement.prototype;
  Object.defineProperty(prototype, "scrollWidth", { configurable: true, get: () => 900 });
  Object.defineProperty(prototype, "clientWidth", { configurable: true, get: () => 400 });
  onDestroy(() => {
    Reflect.deleteProperty(prototype, "scrollWidth");
    Reflect.deleteProperty(prototype, "clientWidth");
  });
}
</script>

<AiProvider>
  <CodeBlock language="typescript" {code} copyText={() => {}} />
</AiProvider>

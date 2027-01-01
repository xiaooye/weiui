<!--
@component
The glyphs blueprints name (`IconName` in Core's blueprint format), as Svelte renders them: the
characters the components have always shown, outline icons where a character would not do, and
the 20px line icons of the prompt's icon-only buttons (AI).
-->
<script lang="ts">
/** `IconName` in Core's blueprint format (packages/core/src/blueprint/format.ts). */
type IconName =
  | "close"
  | "check"
  | "chevron-down"
  | "chevron-left"
  | "chevron-up"
  | "eye"
  | "eye-off"
  | "search"
  | "send"
  | "stop"
  | "attach"
  | "remove"
  | "retry";

let { name }: { name: IconName } = $props();

const outlines: Partial<Record<IconName, readonly string[]>> = {
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"],
  "eye-off": [
    "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24",
    "M1 1l22 22",
  ],
  search: ["M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z", "M21 21l-4.35-4.35"],
};
/** The 20px icons (`stop` is a filled square, drawn apart). */
const promptPaths: Partial<Record<IconName, readonly string[]>> = {
  "chevron-left": ["m15 18-6-6 6-6"],
  "chevron-up": ["m18 15-6-6-6 6"],
  send: ["M12 19V5", "m5 12 7-7 7 7"],
  stop: [],
  attach: [
    "m21 11-8.6 8.6a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10 17.4a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8",
  ],
  remove: ["M18 6 6 18", "m6 6 12 12"],
  retry: [
    "M3 12a9 9 0 0 1 15.5-6.2L21 8",
    "M21 3v5h-5",
    "M21 12a9 9 0 0 1-15.5 6.2L3 16",
    "M3 21v-5h5",
  ],
};
const characters: Partial<Record<IconName, string>> = {
  close: "×",
  check: "✓",
  "chevron-down": "▾",
};
</script>

{#if promptPaths[name]}
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    aria-hidden="true"
    focusable="false"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    {#if name === "stop"}<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />{/if}{#each promptPaths[name] ?? [] as d (d)}<path {d} />{/each}
  </svg>
{:else if outlines[name]}
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    {#each outlines[name] ?? [] as d (d)}<path {d} />{/each}
  </svg>
{:else}{characters[name]}{/if}

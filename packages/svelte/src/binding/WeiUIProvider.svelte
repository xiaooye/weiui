<!--
@component
Locale, writing direction, strings and the announcer, for every component inside it: what a
blueprint reads as `provided(...)`. A provider inside another takes the outer one's, with its own
over them; the outermost makes the announcer the components speak through, and renders its live
regions.
-->
<script lang="ts">
import type { ComponentDefaults, TextDirection, WeiStringsOverride } from "@weiui/core";
import type { AnnounceMode, Announcer } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import LiveRegions from "./LiveRegions.svelte";
import { provide } from "./provider.svelte.ts";

interface Props {
  /**
   * The BCP 47 locale. A locale pack (`@weiui/core/locales/zh-CN`) can be spread in whole:
   * `{...zhCN}`. Default: the outer provider's, else "en-US".
   */
  locale?: string;
  /** The writing direction. Default: the locale's, when a locale is given; else the outer provider's. */
  dir?: TextDirection;
  /** Strings over the outer provider's (or the English defaults): any group, any entry. */
  strings?: WeiStringsOverride;
  /** Variant defaults over the outer provider's, by component and field. */
  defaults?: ComponentDefaults | undefined;
  /** How much of an AI response is spoken. Default: the outer provider's, else "status". */
  announce?: AnnounceMode;
  /**
   * An announcer of the owner's. Without one, the outermost provider creates its own and inner
   * providers speak through it; a provider renders the regions of the announcer it was given or
   * created, never of one it inherited.
   */
  announcer?: Announcer;
  children?: Snippet;
}

let { locale, dir, strings, defaults, announce, announcer, children }: Props = $props();

const speaker = provide(
  () => ({ locale, dir, defaults, announce, announcer }),
  () => strings,
  () => undefined,
);
</script>

{@render children?.()}{#if speaker}
  <LiveRegions announcer={speaker} />
{/if}

/*
 * Setting a provider up: the locale, the writing direction and the strings the components inside
 * render (what each provider was given, over its parent's), how much of an AI response is spoken,
 * and the announcer the components speak through. Generated components do not import this module:
 * they read the provider through `./config.svelte.ts`, the blueprint format's `provided(...)`.
 * `WeiUIProvider` and `AiProvider` are this runtime's own (the escape hatch: `escape-hatch.ts`);
 * `useWeiUI()` is for an application's own components.
 */
import {
  type ComponentDefaults,
  directionOf,
  enStrings,
  formatFor,
  mergeComponentDefaults,
  mergeStrings,
  type ShortcutPlatform,
  type TextDirection,
  type WeiFormat,
  type WeiStrings,
  type WeiStringsOverride,
} from "@weiui/core";
import { type AiStrings, type AnnounceMode, type Announcer, createAnnouncer } from "@weiui/core/ai";
import { setContext } from "svelte";
import {
  configKey,
  type ProvidedConfig,
  useConfig,
  usePlatform,
  useReducedMotion,
} from "./config.svelte.ts";

/** What `useWeiUI().config()` gives: the nearest `WeiUIProvider`'s configuration. */
export interface WeiUIConfig {
  readonly locale: string;
  readonly dir: TextDirection;
  /** The table: the provider's overrides over its parent's, over the English defaults. */
  readonly strings: WeiStrings;
  /** The variant defaults of the nearest providers, merged by field. */
  readonly defaults?: ComponentDefaults | undefined;
  readonly announce: AnnounceMode;
  /** Where the components speak; `undefined` with no provider around them. */
  readonly announcer: Announcer | undefined;
  /** Whether a provider is around. */
  readonly provided: boolean;
}

/** What `useWeiUI()` gives of the provider: each a function, read as the component renders. */
export interface Provided {
  config(): WeiUIConfig;
  locale(): string;
  dir(): TextDirection;
  /** One group of the strings table. */
  strings<Group extends keyof WeiStrings>(group: Group): WeiStrings[Group];
  announce(): AnnounceMode;
  announcer(): Announcer | undefined;
  /** Whether the reader asked for reduced motion; `false` on the server and until hydrated. */
  reducedMotion(): boolean;
  /** The locale's rules. */
  format(): WeiFormat;
  /** The platform a shortcut is written for; `"unknown"` on the server and until hydrated. */
  platform(): ShortcutPlatform;
}

/**
 * The nearest provider, for an application's own components: the defaults outside one. It holds
 * the whole strings table, every group's English defaults under the providers' entries; WeiUI's
 * own components read only their group (`./config.svelte.ts`).
 */
export function useWeiUI(): Provided {
  const given = useConfig();
  const config = $derived.by<WeiUIConfig>(() => {
    const read = given();
    return { ...read, strings: mergeStrings(enStrings, read.strings) };
  });
  return {
    config: () => config,
    locale: () => given().locale,
    dir: () => given().dir,
    strings: (group) => config.strings[group],
    announce: () => given().announce,
    announcer: () => given().announcer,
    reducedMotion: useReducedMotion(),
    format: () => formatFor(given().locale),
    platform: usePlatform(),
  };
}

/** What a provider is given. */
export interface ProviderProps {
  readonly locale?: string | undefined;
  readonly dir?: TextDirection | undefined;
  readonly defaults?: ComponentDefaults | undefined;
  readonly announce?: AnnounceMode | undefined;
  readonly announcer?: Announcer | undefined;
}

/**
 * Sets up a provider in the calling component: its configuration over its parent's, for every
 * component inside it. Returns the announcer whose live regions it renders: the one it was given,
 * or the one it made as the outermost provider; `undefined` for one it inherits.
 */
export function provide(
  props: () => ProviderProps,
  strings: () => WeiStringsOverride | undefined,
  ai: () => Partial<AiStrings> | undefined,
): Announcer | undefined {
  const parent = useConfig();
  const given = props().announcer;
  const inherits = parent().provided && given === undefined;
  // One announcer per outermost provider, made as it is set up: making one touches no timer.
  const own = inherits || given !== undefined ? undefined : createAnnouncer();
  if (own) $effect(() => () => own.clear());
  const config = $derived.by<ProvidedConfig>(() => {
    const outer = parent();
    const { locale, dir, defaults, announce, announcer } = props();
    const extra = ai();
    const merged = mergeStrings(outer.strings, strings());
    return {
      locale: locale ?? outer.locale,
      dir: dir ?? (locale === undefined ? outer.dir : directionOf(locale)),
      strings: extra === undefined ? merged : mergeStrings(merged, { ai: extra }),
      defaults: mergeComponentDefaults(outer.defaults, defaults),
      announce: announce ?? outer.announce,
      announcer: announcer ?? (inherits ? outer.announcer : own),
      provided: true,
    };
  });
  setContext(configKey, () => config);
  return given ?? own;
}

/**
 * For a generated component that owns the AI provider (`provider: "ai"`): when no provider is above
 * it, it is its own, given its `announce`; it then renders the announcer's live regions, whose
 * announcer this returns. Call before `useConfig()`.
 */
export function aiProviderWhenAlone(
  announce: () => AnnounceMode | undefined,
): Announcer | undefined {
  if (useConfig()().provided) return undefined;
  return provide(
    () => ({ announce: announce() }),
    () => undefined,
    () => undefined,
  );
}

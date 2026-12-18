/*
 * What a generated component reads of its nearest provider — the blueprint format's
 * `provided(...)`: the locale, the writing direction, the strings table (Core's, with the AI
 * group), how much of an AI response is spoken, the announcer the components speak through, and
 * two facts of the page. Outside a provider it reads the defaults. `WeiUIProvider` and
 * `AiProvider` are this runtime's own (the escape hatch: `escape-hatch.ts`).
 */
import {
  coreStrings,
  DEFAULT_LOCALE,
  directionOf,
  formatFor,
  mergeStrings,
  type ShortcutPlatform,
  type TextDirection,
  type WeiFormat,
  type WeiStrings,
  type WeiStringsOverride,
} from "@weiui/core";
import {
  AI_STRINGS,
  type AiStrings,
  type AnnounceMode,
  type Announcer,
  createAnnouncer,
} from "@weiui/core/ai";
import { readEnvironment } from "@weiui/core/environment";
import { getContext, setContext } from "svelte";

/** What every component reads from its nearest `WeiUIProvider`. */
export interface WeiUIConfig {
  readonly locale: string;
  readonly dir: TextDirection;
  /** The table: the provider's overrides over its parent's, over the English defaults. */
  readonly strings: WeiStrings;
  readonly announce: AnnounceMode;
  /** Where the components speak; `undefined` with no provider around them. */
  readonly announcer: Announcer | undefined;
  /** Whether a provider is around. */
  readonly provided: boolean;
}

const outside: WeiUIConfig = {
  locale: DEFAULT_LOCALE,
  dir: "ltr",
  strings: { ai: AI_STRINGS, ...coreStrings },
  announce: "status",
  announcer: undefined,
  provided: false,
};

const key = Symbol("WeiUIProvider");

/** What a generated component reads of the provider: each a function, read as it renders. */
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

/** The nearest provider's configuration. */
function parentConfig(): () => WeiUIConfig {
  return getContext<(() => WeiUIConfig) | undefined>(key) ?? (() => outside);
}

/** The nearest provider, as a generated component reads it: the defaults outside one. */
export function useWeiUI(): Provided {
  const config = parentConfig();
  // What the page says is read once hydrated: the server's render, and the first in the browser,
  // agree on the server's answer.
  let hydrated = $state(false);
  $effect(() => {
    hydrated = true;
  });
  return {
    config,
    locale: () => config().locale,
    dir: () => config().dir,
    strings: (group) => config().strings[group],
    announce: () => config().announce,
    announcer: () => config().announcer,
    reducedMotion: () => hydrated && readEnvironment("reducedMotion"),
    format: () => formatFor(config().locale),
    platform: () => (hydrated ? readEnvironment("platform") : "unknown"),
  };
}

/** What a provider is given. */
export interface ProviderProps {
  readonly locale?: string | undefined;
  readonly dir?: TextDirection | undefined;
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
  const parent = parentConfig();
  const given = props().announcer;
  const inherits = parent().provided && given === undefined;
  // One announcer per outermost provider, made as it is set up: making one touches no timer.
  const own = inherits || given !== undefined ? undefined : createAnnouncer();
  if (own) $effect(() => () => own.clear());
  const config = $derived.by<WeiUIConfig>(() => {
    const outer = parent();
    const { locale, dir, announce, announcer } = props();
    const merged = mergeStrings(outer.strings, strings());
    const extra = ai();
    return {
      locale: locale ?? outer.locale,
      dir: dir ?? (locale === undefined ? outer.dir : directionOf(locale)),
      strings: extra === undefined ? merged : { ...merged, ai: { ...merged.ai, ...extra } },
      announce: announce ?? outer.announce,
      announcer: announcer ?? (inherits ? outer.announcer : own),
      provided: true,
    };
  });
  setContext(key, () => config);
  return given ?? own;
}

/**
 * For a generated component that owns the AI provider (`provider: "ai"`): when no provider is above
 * it, it is its own, given its `announce`; it then renders the announcer's live regions, whose
 * announcer this returns. Call before `useWeiUI()`.
 */
export function aiProviderWhenAlone(
  announce: () => AnnounceMode | undefined,
): Announcer | undefined {
  if (parentConfig()().provided) return undefined;
  return provide(
    () => ({ announce: announce() }),
    () => undefined,
    () => undefined,
  );
}

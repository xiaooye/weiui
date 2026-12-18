/*
 * The provider: the locale, the writing direction and the strings every component renders (Core's
 * table, with partial overrides over a parent's), how much of an AI response is spoken, and the
 * announcer the components speak through. Generated components read it through `useWeiUI()`, the
 * blueprint format's `provided(...)`; `WeiUIProvider` and `AiProvider` are this runtime's own (the
 * escape hatch: `escape-hatch.ts`, "WeiUIProvider").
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
import {
  computed,
  defineComponent,
  h,
  type InjectionKey,
  inject,
  onMounted,
  onScopeDispose,
  type PropType,
  provide,
  type SlotsType,
  shallowRef,
  type VNode,
} from "vue";
import { partProps } from "./part-props";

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

const key: InjectionKey<() => WeiUIConfig> = Symbol("WeiUIProvider");

/** What a generated component reads of the provider: each a function, read as it renders. */
export interface Provided {
  config(): WeiUIConfig;
  locale(): string;
  dir(): TextDirection;
  /** One group of the strings table (`"ai"`: the AI group, in full). */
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

/** The nearest provider, as a generated component reads it: the defaults outside one. */
export function useWeiUI(): Provided {
  const config = inject(key, () => outside);
  // What the page says is read once hydrated: the server's render, and the first in the browser,
  // agree on the server's answer.
  const hydrated = shallowRef(false);
  onMounted(() => {
    hydrated.value = true;
  });
  return {
    config,
    locale: () => config().locale,
    dir: () => config().dir,
    strings: (group) => config().strings[group],
    announce: () => config().announce,
    announcer: () => config().announcer,
    reducedMotion: () => hydrated.value && readEnvironment("reducedMotion"),
    format: () => formatFor(config().locale),
    platform: () => (hydrated.value ? readEnvironment("platform") : "unknown"),
  };
}

/** The AI group's overrides over the defaults: `strings.ai` may hold only some entries. */
function withAi(strings: WeiStrings, ai: Partial<AiStrings> | undefined): WeiStrings {
  return ai === undefined ? strings : { ...strings, ai: { ...strings.ai, ...ai } };
}

const providerProps = {
  /**
   * The BCP 47 locale. A locale pack (`@weiui/core/locales/zh-CN`) can be bound in whole:
   * `v-bind="zhCN"`. Default: the outer provider's, else "en-US".
   */
  locale: String,
  /** The writing direction. Default: the locale's, when a locale is given; else the outer provider's. */
  dir: String as PropType<TextDirection>,
  /** How much of an AI response is spoken. Default: the outer provider's, else "status". */
  announce: String as PropType<AnnounceMode>,
  /**
   * An announcer of the owner's. Without one, the outermost provider creates its own and inner
   * providers speak through it; a provider renders the regions of the announcer it was given or
   * created, never of one it inherited.
   */
  announcer: Object as PropType<Announcer>,
};

function setupProvider(
  props: {
    readonly locale?: string | undefined;
    readonly dir?: TextDirection | undefined;
    readonly announce?: AnnounceMode | undefined;
    readonly announcer?: Announcer | undefined;
  },
  strings: () => WeiStringsOverride | undefined,
  ai: () => Partial<AiStrings> | undefined,
) {
  const parent = inject(key, () => outside);
  const inherits = parent().provided && props.announcer === undefined;
  // One announcer per outermost provider, made as it is set up: making one touches no timer.
  const own = inherits || props.announcer !== undefined ? undefined : createAnnouncer();
  if (own) onScopeDispose(() => own.clear());
  const config = computed<WeiUIConfig>(() => {
    const outer = parent();
    const locale = props.locale ?? outer.locale;
    return {
      locale,
      dir: props.dir ?? (props.locale === undefined ? outer.dir : directionOf(props.locale)),
      strings: withAi(mergeStrings(outer.strings, strings()), ai()),
      announce: props.announce ?? outer.announce,
      announcer: props.announcer ?? (inherits ? outer.announcer : own),
      provided: true,
    };
  });
  provide(key, () => config.value);
  const speaker = props.announcer ?? own;
  if (speaker === undefined) return () => null;
  const state = shallowRef(speaker.getState());
  onScopeDispose(speaker.subscribe((next) => (state.value = next)));
  // The announcer's two live regions, on the page from the start (the server's too), so that the
  // first announcement is heard.
  return () => [
    h("div", { ...partProps(speaker.getPoliteProps()), class: "wui-sr-only" }, state.value.polite),
    h(
      "div",
      { ...partProps(speaker.getAssertiveProps()), class: "wui-sr-only" },
      state.value.assertive,
    ),
  ];
}

/** Locale, direction, strings and the announcer, for every component inside it. */
export const WeiUIProvider = defineComponent({
  name: "WuiProvider",
  props: {
    ...providerProps,
    /** Strings over the outer provider's (or the English defaults): any group, any entry. */
    strings: Object as PropType<WeiStringsOverride>,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const regions = setupProvider(
      props,
      () => props.strings,
      () => undefined,
    );
    return () => [slots.default?.(), regions()];
  },
});

/** `WeiUIProvider`, with `strings` the AI group's. */
export const AiProvider = defineComponent({
  name: "WuiAiProvider",
  props: {
    ...providerProps,
    /** The AI group's strings over the outer provider's. */
    strings: Object as PropType<Partial<AiStrings>>,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const regions = setupProvider(
      props,
      () => undefined,
      () => props.strings,
    );
    return () => [slots.default?.(), regions()];
  },
});

/**
 * `component`, inside an `AiProvider` of its own when no provider is above it, given its
 * `announce`: a generated component that owns the announcer and its live regions when it stands
 * alone (a blueprint's `provider`). Its props, listeners and slots pass through as written.
 */
export function withAiProvider<Component extends object>(component: Component): Component {
  const inner = component as unknown as ReturnType<typeof defineComponent>;
  return defineComponent({
    name: inner.name,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      const config = inject(key, () => outside);
      return () =>
        config().provided
          ? h(inner, attrs, slots)
          : h(
              AiProvider,
              { announce: attrs.announce as AnnounceMode | undefined },
              { default: () => h(inner, attrs, slots) },
            );
    },
  }) as unknown as Component;
}

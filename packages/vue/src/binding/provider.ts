/*
 * The provider components: the locale, the writing direction and the strings the components
 * inside render (what each provider was given, over its parent's), how much of an AI response is
 * spoken, and the announcer the components speak through. Generated components do not import this
 * module: they read the provider through `./config`, the blueprint format's `provided(...)`.
 * `WeiUIProvider` and `AiProvider` are this runtime's own (the escape hatch: `escape-hatch.ts`,
 * "WeiUIProvider"); `useWeiUI()` is for an application's own components.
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
import {
  computed,
  defineComponent,
  h,
  onScopeDispose,
  type PropType,
  provide,
  type SlotsType,
  shallowRef,
  type VNode,
} from "vue";
import { configKey, type ProvidedConfig, useConfig, usePlatform, useReducedMotion } from "./config";
import { partProps } from "./part-props";

/** What `useWeiUI().config()` gives: the nearest `WeiUIProvider`'s configuration. */
export interface WeiUIConfig {
  readonly locale: string;
  readonly dir: TextDirection;
  /** The table: the provider's overrides over its parent's, over the English defaults. */
  readonly strings: WeiStrings;
  /** The component defaults of this provider over the defaults of its parents. */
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

/**
 * The nearest provider, for an application's own components: the defaults outside one. It holds
 * the whole strings table, every group's English defaults under the providers' entries; WeiUI's
 * own components read only their group (`./config`).
 */
export function useWeiUI(): Provided {
  const given = useConfig();
  const config = computed<WeiUIConfig>(() => {
    const read = given();
    return { ...read, strings: mergeStrings(enStrings, read.strings) };
  });
  return {
    config: () => config.value,
    locale: () => given().locale,
    dir: () => given().dir,
    strings: (group) => config.value.strings[group],
    announce: () => given().announce,
    announcer: () => given().announcer,
    reducedMotion: useReducedMotion(),
    format: () => formatFor(given().locale),
    platform: usePlatform(),
  };
}

/** The AI group's entries over the strings given so far. */
function withAi(
  strings: WeiStringsOverride | undefined,
  ai: Partial<AiStrings> | undefined,
): WeiStringsOverride | undefined {
  return ai === undefined ? strings : mergeStrings(strings, { ai });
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
  /** Default values for configurable component variants, over the outer provider's. */
  defaults: Object as PropType<ComponentDefaults>,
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
    readonly defaults?: ComponentDefaults | undefined;
    readonly announcer?: Announcer | undefined;
  },
  strings: () => WeiStringsOverride | undefined,
  ai: () => Partial<AiStrings> | undefined,
) {
  const parent = useConfig();
  const inherits = parent().provided && props.announcer === undefined;
  // One announcer per outermost provider, made as it is set up: making one touches no timer.
  const own = inherits || props.announcer !== undefined ? undefined : createAnnouncer();
  if (own) onScopeDispose(() => own.clear());
  const config = computed<ProvidedConfig>(() => {
    const outer = parent();
    const locale = props.locale ?? outer.locale;
    return {
      locale,
      dir: props.dir ?? (props.locale === undefined ? outer.dir : directionOf(props.locale)),
      strings: withAi(mergeStrings(outer.strings, strings()), ai()),
      defaults: mergeComponentDefaults(outer.defaults, props.defaults),
      announce: props.announce ?? outer.announce,
      announcer: props.announcer ?? (inherits ? outer.announcer : own),
      provided: true,
    };
  });
  provide(configKey, () => config.value);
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
      const config = useConfig();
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

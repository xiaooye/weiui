import type { componentRegistry, WeiFramework } from "@weiui/core/registry";
import { DEFAULT_LOCALE, type Locale } from "../i18n/config";
import { format, joinList } from "../i18n/format";
import { messagesOf } from "../i18n/index";
export const RUNTIME_LABEL: Readonly<Record<WeiFramework, string>> = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  elements: "Elements",
};

export const RUNTIMES = Object.keys(RUNTIME_LABEL) as WeiFramework[];

export function runtimeText(registry: typeof componentRegistry) {
  /** The sentence a component's runtime availability makes: the registry's, in words. */
  function describeRuntimes(name: string, locale: Locale = DEFAULT_LOCALE): string | undefined {
    const entry = registry.find((item) => item.name === name);
    if (!entry) return undefined;
    const t = messagesOf(locale).runtimes;
    const have = RUNTIMES.filter((runtime) => entry.frameworks[runtime]);
    const status =
      entry.status === "stable"
        ? ""
        : locale === "zh"
          ? `（${t[entry.status]}）`
          : ` (${entry.status})`;
    if (have.length === RUNTIMES.length) return format(t.all, { status });
    if (have.length === 1 && have[0] === "react") return format(t.reactOnly, { status });
    return format(t.some, {
      list: have.map((runtime) => RUNTIME_LABEL[runtime]).join(", "),
      status,
    });
  }

  function namesFor(runtime?: WeiFramework) {
    return registry
      .filter((entry) =>
        runtime ? entry.frameworks[runtime] : RUNTIMES.every((key) => entry.frameworks[key]),
      )
      .map((entry) => entry.name);
  }
  function runtimeCount(locale: Locale, runtime?: WeiFramework, form = "count") {
    const count = namesFor(runtime).length;
    return form === "of-total"
      ? format(messagesOf(locale).runtimes.ofTotal, { count, total: registry.length })
      : String(count);
  }
  function runtimeNames(locale: Locale, runtime?: WeiFramework) {
    return joinList(messagesOf(locale), namesFor(runtime));
  }
  function reactOnlyNames(locale: Locale) {
    const names = registry
      .filter(
        (entry) =>
          entry.frameworks.react &&
          RUNTIMES.every((key) => key === "react" || !entry.frameworks[key]),
      )
      .map((entry) => entry.name);
    return joinList(messagesOf(locale), names);
  }
  return { describeRuntimes, runtimeCount, runtimeNames, reactOnlyNames };
}

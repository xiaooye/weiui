import { componentRegistry, getComponentMetadata, type WeiFramework } from "@weiui/core/registry";
import { DEFAULT_LOCALE, type Locale } from "../../i18n/config";
import { format, joinList, messagesOf } from "../../i18n/index";
import { renderLocale } from "../../i18n/server";
import { ScrollTable } from "../mdx/ScrollTable";

const RUNTIME_LABEL: Readonly<Record<WeiFramework, string>> = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  elements: "Elements",
};

const RUNTIMES = Object.keys(RUNTIME_LABEL) as WeiFramework[];

/** The sentence a component's runtime availability makes: the registry's, in words. */
export function describeRuntimes(
  name: string,
  locale: Locale = DEFAULT_LOCALE,
): string | undefined {
  const entry = getComponentMetadata(name);
  if (!entry) return undefined;
  const t = messagesOf(locale).runtimes;
  const have = RUNTIMES.filter((runtime) => entry.frameworks[runtime]);
  const status = entry.status === "stable" ? "" : ` (${entry.status})`;
  if (have.length === RUNTIMES.length) return format(t.all, { status });
  if (have.length === 1 && have[0] === "react") return format(t.reactOnly, { status });
  return format(t.some, {
    list: have.map((runtime) => RUNTIME_LABEL[runtime]).join(", "),
    status,
  });
}

/**
 * What the runtime components take beside their own props: a language. A page does not give one:
 * they speak the language of the text they are rendered in (`renderLocale`).
 */
interface Localized {
  locale?: Locale;
}

/**
 * One line under a component's heading: where it runs, from Core's registry
 * (`@weiui/core/registry`), the one source of runtime support.
 */
export function Runtimes({ name, locale = renderLocale().content }: { name: string } & Localized) {
  const text = describeRuntimes(name, locale);
  if (!text) return null;
  return (
    <p className="wui-docs-runtimes" data-component={name}>
      <strong>{messagesOf(locale).runtimes.heading}</strong> {text}
    </p>
  );
}

/** Every component with its class, status and runtimes: the table the components overview shows. */
export function RuntimeMatrix({ locale = renderLocale().content }: Localized) {
  const t = messagesOf(locale).runtimes;
  const cell = (on: boolean) => (on ? t.yes : "—");
  return (
    <ScrollTable>
      <thead>
        <tr>
          <th>{t.component}</th>
          <th>{t.class}</th>
          <th>{t.status}</th>
          {RUNTIMES.map((runtime) => (
            <th key={runtime}>{RUNTIME_LABEL[runtime]}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {componentRegistry.map((entry) => (
          <tr key={entry.name}>
            <td>{entry.name}</td>
            <td>{entry.portability}</td>
            <td>{entry.status}</td>
            {RUNTIMES.map((runtime) => (
              <td key={runtime}>{cell(entry.frameworks[runtime])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </ScrollTable>
  );
}

/**
 * How many components a runtime has, from the registry (`runtime="vue"`: `20`); without one, how
 * many Vue, Svelte and Elements all have, out of all of them (`form="of-total"`: `20 of the 86`).
 * Pages say it this way so the number cannot be left behind by a component that is added.
 */
export function RuntimeCoverage({
  runtime,
  form = "count",
  locale = renderLocale().content,
}: {
  runtime?: WeiFramework;
  form?: "of-total" | "count";
} & Localized) {
  const shipped = componentRegistry.filter((entry) =>
    runtime === undefined
      ? entry.frameworks.vue && entry.frameworks.svelte && entry.frameworks.elements
      : entry.frameworks[runtime],
  ).length;
  return (
    <>
      {form === "count"
        ? shipped
        : format(messagesOf(locale).runtimes.ofTotal, {
            count: shipped,
            total: componentRegistry.length,
          })}
    </>
  );
}

/**
 * The names of the components a runtime has (or, without one, that Vue, Svelte and Elements all
 * have), from the registry: a sentence on a page that lists them stays true as components are added.
 */
export function RuntimeList({
  runtime,
  locale = renderLocale().content,
}: { runtime?: WeiFramework } & Localized) {
  const names = componentRegistry
    .filter((entry) =>
      runtime === undefined
        ? entry.frameworks.vue && entry.frameworks.svelte && entry.frameworks.elements
        : entry.frameworks[runtime],
    )
    .map((entry) => entry.name);
  return <>{joinList(messagesOf(locale), names)}</>;
}

/**
 * The names of the components only React has, from the registry: the integrations of React
 * libraries, which stay React-only. A page that names them stays true if one ever comes out.
 */
export function ReactOnlyList({ locale = renderLocale().content }: Localized) {
  const names = componentRegistry
    .filter(
      (entry) =>
        entry.frameworks.react &&
        !(entry.frameworks.vue && entry.frameworks.svelte && entry.frameworks.elements),
    )
    .map((entry) => entry.name);
  return <>{joinList(messagesOf(locale), names)}</>;
}

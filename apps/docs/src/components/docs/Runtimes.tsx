import { componentRegistry, getComponentMetadata, type WeiFramework } from "@weiui/core/registry";

const RUNTIME_LABEL: Readonly<Record<WeiFramework, string>> = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  elements: "Elements",
};

const RUNTIMES = Object.keys(RUNTIME_LABEL) as WeiFramework[];

/** The sentence a component's runtime availability makes: the registry's, in words. */
export function describeRuntimes(name: string): string | undefined {
  const entry = getComponentMetadata(name);
  if (!entry) return undefined;
  const have = RUNTIMES.filter((runtime) => entry.frameworks[runtime]);
  const status = entry.status === "stable" ? "" : ` (${entry.status})`;
  if (have.length === RUNTIMES.length)
    return `Available in React, Vue, Svelte and Elements${status}.`;
  if (have.length === 1 && have[0] === "react")
    return `Available in React${status}; Vue, Svelte and Elements do not ship it.`;
  return `Available in ${have.map((runtime) => RUNTIME_LABEL[runtime]).join(", ")}${status}.`;
}

/**
 * One line under a component's heading: where it runs, from Core's registry
 * (`@weiui/core/registry`), the one source of runtime support.
 */
export function Runtimes({ name }: { name: string }) {
  const text = describeRuntimes(name);
  if (!text) return null;
  return (
    <p className="wui-docs-runtimes" data-component={name}>
      <strong>Runtimes.</strong> {text}
    </p>
  );
}

/** Every component with its class, status and runtimes: the table the components overview shows. */
export function RuntimeMatrix() {
  const cell = (on: boolean) => (on ? "yes" : "—");
  return (
    <table>
      <thead>
        <tr>
          <th>Component</th>
          <th>Class</th>
          <th>Status</th>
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
    </table>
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
}: {
  runtime?: WeiFramework;
  form?: "of-total" | "count";
}) {
  const shipped = componentRegistry.filter((entry) =>
    runtime === undefined
      ? entry.frameworks.vue && entry.frameworks.svelte && entry.frameworks.elements
      : entry.frameworks[runtime],
  ).length;
  return <>{form === "count" ? shipped : `${shipped} of the ${componentRegistry.length}`}</>;
}

/**
 * The names of the components a runtime has (or, without one, that Vue, Svelte and Elements all
 * have), from the registry: a sentence on a page that lists them stays true as components are added.
 */
export function RuntimeList({ runtime }: { runtime?: WeiFramework }) {
  const names = componentRegistry
    .filter((entry) =>
      runtime === undefined
        ? entry.frameworks.vue && entry.frameworks.svelte && entry.frameworks.elements
        : entry.frameworks[runtime],
    )
    .map((entry) => entry.name);
  const last = names.at(-1);
  return (
    <>{names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${last}` : (last ?? "none")}</>
  );
}

import { Fragment, type ReactNode } from "react";
import { apiComponent } from "../../lib/api-reference";
import type { ApiPart, ApiProp } from "../../lib/api-reference-types";

const RUNTIME_LABEL = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  elements: "Elements",
} as const;

/** A description's backtick spans as `<code>`. */
function inline(text: string): ReactNode {
  let offset = 0;
  return text.split(/(`[^`]+`)/).map((piece) => {
    // A piece's place in the string is its identity.
    const key = offset;
    offset += piece.length;
    return piece.startsWith("`") && piece.endsWith("`") && piece.length > 2 ? (
      <code key={key}>{piece.slice(1, -1)}</code>
    ) : (
      <Fragment key={key}>{piece}</Fragment>
    );
  });
}

const isCallback = (prop: ApiProp) => /^on[A-Z]/.test(prop.name);

function PropRows({ props, group }: { props: ApiProp[]; group: string }) {
  return (
    <>
      {props.map((prop) => (
        <tr key={prop.name} data-api-prop={prop.name} data-api-group={group}>
          <td>
            <code>{prop.name}</code>
            {prop.optional ? null : <span className="wui-api__required"> required</span>}
          </td>
          <td>
            <code>{prop.type}</code>
          </td>
          <td>{prop.default === undefined ? "—" : <code>{prop.default}</code>}</td>
          <td data-generated={prop.fallback ? "true" : undefined}>{inline(prop.description)}</td>
        </tr>
      ))}
    </>
  );
}

function PropTable({
  title,
  props,
  group,
  first,
}: {
  title: string;
  props: ApiProp[];
  group: string;
  first: string;
}) {
  if (props.length === 0) return null;
  return (
    <>
      <h4>{title}</h4>
      <table>
        <thead>
          <tr>
            <th>{first}</th>
            <th>Type</th>
            <th>Default</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <PropRows props={props} group={group} />
        </tbody>
      </table>
    </>
  );
}

function attributeCell(part: ApiPart) {
  return part.attributes.filter((attribute) => attribute.values && attribute.values.length > 0);
}

const slug = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** A key scenario is one whose title names a key. */
const KEY_TITLE =
  /\b(Enter|Space|Escape|Arrow|Home|End|Tab|Backspace|Delete|Page(Up|Down)|type-ahead|typing)\b/i;

/**
 * The API reference of a component, rendered from the specification the build read
 * (`scripts/build-api-reference.ts`): props and callbacks with their types, defaults and JSDoc;
 * the parts, their roles and listeners; the state attributes and their values; the keyboard
 * map; what every runtime guarantees; which runtimes ship it; stability. Nothing here is written
 * by hand: a page keeps its prose and its examples around it.
 */
export function ApiReference({ component }: { component: string }) {
  const data = apiComponent(component);
  if (!data)
    throw new Error(
      `<ApiReference component="${component}" />: no API reference was built for it (is it exported, and is the data up to date?)`,
    );
  const options = data.props.filter((prop) => !isCallback(prop));
  const callbacks = data.props.filter(isCallback);
  const states = data.parts.flatMap((part) =>
    attributeCell(part).map((attribute) => ({ part: part.name, attribute })),
  );
  const keyScenarios = data.scenarios.filter((scenario) => KEY_TITLE.test(scenario.title));
  const otherScenarios = data.scenarios.filter((scenario) => !KEY_TITLE.test(scenario.title));
  const id = `${slug(component)}-api`;
  const facts: string[] = [];
  if (data.status)
    facts.push(data.status === "ecosystem" ? "Ecosystem integration" : `Stability: ${data.status}`);
  if (data.portability) facts.push(`Class ${data.portability}`);

  return (
    <section className="wui-api" data-component={component} aria-labelledby={id}>
      <h3 id={id}>{component} API</h3>
      <p className="wui-api__summary">
        {facts.length > 0 ? <>{facts.join(" · ")}. </> : null}
        {data.registered ? (
          <>
            Runtimes:{" "}
            {data.runtimes.length > 0
              ? data.runtimes.map((runtime) => RUNTIME_LABEL[runtime]).join(", ")
              : "none yet"}
            .{" "}
          </>
        ) : null}
        Import: <code>{`import { ${component} } from "${data.importPath}"`}</code>.
      </p>

      <PropTable title="Props" props={options} group="props" first="Prop" />
      <PropTable title="Events and callbacks" props={callbacks} group="events" first="Callback" />

      {data.members.map((member) => (
        <PropTable
          key={member.name}
          title={`${member.name} props`}
          props={member.props}
          group={`member:${member.name}`}
          first="Prop"
        />
      ))}

      {data.parts.length > 1 ? (
        <>
          <h4>Parts</h4>
          <table>
            <thead>
              <tr>
                <th>Part</th>
                <th>React</th>
                <th>Role</th>
                <th>Listens to</th>
              </tr>
            </thead>
            <tbody>
              {data.parts.map((part) => (
                <tr key={part.name} data-api-part={part.name}>
                  <td style={{ paddingInlineStart: `${0.75 + part.depth * 1.25}rem` }}>
                    <code>{part.name}</code>
                  </td>
                  <td>
                    <code>{part.jsx}</code>
                  </td>
                  <td>{part.roles.length > 0 ? part.roles.join(", ") : "—"}</td>
                  <td>{part.listeners.length > 0 ? part.listeners.join(", ") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}

      {data.parts.map((part) => (
        <PropTable
          key={part.name}
          title={`${part.jsx} props`}
          props={part.props}
          group={`part:${part.name}`}
          first="Prop"
        />
      ))}

      {states.length > 0 ? (
        <>
          <h4>State attributes</h4>
          <table>
            <thead>
              <tr>
                <th>Part</th>
                <th>Attribute</th>
                <th>Values</th>
              </tr>
            </thead>
            <tbody>
              {states.map(({ part, attribute }) => (
                <tr key={`${part}:${attribute.name}`}>
                  <td>
                    <code>{part}</code>
                  </td>
                  <td>
                    <code>{attribute.name}</code>
                  </td>
                  <td>
                    {attribute.values?.map((value, index) => (
                      <Fragment key={value}>
                        {index > 0 ? ", " : null}
                        {value === "" ? <em>present</em> : <code>{value}</code>}
                      </Fragment>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}

      {data.keyboard.length > 0 || keyScenarios.length > 0 ? (
        <>
          <h4>Keyboard</h4>
          {data.keyboard.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Keys</th>
                  <th>Effect</th>
                </tr>
              </thead>
              <tbody>
                {data.keyboard.map((key) => (
                  <tr key={`${key.part}:${key.keys.join("+")}`}>
                    <td>
                      <code>{key.part}</code>
                    </td>
                    <td>
                      {key.keys.map((each, index) => (
                        <Fragment key={each}>
                          {index > 0 ? ", " : null}
                          <kbd>{each}</kbd>
                        </Fragment>
                      ))}
                    </td>
                    <td>{key.effect}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {keyScenarios.length > 0 ? (
            <ul>
              {keyScenarios.map((scenario) => (
                <li key={scenario.id}>{scenario.title}</li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}

      {otherScenarios.length > 0 ? (
        <>
          <h4>What every runtime guarantees</h4>
          <ul>
            {otherScenarios.map((scenario) => (
              <li key={scenario.id}>{scenario.title}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

import { Fragment, type ReactNode } from "react";
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from "../../i18n/config";
import { format, type Messages, messagesOf } from "../../i18n/index";
import { renderLocale } from "../../i18n/server";
import { apiComponent } from "../../lib/api-reference";
import type { ApiPart, ApiProp } from "../../lib/api-reference-types";
import { ScrollTable } from "../mdx/ScrollTable";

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

type ApiText = Messages["api"];

/**
 * The specification's prose (a prop's description, a key's effect, a scenario's title) is English:
 * it comes from `packages/core/src/spec`, which has no other language yet. On a page in another
 * language it is shown as it is and marked `lang="en"`, so a screen reader reads it as English.
 */
const specLang = (locale: Locale) =>
  locale === DEFAULT_LOCALE ? undefined : LOCALE_INFO[DEFAULT_LOCALE].lang;

function PropRows({
  props,
  group,
  t,
  locale,
}: {
  props: ApiProp[];
  group: string;
  t: ApiText;
  locale: Locale;
}) {
  return (
    <>
      {props.map((prop) => (
        <tr key={prop.name} data-api-prop={prop.name} data-api-group={group}>
          <td>
            <code>{prop.name}</code>
            {prop.optional ? null : <span className="wui-api__required"> {t.required}</span>}
          </td>
          <td>
            <code>{prop.type}</code>
          </td>
          <td>{prop.default === undefined ? "—" : <code>{prop.default}</code>}</td>
          <td data-generated={prop.fallback ? "true" : undefined} lang={specLang(locale)}>
            {inline(prop.description)}
          </td>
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
  t,
  locale,
}: {
  title: string;
  props: ApiProp[];
  group: string;
  first: string;
  t: ApiText;
  locale: Locale;
}) {
  if (props.length === 0) return null;
  return (
    <>
      <h4>{title}</h4>
      <ScrollTable>
        <thead>
          <tr>
            <th>{first}</th>
            <th>{t.type}</th>
            <th>{t.default}</th>
            <th>{t.description}</th>
          </tr>
        </thead>
        <tbody>
          <PropRows props={props} group={group} t={t} locale={locale} />
        </tbody>
      </ScrollTable>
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
export function ApiReference({
  component,
  locale = renderLocale().content,
}: {
  component: string;
  locale?: Locale;
}) {
  const t = messagesOf(locale).api;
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
    facts.push(
      data.status === "ecosystem" ? t.ecosystem : format(t.stability, { status: data.status }),
    );
  if (data.portability) facts.push(format(t.class, { portability: data.portability }));

  return (
    <section className="wui-api" data-component={component} aria-labelledby={id}>
      <h3 id={id}>{format(t.title, { component })}</h3>
      <p className="wui-api__summary">
        {facts.length > 0 ? <>{facts.join(" · ")}. </> : null}
        {data.registered ? (
          <>
            {format(t.runtimes, {
              list:
                data.runtimes.length > 0
                  ? data.runtimes.map((runtime) => RUNTIME_LABEL[runtime]).join(", ")
                  : t.runtimesNone,
            })}{" "}
          </>
        ) : null}
        {data.registered ? null : (
          <>
            React · {t.import} <code>{`import { ${component} } from "${data.importPath}"`}</code>.
          </>
        )}
      </p>
      {locale === DEFAULT_LOCALE ? null : <p className="wui-api__note">{t.sourceNote}</p>}

      <details className="wui-native-reference">
        <summary>{messagesOf(locale).runtimes.contract}</summary>
        <PropTable
          title={t.props}
          props={options}
          group="props"
          first={t.prop}
          t={t}
          locale={locale}
        />
        <PropTable
          title={t.events}
          props={callbacks}
          group="events"
          first={t.callback}
          t={t}
          locale={locale}
        />

        {data.members.map((member) => (
          <PropTable
            key={member.name}
            title={format(t.memberProps, { name: member.name })}
            props={member.props}
            group={`member:${member.name}`}
            first={t.prop}
            t={t}
            locale={locale}
          />
        ))}

        {data.parts.length > 1 ? (
          <>
            <h4>{t.parts}</h4>
            <ScrollTable>
              <thead>
                <tr>
                  <th>{t.part}</th>
                  <th>React</th>
                  <th>{t.role}</th>
                  <th>{t.listensTo}</th>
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
            </ScrollTable>
          </>
        ) : null}

        {data.parts.map((part) => (
          <PropTable
            key={part.name}
            title={format(t.memberProps, { name: part.jsx })}
            props={part.props}
            group={`part:${part.name}`}
            first={t.prop}
            t={t}
            locale={locale}
          />
        ))}
      </details>
      {states.length > 0 ? (
        <>
          <h4>{t.stateAttributes}</h4>
          <ScrollTable>
            <thead>
              <tr>
                <th>{t.part}</th>
                <th>{t.attribute}</th>
                <th>{t.values}</th>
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
                        {value === "" ? <em>{t.present}</em> : <code>{value}</code>}
                      </Fragment>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </ScrollTable>
        </>
      ) : null}

      {data.keyboard.length > 0 || keyScenarios.length > 0 ? (
        <>
          <h4>{t.keyboard}</h4>
          {data.keyboard.length > 0 ? (
            <ScrollTable>
              <thead>
                <tr>
                  <th>{t.part}</th>
                  <th>{t.keys}</th>
                  <th>{t.effect}</th>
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
                    <td lang={specLang(locale)}>{key.effect}</td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>
          ) : null}
          {keyScenarios.length > 0 ? (
            <ul lang={specLang(locale)}>
              {keyScenarios.map((scenario) => (
                <li key={scenario.id}>{scenario.title}</li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}

      {otherScenarios.length > 0 ? (
        <>
          <h4>{t.guarantees}</h4>
          <ul lang={specLang(locale)}>
            {otherScenarios.map((scenario) => (
              <li key={scenario.id}>{scenario.title}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

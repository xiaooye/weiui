import behavior from "../../i18n/api-behavior.zh.json";
import type { Locale } from "../../i18n/config";
import { messagesOf } from "../../i18n/index";
import { renderLocale } from "../../i18n/server";
import { apiReferenceData } from "../../lib/api-reference";

const titles: Readonly<Record<string, string>> = behavior;

/** Keep the original names available for developers tracing a behavior in the shared spec. */
export function ScenarioChecklists({ locale = renderLocale().content }: { locale?: Locale }) {
  const components = Object.values(apiReferenceData().components)
    .filter((component) => component.registered && component.scenarios.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  return (
    <div data-scenario-checklists>
      {components.map((component) => (
        <details
          className="wui-native-reference"
          key={component.name}
          data-component={component.name}
        >
          <summary>
            {component.name} ({component.scenarios.length})
          </summary>
          <ul>
            {component.scenarios.map(({ id, title }) => (
              <li key={id}>
                {locale === "zh" ? (titles[title] ?? <span lang="en">{title}</span>) : title}
              </li>
            ))}
          </ul>
          {locale === "zh" && (
            <details>
              <summary>{messagesOf(locale).api.originals}</summary>
              <ul lang="en">
                {component.scenarios.map(({ id, title }) => (
                  <li key={id}>{title}</li>
                ))}
              </ul>
            </details>
          )}
        </details>
      ))}
    </div>
  );
}

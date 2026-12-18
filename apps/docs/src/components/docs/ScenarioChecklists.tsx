import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from "../../i18n/config";
import { renderLocale } from "../../i18n/server";
import { apiReferenceData } from "../../lib/api-reference";

/**
 * The per-component accessibility checks of the Accessibility page: for every component of Core's
 * registry that has behavior scenarios, the titles of those scenarios, which are what
 * `packages/scenarios` runs against every runtime. Nothing is written by hand: the list is the
 * data `scripts/build-api-reference.ts` read from the scenarios, so a check that is listed is a
 * check that runs, and a component that gains a scenario gains a line.
 *
 * The titles are the scenarios' own English: on a page in another language they are marked
 * `lang="en"`, as the API reference's descriptions are. The headings carry no id, so the page's
 * outline lists the section once, not every component.
 */
export function ScenarioChecklists({ locale = renderLocale().content }: { locale?: Locale }) {
  const lang = locale === DEFAULT_LOCALE ? undefined : LOCALE_INFO[DEFAULT_LOCALE].lang;
  const components = Object.values(apiReferenceData().components)
    .filter((component) => component.registered && component.scenarios.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  return (
    <div data-scenario-checklists>
      {components.map((component) => (
        <section key={component.name} data-component={component.name}>
          <h3>{component.name}</h3>
          <ul lang={lang}>
            {component.scenarios.map((scenario) => (
              <li key={scenario.id}>{scenario.title}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

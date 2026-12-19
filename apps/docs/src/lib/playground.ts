/**
 * The playground's address: the Composer's single-component entry. `?component=` names the catalog
 * component it opens; a name it does not offer opens its default component, and says so. Free of
 * React and of the engine: the build scripts and the documentation's links share it.
 */
export const PLAYGROUND_PATH = "/playground";
export const COMPONENT_PARAM = "component";

/** The playground on one component, unprefixed (`localizePath` gives a language's address). */
export function playgroundHref(component: string): string {
  return `${PLAYGROUND_PATH}?${COMPONENT_PARAM}=${encodeURIComponent(component)}`;
}

/** The same address with `{name}` where the component's name goes, for a tool that fills it in. */
export const PLAYGROUND_TEMPLATE = `${PLAYGROUND_PATH}?${COMPONENT_PARAM}={name}`;

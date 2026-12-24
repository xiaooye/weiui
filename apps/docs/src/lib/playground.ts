/**
 * The playground's address: the Composer's single-component entry. `?component=` names the catalog
 * component it opens; a name it does not offer opens its default component, and says so. Free of
 * React and of the engine: the build scripts read it too.
 */
export const PLAYGROUND_PATH = "/playground";
export const COMPONENT_PARAM = "component";

/** The playground on one component: `{name}` is where a tool puts the component's name. */
export const PLAYGROUND_TEMPLATE = `${PLAYGROUND_PATH}?${COMPONENT_PARAM}={name}`;

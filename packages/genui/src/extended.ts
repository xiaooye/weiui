/*
 * `@weiui/genui/extended`: the data of the opt-in components, kept off the root entry so that a
 * host that never opts in never bundles it. A host that does passes it to `createCatalog` and
 * names the components it allows:
 *
 *   createCatalog({ extend: extendedCatalog, components: [...DEFAULT_COMPONENTS, "Dialog"] })
 */

import { extendedCatalogData } from "./catalog/catalog-extended.generated";
import type { CatalogComponentData } from "./catalog/types";

/** The opt-in components and their parts, for `createCatalog({ extend })`. */
export const extendedCatalog: readonly CatalogComponentData[] = extendedCatalogData.components;

/**
 * The components a host gets only by naming them in `components`, each with the risk it takes on
 * by doing so (an overlay could cover the host's interface): a host reads it before it opts in.
 */
export const OPT_IN_COMPONENTS: Readonly<Record<string, string>> = Object.fromEntries(
  extendedCatalog.flatMap((entry) =>
    entry.optIn === undefined ? [] : [[entry.name, entry.optIn.risk]],
  ),
);

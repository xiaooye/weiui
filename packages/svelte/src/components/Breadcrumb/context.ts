// Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f5c017ed411981de
import type { Registry } from "../../binding/collection.svelte.ts";
import { defineContext } from "../../binding/core.svelte.ts";

/** What Breadcrumb gives the parts inside it. */
export const BreadcrumbContext = defineContext<{ readonly maxItems: number | undefined }>(
  "Breadcrumb",
);

/** The parts registered with Breadcrumb, in page order. */
export const BreadcrumbRegistry = defineContext<Registry>("Breadcrumb registry");

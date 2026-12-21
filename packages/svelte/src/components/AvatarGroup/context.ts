// Generated from packages/core/src/blueprint/components/avatar-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a977bdf0d21acbd7
import type { Registry } from "../../binding/collection.svelte.ts";
import { defineContext } from "../../binding/core.svelte.ts";

/** What AvatarGroup gives the parts inside it. */
export const AvatarGroupContext = defineContext<{ readonly max: number }>("AvatarGroup");

/** The parts registered with AvatarGroup, in page order. */
export const AvatarGroupRegistry = defineContext<Registry>("AvatarGroup registry");

/*
 * `@weiui/core/ai`: the AI interface components' Core (docs/design/ai-components.md). The shared
 * pieces are here; each group's controllers come from its own folder.
 */

export type { Controller, Live, Scheduler } from "../controllers/shared";
export * from "./activity";
export * from "./announcer";
export * from "./conversation";
export * from "./links";
export * from "./model";
export * from "./options";
export * from "./prompt";
export * from "./strings";

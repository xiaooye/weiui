import type { Live, Scheduler } from "../controllers/shared";
import { live } from "../controllers/shared";
import type { Announcer } from "./announcer";
import { type AiStrings, type AiTextKey, type AiTextValues, aiText } from "./strings";

/**
 * The options every AI controller takes besides its own (docs/design/ai-components.md, the
 * conventions): a controller's options interface extends this one.
 */
export interface AiControllerOptions {
  /** Strings over the English defaults. @default {} */
  strings?: Live<Partial<AiStrings> | undefined>;
  /** @remarks BCP 47 locale for localized strings, number formatting and announcements. @default "en" */
  locale?: Live<string>;
  /** Where the controller speaks; without one it announces nothing. */
  announcer?: Announcer;
  /** @remarks Timer and clock implementation used to schedule controller updates and announcements. @default pageTimers */
  scheduler?: Scheduler;
  /** @remarks Reports whether the user prefers reduced motion so activity indicators can avoid animation. @default () => false */
  reducedMotion?: () => boolean;
}

/** `aiText` bound to a controller's `strings` and `locale`, read each time it is called. */
export function aiTextFor(
  options: Pick<AiControllerOptions, "strings" | "locale">,
): (key: AiTextKey, values?: AiTextValues) => string {
  return (key, values) =>
    aiText(key, values, live(options.strings) ?? {}, live(options.locale ?? "en"));
}

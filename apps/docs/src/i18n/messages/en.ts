import { composer } from "./en/composer";
import { home } from "./en/home";
import { shell } from "./en/shell";
import { themes } from "./en/themes";

/**
 * The site's own interface text in English: the shape every other dictionary must have (see
 * `Messages` in `../index.ts`). `{name}` marks a value `format` fills in. Page content is not here:
 * it is the MDX pages (`src/app/(en)/docs`, translations in `src/content/<locale>`).
 *
 * In parts, because the browser loads the shell on every page and the others only on their own.
 */
export const en = { ...shell, composer, home, themes };

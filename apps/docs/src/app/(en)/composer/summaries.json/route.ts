import { readFileSync } from "node:fs";
import { translationFile } from "../../../../i18n/content";
import { summariesFrom } from "../model";

// Built once: the Chinese summary of each component, keyed by its name, as the translated
// component index (`src/content/zh/docs/components/page.mdx`) lists it. The palette shows and
// searches them in Chinese; nothing is written by hand for the Composer.
export const dynamic = "force-static";

export function GET() {
  let source = "";
  try {
    source = readFileSync(translationFile("/docs/components", "zh"), "utf8");
  } catch {
    // No translated index: the palette keeps the catalog's English descriptions.
  }
  return Response.json(summariesFrom(source));
}

import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * What `next build` wrote, checked: every page of the route table is prerendered to an HTML file
 * whose `<main>` holds text (not an empty shell the browser must fill in), no page shows an
 * unresolved MDX component, the Composer page carries its server-rendered content, the sitemap
 * lists every page and robots.txt points at it, and the static endpoints exist with a believable
 * size. Runs as `postbuild`; `checkBuild` is what the test drives with a made-up build.
 */

/** The text a page's `<main>` shows once scripts, styles and tags are taken out. */
export function mainText(html: string): string | undefined {
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1];
  if (main === undefined) return undefined;
  return main
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The file Next writes for a route: `/` is `index.html`, `/docs/cli` is `docs/cli.html`. */
export const htmlFileOf = (route: string) =>
  route === "/" ? "index.html" : `${route.slice(1)}.html`;

/**
 * What a page must show, beyond having a main with text: the server-rendered intro of the Composer
 * and of its playground, in each language; the theme builder's contrast table, CSS export and dark
 * DTCG export, rendered on the server from the default theme.
 */
const MUST_CONTAIN: Readonly<Record<string, RegExp>> = {
  "/composer": /Composer/,
  "/zh/composer": /组件设计器/,
  "/playground": /Component Playground/,
  "/zh/playground": /组件演练场/,
  "/themes":
    /color\.primary-foreground[\s\S]*--wui-color-primary:[\s\S]*dark scheme of createTheme\(/,
  "/zh/themes":
    /color\.primary-foreground[\s\S]*--wui-color-primary:[\s\S]*dark scheme of createTheme\(/,
};

/** A static endpoint and the least it can plausibly weigh: a copy of nothing is a broken build step. */
export const ENDPOINT_MINIMUM_BYTES: Readonly<Record<string, number>> = {
  "/weiui.min.css": 10_000,
  "/tokens.css": 1_000,
  "/tokens.json": 1_000,
  "/tokens.dtcg.json": 1_000,
  "/custom-elements.json": 1_000,
  "/schema.json": 1_000,
  "/llms.txt": 500,
  "/llms-full.txt": 10_000,
  "/search-index.json": 1_000,
  "/registry/index.json": 500,
};

export interface BuildCheck {
  /** Where `.next` is. */
  nextDir: string;
  publicDir: string;
  routes: readonly string[];
  /** The pages the sitemap must list, when not all of `routes`: a page shown untranslated under a language's address is prerendered but not listed. */
  sitemapRoutes?: readonly string[];
  /** What `<html lang>` must say for a route; routes it leaves out are not checked. */
  langOf?: (route: string) => string | undefined;
  siteUrl: string;
  /** The minimum minimum, for a made-up build in a test. */
  endpointMinimum?: Readonly<Record<string, number>>;
}

export interface BuildReport {
  problems: string[];
  pages: number;
}

/** The pages prerendered as HTML, the endpoints, the sitemap and robots.txt, against what they must be. */
export function checkBuild(options: BuildCheck): BuildReport {
  const problems: string[] = [];
  const app = join(options.nextDir, "server", "app");
  let pages = 0;
  for (const route of options.routes) {
    const file = join(app, htmlFileOf(route));
    if (!existsSync(file)) {
      problems.push(`${route}: not prerendered (no ${htmlFileOf(route)})`);
      continue;
    }
    pages++;
    const html = readFileSync(file, "utf8");
    const text = mainText(html);
    if (text === undefined) problems.push(`${route}: no <main> in the HTML`);
    else if (text.length < 40)
      problems.push(`${route}: <main> holds ${text.length} characters of text: an empty shell`);
    else {
      const required = MUST_CONTAIN[route];
      if (required && !required.test(text))
        problems.push(`${route}: its server-rendered content is missing (${required})`);
    }
    if (/Expected component/.test(html))
      problems.push(`${route}: an unresolved MDX component is in the HTML`);
    const lang = options.langOf?.(route);
    if (lang !== undefined && !new RegExp(`<html[^>]*\\slang="${lang}"`).test(html))
      problems.push(`${route}: <html> does not say lang="${lang}"`);
    if (!/<title>[^<]{3,}<\/title>/.test(html)) problems.push(`${route}: no <title>`);
    if (!/<meta name="description" content="[^"]{20,}"/.test(html))
      problems.push(`${route}: no meta description`);
  }

  const sitemap = join(app, "sitemap.xml.body");
  if (!existsSync(sitemap)) problems.push("/sitemap.xml: not built");
  else {
    const xml = readFileSync(sitemap, "utf8");
    for (const route of options.sitemapRoutes ?? options.routes)
      if (!xml.includes(`<loc>${options.siteUrl}${route}</loc>`))
        problems.push(`/sitemap.xml: lacks ${route}`);
  }
  const robots = join(app, "robots.txt.body");
  if (!existsSync(robots)) problems.push("/robots.txt: not built");
  else {
    const text = readFileSync(robots, "utf8");
    if (!/^User-agent: \*/m.test(text)) problems.push("/robots.txt: no User-agent line");
    if (!text.includes(`Sitemap: ${options.siteUrl}/sitemap.xml`))
      problems.push("/robots.txt: does not point at the sitemap");
  }

  for (const [url, minimum] of Object.entries(options.endpointMinimum ?? ENDPOINT_MINIMUM_BYTES)) {
    const file = join(options.publicDir, url);
    if (!existsSync(file)) problems.push(`${url}: missing from public/`);
    else if (statSync(file).size < minimum)
      problems.push(
        `${url}: ${statSync(file).size} bytes, less than the ${minimum} it should have`,
      );
  }
  return { problems, pages };
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/check-prerendered.ts");
if (isMain) {
  // `src/lib` is CommonJS under tsx and this folder an ES-module scope (see package.json here): take each export from either shape.
  const from = <T>(mod: T): T => (mod as unknown as { default?: T }).default ?? mod;
  const { listRoutes } = from(await import("../src/lib/routes"));
  const { localizedRoutes } = from(await import("../src/lib/routes"));
  const { siteConfig } = from(await import("../src/lib/site-config"));
  const { LOCALE_INFO, PREFIXED_LOCALES, localeOfPath, stripLocale } = from(
    await import("../src/i18n/config"),
  );
  const { isTranslated } = from(await import("../src/i18n/content"));
  const root = process.cwd();
  const english = listRoutes(join(root, "src", "app"));
  // Every language's pages are prerendered; the sitemap lists the ones a language has translated.
  const routes = [
    ...english,
    ...PREFIXED_LOCALES.flatMap((locale) => localizedRoutes(english, locale)),
  ];
  const report = checkBuild({
    // The same folder `next.config.ts` builds into.
    nextDir: join(root, process.env.NEXT_DIST_DIR ?? ".next"),
    publicDir: join(root, "public"),
    routes,
    sitemapRoutes: routes.filter((route) => isTranslated(stripLocale(route), localeOfPath(route))),
    langOf: (route) => LOCALE_INFO[localeOfPath(route)].lang,
    siteUrl: siteConfig.url,
  });
  if (report.problems.length > 0) {
    console.error(
      `The build is not right (${report.problems.length}):\n${report.problems.map((p) => `  - ${p}`).join("\n")}`,
    );
    process.exit(1);
  }
  console.log(
    `Prerendered ${report.pages} pages: each has a <main> with text, a title and a description; sitemap, robots.txt and endpoints are in place.`,
  );
}

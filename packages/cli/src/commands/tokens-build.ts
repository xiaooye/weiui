import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { Command } from "commander";

export interface TokensBuildOptions {
  brand?: string;
  neutral?: string;
  radius?: string;
  density?: string;
  fontSans?: string;
  fontMono?: string;
  fontDisplay?: string;
  out?: string;
  dtcg?: string;
}

const THEME_FLAGS: [keyof TokensBuildOptions, string][] = [
  ["brand", "--brand"],
  ["neutral", "--neutral"],
  ["radius", "--radius"],
  ["density", "--density"],
  ["fontSans", "--font-sans"],
  ["fontMono", "--font-mono"],
  ["fontDisplay", "--font-display"],
];

/**
 * The `pnpm` arguments that run `@weiui/tokens`' theme generator for these options, or `undefined`
 * when no theme option is given (then the command builds the shipped tokens, as before). Output
 * paths are resolved against `cwd`, since the script runs in the tokens package.
 */
export function themeScriptArgs(
  options: TokensBuildOptions,
  cwd: string = process.cwd(),
): string[] | undefined {
  const given = (Object.keys(options) as (keyof TokensBuildOptions)[]).filter(
    (key) => options[key] !== undefined,
  );
  if (given.length === 0) return undefined;
  if (options.brand === undefined) {
    throw new Error(
      `--brand is required to generate a theme (e.g. --brand "#155dfc" or --brand "oklch(0.546 0.245 263)"); got only ${given.map((k) => `--${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`).join(", ")}`,
    );
  }
  const args = ["--filter", "@weiui/tokens", "theme"];
  for (const [key, flag] of THEME_FLAGS) {
    const value = options[key];
    if (value !== undefined) args.push(flag, value);
  }
  args.push("--out", resolve(cwd, options.out ?? "wui-theme.css"));
  if (options.dtcg !== undefined) args.push("--dtcg", resolve(cwd, options.dtcg));
  return args;
}

export const tokensBuildCommand = new Command("build")
  .description(
    "Compile tokens to CSS/JSON/TS; with --brand, generate a contrast-safe theme instead",
  )
  .option("--brand <color>", "brand color (oklch(), hex, rgb() or hsl()) — generates a theme")
  .option("--neutral <color>", "color whose hue and chroma tint the grays")
  .option("--radius <factor>", "corner radius scale, 0–4 (1 = today)")
  .option("--density <density>", "compact | comfortable | spacious")
  .option("--font-sans <families>", "font-family list for body text")
  .option("--font-mono <families>", "font-family list for code")
  .option("--font-display <families>", "font-family list for headings (defaults to --font-sans)")
  .option("--out <file>", "theme stylesheet of --wui-* custom properties (default wui-theme.css)")
  .option("--dtcg <file>", "also write the theme as DTCG JSON (dark scheme to <file>.dark.json)")
  .action((options: TokensBuildOptions) => {
    let args: string[] | undefined;
    try {
      args = themeScriptArgs(options);
    } catch (error) {
      console.error((error as Error).message);
      process.exit(1);
    }
    console.log(args ? "Generating theme..." : "Building tokens...");
    try {
      execFileSync("pnpm", args ?? ["--filter", "@weiui/tokens", "build"], { stdio: "inherit" });
    } catch {
      process.exit(1);
    }
  });

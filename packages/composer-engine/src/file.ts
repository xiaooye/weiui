import { canonicalJson } from "@weiui/genui";
import { rules } from "./catalog.js";
import { checkDocument, type Document, type Issue } from "./document.js";
import {
  checkHandoff,
  type DiagnosticsHandoff,
  type HandoffRead,
  MAX_HANDOFF_CHARS,
} from "./share.js";

/*
 * A saved design: the GenUI document and what it does not hold, its name and its theme. GenUI's
 * document has no place for either (`data` is what nodes bind to, and strict validation refuses
 * other keys), so a file wraps it. A bare GenUI document is read as a design too: it stays what
 * `<GenUI>` renders and what a writer may send.
 */

export const DESIGN_FORMAT = "weiui-composer";

/** `createTheme`'s input from `@weiui/tokens`, as JSON. Its values are checked by `createTheme`. */
export interface DesignTheme {
  readonly brand: string;
  readonly neutral?: string;
  readonly radius?: number;
  readonly density?: "compact" | "comfortable" | "spacious";
  readonly fonts?: { readonly sans?: string; readonly mono?: string; readonly display?: string };
}
export interface Design {
  readonly name: string;
  readonly theme?: DesignTheme;
  readonly document: Document;
}
/**
 * A design file as JSON: `{ format, version, name, theme?, document, diagnostics? }`.
 * `diagnostics` is what the Composer found as drawn, for the revision it names: a writer that
 * changes the document leaves it out, since it no longer holds.
 */
export interface DesignFile {
  readonly format: typeof DESIGN_FORMAT;
  readonly version: number;
  readonly name: string;
  readonly theme?: DesignTheme;
  readonly document: Document;
  readonly diagnostics?: DiagnosticsHandoff;
}

/** Turns a file of version `index + 1` into version `index + 2`; it never sees a file it did not get. */
export type Migration = (file: Readonly<Record<string, unknown>>) => Record<string, unknown>;
/** Every step since the first version, in order. A new version adds a step; none is ever removed. */
export const MIGRATIONS: readonly Migration[] = [];
/** The version this engine writes: one past the last step. */
export const DESIGN_VERSION = MIGRATIONS.length + 1;

const DENSITIES = ["compact", "comfortable", "spacious"];
const FONTS = ["sans", "mono", "display"];
const FILE_KEYS = ["format", "version", "name", "theme", "document", "diagnostics"];
const THEME_KEYS = ["brand", "neutral", "radius", "density", "fonts"];
const MAX_NAME = 120;
/** What the wrapper may add to a document's own limit: a name and a theme. */
const ENVELOPE_CHARS = 4096;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const problem = (
  path: string,
  message: string,
  hint: string,
  extra?: Partial<Issue>,
  code: Issue["code"] = "invalid-document",
): Issue => ({ code, path, message, hint, severity: "error", ...extra });

/** The theme's shape; the values themselves (a color's syntax, a radius's range) are `createTheme`'s. */
export function checkTheme(value: unknown, at = "theme"): Issue[] {
  if (!isRecord(value))
    return [problem(at, "A theme is createTheme's input.", 'Write { "brand": "#…", … }.')];
  const issues: Issue[] = [];
  for (const key of Object.keys(value)) {
    if (!THEME_KEYS.includes(key))
      issues.push(
        problem(`${at}.${key}`, `A theme has no "${key}".`, "Leave it out.", {
          allowed: THEME_KEYS,
        }),
      );
  }
  const text = (key: string, required = false) => {
    const item = value[key];
    if (item === undefined ? required : typeof item !== "string" || !item.trim())
      issues.push(problem(`${at}.${key}`, `${key} is a CSS value, as text.`, "Write a string."));
  };
  text("brand", true);
  text("neutral");
  if (value.radius !== undefined && !Number.isFinite(value.radius))
    issues.push(problem(`${at}.radius`, "radius is a number.", "Write 0 to 4; 1 keeps the radii."));
  if (value.density !== undefined && !DENSITIES.includes(value.density as string))
    issues.push(
      problem(`${at}.density`, "density is one of three.", "Write one of them.", {
        allowed: DENSITIES,
      }),
    );
  const { fonts } = value;
  if (fonts !== undefined) {
    if (!isRecord(fonts))
      issues.push(
        problem(`${at}.fonts`, "fonts is { sans?, mono?, display? }.", "Write an object."),
      );
    else
      for (const [key, item] of Object.entries(fonts)) {
        if (!FONTS.includes(key))
          issues.push(
            problem(`${at}.fonts.${key}`, `fonts has no "${key}".`, "Leave it out.", {
              allowed: FONTS,
            }),
          );
        else if (typeof item !== "string" || !item.trim())
          issues.push(
            problem(`${at}.fonts.${key}`, "A font is a font-family list.", "Write a string."),
          );
      }
  }
  return issues;
}

export interface DesignCheck {
  design?: Design;
  issues: Issue[];
  /** Read from a bare GenUI document rather than a design file. */
  bare?: boolean;
  /**
   * The file's `diagnostics`, when it has the key: read, or why not. A broken one never refuses
   * the design; it is as good as none.
   */
  diagnostics?: HandoffRead;
}

/**
 * A design file, any version this engine knows, or a bare GenUI document (named `name`). A file
 * from a newer version is refused, never guessed at; an older one goes through `migrations`, in
 * order. Never throws, never changes `input`.
 */
export function checkDesign(
  input: unknown,
  options: { name?: string; migrations?: readonly Migration[]; host?: boolean } = {},
): DesignCheck {
  const reading = { host: options.host === true };
  const migrations = options.migrations ?? MIGRATIONS;
  const current = migrations.length + 1;
  if (!isRecord(input) || !("format" in input)) {
    const { doc, issues } = checkDocument(input, reading);
    return doc
      ? { design: { name: options.name ?? "Untitled", document: doc }, issues, bare: true }
      : { issues };
  }
  if (input.format !== DESIGN_FORMAT)
    return {
      issues: [
        problem("format", "Not a Composer design file.", `Write "format": "${DESIGN_FORMAT}".`, {
          allowed: [DESIGN_FORMAT],
        }),
      ],
    };
  const { version } = input;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1)
    return {
      issues: [problem("version", "version is a whole number from 1.", `Write ${current}.`)],
    };
  if (version > current)
    return {
      issues: [
        problem(
          "version",
          `This design file is version ${version}; this Composer reads up to version ${current}.`,
          "Open it with a newer Composer.",
          { allowed: [current] },
          "unsupported-version",
        ),
      ],
    };
  let file: Readonly<Record<string, unknown>> = input;
  for (let step = version; step < current; step++) {
    const migrate = migrations[step - 1];
    if (migrate) file = { ...migrate(file), format: DESIGN_FORMAT, version: step + 1 };
  }
  const issues: Issue[] = [];
  for (const key of Object.keys(file)) {
    if (!FILE_KEYS.includes(key))
      issues.push(
        problem(key, `A design file has no "${key}".`, "Leave it out.", { allowed: FILE_KEYS }),
      );
  }
  const { name, theme, document } = file;
  if (typeof name !== "string" || !name.trim() || name.length > MAX_NAME)
    issues.push(problem("name", `name is text, 1 to ${MAX_NAME} characters.`, "Name the design."));
  if (theme !== undefined) issues.push(...checkTheme(theme));
  const checked = checkDocument(document, reading);
  issues.push(
    ...checked.issues.map((issue) => ({
      ...issue,
      path: issue.path ? `document.${issue.path}` : "document",
    })),
  );
  if (issues.length || !checked.doc) return { issues };
  return {
    design: {
      name: (name as string).trim(),
      ...(theme === undefined ? {} : { theme: theme as DesignTheme }),
      document: checked.doc,
    },
    issues,
    ...("diagnostics" in file ? { diagnostics: checkHandoff(file.diagnostics) } : {}),
  };
}

/** `checkDesign` on JSON text, which may be too long or not JSON at all. Never throws. */
export function parseDesign(
  source: string,
  options: { name?: string; migrations?: readonly Migration[]; host?: boolean } = {},
): DesignCheck {
  const limit = rules.limits.maxDocumentChars + ENVELOPE_CHARS;
  const tooLong = (): DesignCheck => ({
    issues: [problem("", `The text is longer than ${limit} characters.`, "Give a smaller design.")],
  });
  if (source.length > limit + MAX_HANDOFF_CHARS) return tooLong();
  let raw: unknown;
  try {
    raw = JSON.parse(source);
  } catch (error) {
    return {
      issues: [
        problem(
          "",
          `Not JSON: ${error instanceof Error ? error.message : String(error)}`,
          "Give a design file or a GenUI document.",
        ),
      ],
    };
  }
  // The diagnostics a file carries have their own limit; the rest is held to the design's. Their
  // compact length is taken off, never more than the text spent on them.
  const carried =
    isRecord(raw) && "diagnostics" in raw ? JSON.stringify(raw.diagnostics).length : 0;
  if (source.length - carried > limit) return tooLong();
  return checkDesign(raw, options);
}

/**
 * The file a design is saved as, at this engine's version; with `diagnostics` only when they are
 * given, which should be of this very document (`revisionOf`).
 */
export function designFile(design: Design, diagnostics?: DiagnosticsHandoff): DesignFile {
  return {
    format: DESIGN_FORMAT,
    version: DESIGN_VERSION,
    name: design.name,
    ...(design.theme ? { theme: design.theme } : {}),
    document: JSON.parse(canonicalJson(design.document)) as Document,
    ...(diagnostics ? { diagnostics } : {}),
  };
}

/** The design file as text: its keys in a fixed order, the document canonical. */
export function designJson(design: Design, diagnostics?: DiagnosticsHandoff): string {
  return `${JSON.stringify(designFile(design, diagnostics), null, 2)}\n`;
}

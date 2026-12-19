import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import {
  apply,
  COMMANDS,
  checkDesign,
  createDocument,
  type Design,
  type Document,
  describe,
  designFile,
  designJson,
  exportCode,
  exportIssues,
  exportJson,
  type Issue,
  inspect,
  type Language,
  openEditor,
  renderPlan,
  revisionOf,
  startDesign as start,
  templateList,
} from "@weiui/composer-engine";

/*
 * A Composer design, read and edited without a browser: the file is the design file the Composer
 * saves (a bare GenUI document is read too, and stays bare when written back), the commands are the
 * ones its editor runs, and every refusal says the node, the path and what may be written instead.
 * Answers are JSON.
 */

/** Where the design is: a JSON file beside the project (only where `files` is on), or the document itself. */
export interface DesignSource {
  file?: string;
  document?: unknown;
}
export interface DesignAccess {
  /** Whether `file` may be read and written. Off for a server that is not on the writer's machine. */
  files: boolean;
}
export type DesignTarget = "react" | "vue" | "svelte" | "elements" | "json";
interface Failure {
  ok: false;
  revision?: string;
  issues: readonly Issue[];
}

const fail = (path: string, message: string, hint: string): Failure => ({
  ok: false,
  issues: [{ code: "invalid-document", path, message, hint, severity: "error" }],
});

type Loaded = { ok: true; design: Design | undefined; bare?: boolean; path?: string };

function load({ file, document }: DesignSource, access: DesignAccess): Loaded | Failure {
  if ((file === undefined) === (document === undefined))
    return fail("", "Give `file` or `document`, one of them.", "Pass the design once.");
  let raw = document;
  let path: string | undefined;
  if (file !== undefined) {
    if (!access.files)
      return fail("file", "This server reads no files.", "Pass the design as `document`.");
    if (!/\.json$/i.test(file))
      return fail("file", "A design is a .json file.", "Give a path that ends in .json.");
    path = resolve(file);
    if (!existsSync(path)) return { ok: true, design: undefined, path };
    raw = readFileSync(path, "utf8");
  }
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return fail(
        file === undefined ? "document" : "file",
        "Not JSON.",
        "Give a design file or a GenUI document.",
      );
    }
  }
  const { design, bare, issues } = checkDesign(raw, { name: nameOf(file) });
  return design
    ? { ok: true, design, ...(bare ? { bare } : {}), ...(path ? { path } : {}) }
    : { ok: false, issues };
}

/** A design read from a bare document or made for a file is named after the file. */
const nameOf = (file: string | undefined) =>
  file === undefined ? "Untitled" : basename(file).replace(/\.json$/i, "") || "Untitled";
/** The design as written: a file stays in the form it was read in. */
const written = (design: Design, bare: boolean | undefined) =>
  bare ? exportJson(design.document) : designJson(design);

const missing = (file: string | undefined) =>
  fail("file", `${file} does not exist.`, "edit_design makes it: send commands with no base.");

/** What may be written: components with their fields and children, and the commands. */
export function describeDesign(input: { components?: readonly string[] }) {
  const names = input.components?.length ? input.components : undefined;
  const result = describe(names);
  if (!result.ok) return result;
  return { ...result, commands: COMMANDS, ...(names ? {} : { templates: templateList() }) };
}

/** A node of the design and `depth` levels under it, with the revision an edit must name. */
export function readDesign(
  input: DesignSource & { id?: string; depth?: number },
  access: DesignAccess,
) {
  const loaded = load(input, access);
  if (!loaded.ok) return loaded;
  if (!loaded.design) return missing(input.file);
  const { name, theme, document } = loaded.design;
  const view = inspect(document, input.id, input.depth);
  return view.ok ? { ...view, name, ...(theme ? { theme } : {}) } : view;
}

/**
 * Commands applied all or nothing. A file is written back only when every command applied; a file
 * that does not exist starts as an empty design; a file that exists is changed only by a writer
 * that names the revision it read.
 */
export function editDesign(
  input: DesignSource & { commands: readonly unknown[]; base?: string },
  access: DesignAccess,
) {
  const loaded = load(input, access);
  if (!loaded.ok) return loaded;
  const design = loaded.design ?? {
    name: nameOf(input.file),
    document: createDocument("en", "blank"),
  };
  const doc = design.document;
  if (loaded.design && loaded.path && input.base === undefined)
    return {
      ok: false as const,
      revision: revisionOf(doc),
      issues: [
        {
          code: "stale-revision" as const,
          path: "base",
          message: "A file that exists is changed from the revision that was read.",
          hint: "Read it with read_design and pass its revision as base.",
          severity: "error" as const,
        },
      ],
    };
  const result = apply(openEditor(doc), input.commands, loaded.design ? input.base : undefined);
  if (!result.ok) return result;
  const { revision, changes } = result;
  const next: Design = { ...design, document: result.editor.doc };
  if (!loaded.path)
    return {
      ok: true as const,
      revision,
      changes,
      document: loaded.bare ? next.document : designFile(next),
    };
  if (changes.length || !loaded.design) writeFileSync(loaded.path, written(next, loaded.bare));
  return { ok: true as const, revision, changes, file: loaded.path };
}

/**
 * A new design, blank or from a template, in `locale`. With `file` it is written there, never over
 * a file that exists; without, the design file is the answer.
 */
export function startDesign(
  input: { file?: string; template?: string; locale?: Language; name?: string },
  access: DesignAccess,
) {
  const { file, template, locale, name } = input;
  if (file !== undefined) {
    if (!access.files)
      return fail(
        "file",
        "This server reads no files.",
        "Leave `file` out: the design is the answer.",
      );
    if (!/\.json$/i.test(file))
      return fail("file", "A design is a .json file.", "Give a path that ends in .json.");
    if (existsSync(resolve(file)))
      return fail("file", `${file} exists.`, "Name a new file, or edit this one with edit_design.");
  }
  const started = start({
    ...(template === undefined ? {} : { template }),
    ...(locale ? { locale } : {}),
    ...(name ? { name } : {}),
  });
  if (!started.ok) return { ok: false as const, issues: started.issues };
  const { design, revision } = started;
  if (file === undefined) return { ok: true as const, revision, document: designFile(design) };
  const path = resolve(file);
  writeFileSync(path, designJson(design));
  return { ok: true as const, revision, file: path };
}

/**
 * The design as code for one runtime, or as its JSON. A runtime that lacks a node's component (a
 * React-only one, for Vue) is refused, naming each such node.
 */
export function exportDesign(input: DesignSource & { target: DesignTarget }, access: DesignAccess) {
  const loaded = load(input, access);
  if (!loaded.ok) return loaded;
  if (!loaded.design) return missing(input.file);
  const doc: Document = loaded.design.document;
  const revision = revisionOf(doc);
  if (input.target === "json") return { ok: true as const, revision, code: exportJson(doc) };
  const plan = renderPlan(doc);
  const issues = exportIssues(plan, input.target);
  if (issues.length) return { ok: false as const, revision, issues };
  return { ok: true as const, revision, code: exportCode(plan, input.target) };
}

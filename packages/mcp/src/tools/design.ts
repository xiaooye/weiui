import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  apply,
  COMMANDS,
  checkDocument,
  createDocument,
  type Document,
  describe,
  exportCode,
  exportJson,
  type Issue,
  inspect,
  openEditor,
  renderPlan,
  revisionOf,
} from "@weiui/composer-engine";

/*
 * A Composer design, read and edited without a browser: the document is the GenUI document the
 * Composer saves, the commands are the ones its editor runs, and every refusal says the node, the
 * path and what may be written instead. Answers are JSON.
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

type Loaded = { ok: true; doc: Document | undefined; path?: string };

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
    if (!existsSync(path)) return { ok: true, doc: undefined, path };
    raw = readFileSync(path, "utf8");
  }
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return fail(file === undefined ? "document" : "file", "Not JSON.", "Give a GenUI document.");
    }
  }
  const { doc, issues } = checkDocument(raw);
  return doc ? { ok: true, doc, ...(path ? { path } : {}) } : { ok: false, issues };
}

const missing = (file: string | undefined) =>
  fail("file", `${file} does not exist.`, "edit_design makes it: send commands with no base.");

/** What may be written: components with their fields and children, and the commands. */
export function describeDesign(input: { components?: readonly string[] }) {
  const result = describe(input.components?.length ? input.components : undefined);
  return result.ok ? { ...result, commands: COMMANDS } : result;
}

/** A node of the design and `depth` levels under it, with the revision an edit must name. */
export function readDesign(
  input: DesignSource & { id?: string; depth?: number },
  access: DesignAccess,
) {
  const loaded = load(input, access);
  if (!loaded.ok) return loaded;
  if (!loaded.doc) return missing(input.file);
  return inspect(loaded.doc, input.id, input.depth);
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
  const doc = loaded.doc ?? createDocument("en", "blank");
  if (loaded.doc && loaded.path && input.base === undefined)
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
  const result = apply(openEditor(doc), input.commands, loaded.doc ? input.base : undefined);
  if (!result.ok) return result;
  const { revision, changes } = result;
  if (!loaded.path) return { ok: true as const, revision, changes, document: result.editor.doc };
  if (changes.length || !loaded.doc) writeFileSync(loaded.path, exportJson(result.editor.doc));
  return { ok: true as const, revision, changes, file: loaded.path };
}

/** The design as code for one runtime, or as its JSON. */
export function exportDesign(input: DesignSource & { target: DesignTarget }, access: DesignAccess) {
  const loaded = load(input, access);
  if (!loaded.ok) return loaded;
  if (!loaded.doc) return missing(input.file);
  const { doc } = loaded;
  return {
    ok: true as const,
    revision: revisionOf(doc),
    code: input.target === "json" ? exportJson(doc) : exportCode(renderPlan(doc), input.target),
  };
}

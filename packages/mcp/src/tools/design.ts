import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import {
  apply,
  COMMANDS,
  checkDesign,
  createDocument,
  type Design,
  type Document,
  decodeShare,
  describe,
  designFile,
  designJson,
  encodeShare,
  exportCode,
  exportIssues,
  exportJson,
  type Issue,
  inspect,
  isLongLink,
  type Language,
  LONG_LINK,
  MAX_SHARE_BYTES,
  MAX_SHARE_CHARS,
  openEditor,
  parseDesign,
  renderPlan,
  revisionOf,
  SHARE_KEY,
  SHARE_VERSION,
  type ShareFailure,
  shareFragment,
  startDesign as start,
  templateList,
} from "@weiui/composer-engine";
import { docsUrl } from "@weiui/core/distribution";

/*
 * A Composer design, read and edited without a browser: the file is the design file the Composer
 * saves (a bare GenUI document is read too, and stays bare when written back), the commands are the
 * ones its editor runs, and every refusal says the node, the path and what may be written instead.
 * Answers are JSON. A design also travels as a Composer link (`…/composer#design=…`): the design
 * itself, in the fragment no browser sends anywhere. `open_in_composer` makes one for a person;
 * a link a person copied for an agent is read as `link`, untrusted: bounded, never fetched.
 */

/**
 * Where the design is: a JSON file beside the project (only where `files` is on), the document
 * itself, or a Composer link that carries it.
 */
export interface DesignSource {
  file?: string;
  document?: unknown;
  link?: string;
}
export interface DesignAccess {
  /** Whether `file` may be read and written. Off for a server that is not on the writer's machine. */
  files: boolean;
}
export type DesignTarget = "react" | "vue" | "svelte" | "elements" | "json";
interface Failure {
  ok: false;
  revision?: string;
  /** Why a link was refused, or a link could not be made. */
  reason?: ShareFailure;
  issues: readonly Issue[];
}

const fail = (path: string, message: string, hint: string): Failure => ({
  ok: false,
  issues: [{ code: "invalid-document", path, message, hint, severity: "error" }],
});

type Loaded = { ok: true; design: Design | undefined; bare?: boolean; path?: string };

const ASK_AGAIN =
  "Ask for the link again: the Composer's Design menu, Copy for agent. Or ask for the design's file and pass it as `file`.";
const LINK_REFUSALS: Readonly<Record<ShareFailure, { message: string; hint: string }>> = {
  corrupt: { message: "The link holds no readable design: damaged or cut short.", hint: ASK_AGAIN },
  version: {
    message: "The link was made by a newer Composer than this server reads.",
    hint: "Update this MCP server, or ask for the design's file and pass it as `file`.",
  },
  unsupported: {
    message: "The link is compressed and this runtime has no DecompressionStream.",
    hint: "Run the server on Node 22 or later, or pass the design's file as `file`.",
  },
  "too-large": {
    message: `The link is longer than ${MAX_SHARE_CHARS} characters or unpacks past ${MAX_SHARE_BYTES} bytes.`,
    hint: "Ask for the design's file (Design menu, Download file) and pass it as `file`.",
  },
};
const linkRefusal = (reason: ShareFailure, message?: string): Failure => ({
  ...fail("link", message ?? LINK_REFUSALS[reason].message, LINK_REFUSALS[reason].hint),
  reason,
});

/** The design a Composer link carries, checked as a design file. Reads nothing but the text. */
async function readLink(link: string): Promise<{ ok: true; design: Design } | Failure> {
  if (link.length > MAX_SHARE_CHARS) return linkRefusal("too-large");
  const hash = shareFragment(link);
  if (!hash)
    return linkRefusal(
      "corrupt",
      "The link has no #design= part: it is not a Composer design link, or was cut short.",
    );
  const decoded = await decodeShare(hash);
  if (!decoded.ok) return linkRefusal(decoded.reason);
  const { design, issues } = parseDesign(decoded.text);
  return design ? { ok: true, design } : { ok: false, issues };
}

async function load(
  { file, document, link }: DesignSource,
  access: DesignAccess,
): Promise<Loaded | Failure> {
  const given = [file, document, link].filter((item) => item !== undefined).length;
  if (given !== 1)
    return fail("", "Give `file`, `document` or `link`, one of them.", "Pass the design once.");
  if (link !== undefined) return readLink(link);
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
  if (names) return { ...result, commands: COMMANDS };
  return {
    ...result,
    commands: COMMANDS,
    templates: templateList(),
    links:
      "open_in_composer gives a link that opens the design in the Composer; a link a person copies back (Copy for agent) is read with read_design or start_design as `link`.",
  };
}

/** A node of the design and `depth` levels under it, with the revision an edit must name. */
export async function readDesign(
  input: DesignSource & { id?: string; depth?: number },
  access: DesignAccess,
) {
  const loaded = await load(input, access);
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
export async function editDesign(
  input: DesignSource & { commands: readonly unknown[]; base?: string },
  access: DesignAccess,
) {
  const loaded = await load(input, access);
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
 * A new design, blank, from a template or from a Composer link (the design a person copied for an
 * agent), in `locale`. With `file` it is written there, never over a file that exists; without,
 * the design file is the answer.
 */
export async function startDesign(
  input: { file?: string; template?: string; locale?: Language; name?: string; link?: string },
  access: DesignAccess,
) {
  const { file, template, locale, name, link } = input;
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
  let design: Design;
  let revision: string;
  if (link !== undefined) {
    if (template !== undefined || locale !== undefined)
      return fail(
        template === undefined ? "locale" : "template",
        "A design from a link is the one it carries: no template, its own language.",
        "Leave `template` and `locale` out, or `link`.",
      );
    const read = await readLink(link);
    if (!read.ok) return read;
    design = name ? { ...read.design, name } : read.design;
    revision = revisionOf(design.document);
  } else {
    const started = start({
      ...(template === undefined ? {} : { template }),
      ...(locale ? { locale } : {}),
      ...(name ? { name } : {}),
    });
    if (!started.ok) return { ok: false as const, issues: started.issues };
    ({ design, revision } = started);
  }
  if (file === undefined) return { ok: true as const, revision, document: designFile(design) };
  const path = resolve(file);
  writeFileSync(path, designJson(design));
  return { ok: true as const, revision, file: path };
}

/** Where `open_in_composer` points when neither the call nor `WEIUI_COMPOSER_URL` says. */
export const COMPOSER_URL = `${docsUrl}/composer`;

/**
 * A link that opens the design in the Composer, as an unsaved copy: the design rides in the
 * fragment, which the browser keeps to itself. `base` is the Composer page (a local docs server's
 * `http://localhost:3000/composer`); `COMPOSER_URL` by default.
 */
export async function openInComposer(
  input: DesignSource & { base?: string },
  access: DesignAccess,
  fallback: string = COMPOSER_URL,
) {
  let page: URL;
  try {
    page = new URL(input.base ?? fallback);
  } catch {
    page = new URL("invalid:");
  }
  if (page.protocol !== "https:" && page.protocol !== "http:")
    return fail(
      "base",
      `${input.base ?? fallback} is not a web address.`,
      `Give the Composer page, as ${COMPOSER_URL} or http://localhost:3000/composer.`,
    );
  page.hash = "";
  const loaded = await load(input, access);
  if (!loaded.ok) return loaded;
  if (!loaded.design) return missing(input.file);
  const { design } = loaded;
  const text = designJson(design);
  const revision = revisionOf(design.document);
  const tooLarge = (message: string, bytes?: number) => ({
    ok: false as const,
    revision,
    reason: "too-large" as const,
    ...(bytes === undefined ? {} : { bytes }),
    issues: [
      {
        code: "invalid-document" as const,
        path: input.file === undefined ? "document" : "file",
        message,
        hint: `Hand over the file instead: open ${page.href}, then the Design menu, Import file…${
          loaded.path ? `, and pick ${loaded.path}` : " (save the design as a .json file first)"
        }.`,
        severity: "error" as const,
      },
    ],
  });
  // The Composer reads a link's design as it reads a file's text: one it would refuse is not sent.
  const reread = parseDesign(text);
  if (!reread.design)
    return tooLarge(
      `The design does not fit a link: ${reread.issues[0]?.message ?? "the Composer refuses it."}`,
    );
  const hash = await encodeShare(text);
  const url = `${page.href}${hash}`;
  if (url.length > MAX_SHARE_CHARS)
    return tooLarge(
      `The link would be ${url.length} characters: past the ${MAX_SHARE_CHARS} a browser keeps.`,
      url.length,
    );
  const long = isLongLink(url);
  return {
    ok: true as const,
    url,
    bytes: url.length,
    compressed: hash.startsWith(`#${SHARE_KEY}=${SHARE_VERSION}.z.`),
    revision,
    note: `Open this link to see “${design.name}” in the WeiUI Composer, as an unsaved copy (save it there to keep it). The design is in the part after #, which the browser sends to no server.${
      long
        ? ` At ${url.length} characters (over ${LONG_LINK}) some chat apps cut it: paste it whole, or import the file instead.`
        : ""
    } To hand your changes back, use Design menu, Copy for agent, and paste what it copies.`,
  };
}

/**
 * The design as code for one runtime, or as its JSON. A runtime that lacks a node's component (a
 * React-only one, for Vue) is refused, naming each such node.
 */
export async function exportDesign(
  input: DesignSource & { target: DesignTarget },
  access: DesignAccess,
) {
  const loaded = await load(input, access);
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

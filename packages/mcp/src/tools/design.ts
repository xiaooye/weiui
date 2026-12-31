import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import {
  apply,
  COMMANDS,
  checkDesign,
  createDocument,
  type Design,
  type DesignDiagnostic,
  type DiagnosticsHandoff,
  type Document,
  decodeShare,
  describe,
  designFile,
  designJson,
  encodeShare,
  exportCode,
  exportIssues,
  exportJson,
  type HandoffRead,
  handoffDiagnostics,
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
import { canonicalJson, type GenDocumentInput } from "@weiui/genui";
import type { CompileOptions } from "@weiui/genui/compile";
import { findDiagnostic } from "../diagnostics-table.js";
import {
  checkView,
  describeView,
  editView,
  exportView,
  isView,
  readView,
  viewChanges,
} from "./view.js";
import { writeAtomic } from "./write-file.js";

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
/** Read as a view whatever it holds: an application's own screen (docs/design/views.md). */
export interface ViewSource extends DesignSource {
  view?: boolean;
}
export interface DesignAccess {
  /** Whether `file` may be read and written. Off for a server that is not on the writer's machine. */
  files: boolean;
}
export type DesignTarget = "react" | "vue" | "svelte" | "elements" | "json" | "view";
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

type Loaded = {
  ok: true;
  design: Design | undefined;
  bare?: boolean;
  path?: string;
  /** The accessibility diagnostics given with the design, read or not; none when none were. */
  diagnostics?: HandoffRead;
};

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

/**
 * The design a Composer link carries, checked as a design file, and the diagnostics Copy for
 * agent's text carries beside it (else the file's own). Reads nothing but the text.
 */
async function readLink(
  link: string,
): Promise<{ ok: true; design: Design; diagnostics?: HandoffRead } | Failure> {
  if (link.length > MAX_SHARE_CHARS) return linkRefusal("too-large");
  const hash = shareFragment(link);
  if (!hash)
    return linkRefusal(
      "corrupt",
      "The link has no #design= part: it is not a Composer design link, or was cut short.",
    );
  const decoded = await decodeShare(hash);
  if (!decoded.ok) return linkRefusal(decoded.reason);
  const { design, issues, diagnostics } = parseDesign(decoded.text);
  if (!design) return { ok: false, issues };
  const carried = handoffDiagnostics(link);
  const read = carried.ok || carried.reason !== "absent" ? carried : diagnostics;
  return { ok: true, design, ...(read ? { diagnostics: read } : {}) };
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
  const { design, bare, issues, diagnostics } = checkDesign(raw, { name: nameOf(file) });
  return design
    ? {
        ok: true,
        design,
        ...(bare ? { bare } : {}),
        ...(path ? { path } : {}),
        ...(diagnostics ? { diagnostics } : {}),
      }
    : { ok: false, issues };
}

/**
 * The diagnostics given with a design that still hold for `doc`: read, and of exactly its revision.
 * Whether diagnostics hold is the revision's to say, nothing else's.
 */
function holding(read: HandoffRead | undefined, doc: Document): DiagnosticsHandoff | undefined {
  return read?.ok && read.handoff.revision === revisionOf(doc) ? read.handoff : undefined;
}

/**
 * Writes a design file whole (`writeAtomic`), or refuses as any tool does: the file is left as it
 * was.
 */
async function save(path: string, text: string): Promise<{ ok: true } | Failure> {
  const result = await writeAtomic(path, text);
  if (result.ok) return result;
  const hint =
    result.code === "ENOENT"
      ? "Its folder does not exist: make it, or name a file in one that does."
      : ["EPERM", "EBUSY", "EACCES"].includes(result.code)
        ? "Another program holds the file or it may not be written: close it, or check its permissions, and try again."
        : "Check the path and try again.";
  return fail("file", `${path} was not written (${result.code}); it is as it was.`, hint);
}

const RECHECK =
  "open_in_composer, have the person use Copy for agent there (Design view), and read_design what they paste";
/**
 * For a design read from a file: the Composer's folder sync writes the new revision's diagnostics
 * back into it about a second after the file changes.
 */
const SYNCED = "; or, if the Composer syncs this file's folder, read_design again in ~1.5 s";
/** A diagnostic as answered: its docs a whole address, with the table's fix when it has one. */
type Reported = DesignDiagnostic & { fix?: string };

/**
 * The diagnostics given with a design, for `revision` (the document read): the list, only when it
 * is of exactly that revision, else `null` and a note that says why and what to do (`file`: the
 * design was read from a file).
 */
function reportDiagnostics(
  read: HandoffRead | undefined,
  revision: string,
  site: string,
  file: boolean,
): { diagnostics: Reported[] | null; note?: string } {
  const synced = file ? SYNCED : "";
  if (!read || (!read.ok && read.reason === "absent"))
    return {
      diagnostics: null,
      note: `No accessibility diagnostics: they exist only once the Composer draws the design. For them: ${RECHECK}${synced}.`,
    };
  if (!read.ok)
    return {
      diagnostics: null,
      note: `The accessibility diagnostics given were not read (${read.detail}). For them: ${RECHECK}.`,
    };
  const { handoff } = read;
  if (handoff.revision !== revision)
    return {
      diagnostics: null,
      note: `The accessibility diagnostics given are of revision ${handoff.revision}, not this one (${revision}), so they no longer hold. For current ones: ${RECHECK}${synced}.`,
    };
  if (!handoff.diagnostics)
    return {
      diagnostics: null,
      note: `The Composer did not check this design: it was not drawn. For its diagnostics: ${RECHECK}.`,
    };
  return {
    diagnostics: handoff.diagnostics.map((each) => {
      const fix = findDiagnostic(each.code)?.fix;
      return { ...each, docs: addressOf(each.docs, site), ...(fix ? { fix } : {}) };
    }),
  };
}

/** A path on the docs site as a whole address, on the site the Composer page is on. */
function addressOf(path: string, site: string): string {
  try {
    return new URL(path, site).href;
  } catch {
    return path;
  }
}

/** A design read from a bare document or made for a file is named after the file. */
const nameOf = (file: string | undefined) =>
  file === undefined ? "Untitled" : basename(file).replace(/\.json$/i, "") || "Untitled";
/** The design as written: a file stays in the form it was read in, with what diagnostics hold. */
const written = (design: Design, bare: boolean | undefined, diagnostics?: DiagnosticsHandoff) =>
  bare ? exportJson(design.document) : designJson(design, diagnostics);

const missing = (file: string | undefined) =>
  fail("file", `${file} does not exist.`, "edit_design makes it: send commands with no base.");

/**
 * The view given, checked; `undefined` when it is a design (or no document at all, which reading it
 * as a design says best).
 */
function loadView({ file, document, link, view }: ViewSource, access: DesignAccess) {
  if (link !== undefined || (file === undefined) === (document === undefined)) return undefined;
  let raw = document;
  let path: string | undefined;
  if (file !== undefined) {
    if (!access.files || !/\.json$/i.test(file)) return undefined;
    path = resolve(file);
    if (!existsSync(path)) return undefined;
    raw = readFileSync(path, "utf8");
  }
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  if (view !== true && !isView(raw)) return undefined;
  const checked = checkView(raw as GenDocumentInput);
  return checked.ok
    ? { ...checked, revision: revisionOf(checked.document as Document), path }
    : checked;
}

/** What may be written: components with their fields and children, and the commands. */
export function describeDesign(input: { components?: readonly string[]; view?: boolean }) {
  const names = input.components?.length ? input.components : undefined;
  if (input.view) return describeView(names);
  const result = describe(names);
  if (!result.ok) return result;
  if (names) return { ...result, commands: COMMANDS };
  return {
    ...result,
    commands: COMMANDS,
    templates: templateList(),
    views:
      "An application's own screen (its data, lists, conditions, actions, motion and every component) is a view: ask again with view: true.",
    links:
      "open_in_composer gives a link that opens the design in the Composer; a link a person copies back (Copy for agent) is read with read_design or start_design as `link`.",
  };
}

/**
 * A node of the design and `depth` levels under it, with the revision an edit must name, and the
 * accessibility diagnostics given with it when they are of that revision (`site`, the Composer
 * page `open_in_composer` links to, makes their docs whole addresses).
 */
export async function readDesign(
  input: ViewSource & { id?: string; depth?: number },
  access: DesignAccess,
  site: string = COMPOSER_URL,
) {
  const live = loadView(input, access);
  if (live) return live.ok ? readView(live.document, live.revision, input.id, input.depth) : live;
  const loaded = await load(input, access);
  if (!loaded.ok) return loaded;
  if (!loaded.design) return missing(input.file);
  const { name, theme, document } = loaded.design;
  const view = inspect(document, input.id, input.depth);
  if (!view.ok) return view;
  const report = reportDiagnostics(
    loaded.diagnostics,
    revisionOf(document),
    site,
    input.file !== undefined,
  );
  // Part of the design read: only the problems of the nodes answered, and how many it has in all.
  if (report.diagnostics && view.nodes.length < document.nodes.length) {
    const shown = new Set(view.nodes.map((node) => node.id));
    const total = report.diagnostics.length;
    report.diagnostics = report.diagnostics.filter((each) => shown.has(each.nodeId));
    return { ...view, name, ...(theme ? { theme } : {}), ...report, diagnosticsTotal: total };
  }
  return { ...view, name, ...(theme ? { theme } : {}), ...report };
}

/** Operations on a view, written back only when all of them applied. */
async function changeView(
  view: { document: GenDocumentInput; revision: string; path: string | undefined },
  { commands, base }: { commands: readonly unknown[]; base?: string },
) {
  if (base === undefined ? view.path !== undefined : base !== view.revision)
    return {
      ok: false as const,
      revision: view.revision,
      issues: [
        {
          code: "stale-revision" as const,
          path: "base",
          message: `The view is at revision ${view.revision}.`,
          hint: "Read it with read_design and pass its revision as base.",
          severity: "error" as const,
        },
      ],
    };
  const next = editView(view.document, commands);
  if (!next.ok) return { ...next, revision: view.revision };
  const revision = revisionOf(next.document as Document);
  const changes = viewChanges(view.document, next.document);
  const answer = {
    ok: true as const,
    revision,
    changes,
    ...(next.unchanged.length > 0
      ? {
          note: `Changed nothing, as the view says so already: ${next.unchanged.map((index) => `commands.${index}`).join(", ")}.`,
        }
      : {}),
  };
  if (view.path === undefined) return { ...answer, document: next.document };
  if (changes.length > 0) {
    const saved = await save(view.path, canonicalJson(next.document, true));
    if (!saved.ok) return saved;
  }
  return { ...answer, file: view.path };
}

/**
 * Commands applied all or nothing. A file is written back only when every command applied; a file
 * that does not exist starts as an empty design; a file that exists is changed only by a writer
 * that names the revision it read.
 */
export async function editDesign(
  input: ViewSource & { commands: readonly unknown[]; base?: string },
  access: DesignAccess,
) {
  const view = loadView(input, access);
  if (view) return view.ok ? changeView(view, input) : view;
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
  // A change makes another revision: the diagnostics given go with the design only when none was made.
  const kept = holding(loaded.diagnostics, next.document);
  if (!loaded.path)
    return {
      ok: true as const,
      revision,
      changes,
      document: loaded.bare ? next.document : designFile(next, kept),
    };
  if (changes.length || !loaded.design) {
    const saved = await save(loaded.path, written(next, loaded.bare, kept));
    if (!saved.ok) return saved;
  }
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
  let kept: DiagnosticsHandoff | undefined;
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
    kept = holding(read.diagnostics, design.document);
  } else {
    const started = start({
      ...(template === undefined ? {} : { template }),
      ...(locale ? { locale } : {}),
      ...(name ? { name } : {}),
    });
    if (!started.ok) return { ok: false as const, issues: started.issues };
    ({ design, revision } = started);
  }
  if (file === undefined)
    return { ok: true as const, revision, document: designFile(design, kept) };
  const path = resolve(file);
  const saved = await save(path, designJson(design, kept));
  if (!saved.ok) return saved;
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
  input: ViewSource & {
    target: DesignTarget;
    name?: string;
    runtime?: Exclude<DesignTarget, "json" | "view">;
    model?: CompileOptions["model"];
    blocks?: CompileOptions["blocks"];
  },
  access: DesignAccess,
) {
  // Any design is a view too: the compiler prints it for whichever runtime.
  const wanted = input.target === "view";
  const view = loadView(wanted ? { ...input, view: true } : input, access);
  if (view && !view.ok) return view;
  if (view && input.target === "json")
    return {
      ok: true as const,
      revision: view.revision,
      code: canonicalJson(view.document, true),
    };
  if (view || wanted) {
    let document: GenDocumentInput | undefined = view?.document;
    if (document === undefined) {
      const loaded = await load(input, access);
      if (!loaded.ok) return loaded;
      if (!loaded.design) return missing(input.file);
      document = loaded.design.document as unknown as GenDocumentInput;
    }
    const runtime =
      input.runtime ??
      (input.target === "view" || input.target === "json" ? "react" : input.target);
    return {
      revision: revisionOf(document as Document),
      ...exportView(document, {
        name: input.name ?? "View",
        runtime,
        ...(input.model ? { model: input.model } : {}),
        ...(input.blocks ? { blocks: input.blocks } : {}),
      }),
    };
  }
  const loaded = await load(input, access);
  if (!loaded.ok) return loaded;
  if (!loaded.design) return missing(input.file);
  const doc: Document = loaded.design.document;
  const revision = revisionOf(doc);
  if (input.target === "json") return { ok: true as const, revision, code: exportJson(doc) };
  if (input.target === "view") return missing(input.file);
  // A design's code is still: what moves is the compiler's to write.
  const moving = doc.nodes.find((node) => node.motion !== undefined);
  if (moving) return exportDesign({ ...input, target: "view", runtime: input.target }, access);
  const plan = renderPlan(doc);
  const issues = exportIssues(plan, input.target);
  if (issues.length) return { ok: false as const, revision, issues };
  return { ok: true as const, revision, code: exportCode(plan, input.target) };
}

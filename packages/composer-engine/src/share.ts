/*
 * A design in a link's fragment, which a browser never sends to a server: `#design=1.z.<data>`,
 * the design file deflated (`CompressionStream("deflate-raw")`) and written in base64url, or
 * `#design=1.b.<data>`, the file's UTF-8 in base64url where there is nothing to compress with. The
 * `1` is the codec's version. The Composer writes and opens these links; the MCP server makes one
 * for a design an agent wrote and reads one a person copied for an agent. Nothing here touches the
 * network, and nothing reads a global before it is called: a browser and Node 22 both have the
 * streams, `TextEncoder`, `btoa` and `atob`.
 */

export const SHARE_KEY = "design";
export const SHARE_VERSION = "1";
/** Past this many characters a whole link may be cut short by a chat app or a mail client. */
export const LONG_LINK = 2000;
/** What a link may unpack to: a design file is far smaller; this stops a deflate bomb. */
export const MAX_SHARE_BYTES = 4 * 1024 * 1024;
/**
 * The longest link that is read or made: about what Chromium keeps of an address. A longer one
 * would not open in a browser, and is not unpacked here either.
 */
export const MAX_SHARE_CHARS = 2 * 1024 * 1024;
/**
 * What a list of accessibility diagnostics handed on with a design may hold: 500 nodes (GenUI's
 * limit) with four checks each; one entry, Core's two sentences and the rest; the whole list.
 * Past any of them the list is not read.
 */
export const MAX_HANDED_DIAGNOSTICS = 2000;
export const MAX_DIAGNOSTIC_CHARS = 1000;
export const MAX_HANDOFF_CHARS = 1_000_000;

/** The streams to compress with; the platform's own when left out. */
export interface ShareStreams {
  CompressionStream?: typeof CompressionStream | undefined;
  DecompressionStream?: typeof DecompressionStream | undefined;
}
const native = (): ShareStreams => ({
  CompressionStream: globalThis.CompressionStream,
  DecompressionStream: globalThis.DecompressionStream,
});

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(text: string): Uint8Array | undefined {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return undefined;
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return undefined;
  }
}

class TooLarge extends RangeError {}

async function pipe(bytes: Uint8Array, stream: GenericTransformStream): Promise<Uint8Array> {
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  const reader = source.pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_SHARE_BYTES) {
      await reader.cancel();
      throw new TooLarge("too large");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

/** The fragment, `#` included, that carries `text`: compressed where the streams allow. */
export async function encodeShare(text: string, streams: ShareStreams = native()): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  if (streams.CompressionStream) {
    const packed = await pipe(bytes, new streams.CompressionStream("deflate-raw"));
    return `#${SHARE_KEY}=${SHARE_VERSION}.z.${toBase64Url(packed)}`;
  }
  return `#${SHARE_KEY}=${SHARE_VERSION}.b.${toBase64Url(bytes)}`;
}

/** Whether a fragment is meant to carry a design at all. */
export const isShare = (hash: string) => hash.startsWith(`#${SHARE_KEY}=`);

/**
 * The design fragment, `#` included, of a whole link (`https://…/composer#design=…`), of a
 * fragment, of the fragment without its `#`, or of a text that holds a link (the Composer's note
 * for an agent): up to the first white space. `undefined` when `link` carries none.
 */
export function shareFragment(link: string): string | undefined {
  const text = link.trim();
  const at = text.indexOf(`#${SHARE_KEY}=`);
  const hash = at >= 0 ? text.slice(at) : text.startsWith(`${SHARE_KEY}=`) ? `#${text}` : "";
  return hash.split(/\s/, 1)[0] || undefined;
}

/** One accessibility problem the Composer found on a node as drawn (Core's `inspect`). */
export interface DesignDiagnostic {
  readonly code: string;
  readonly nodeId: string;
  /** The component and its part as Core names them (`Button`, `root`). */
  readonly component: string;
  readonly part: string;
  /** Core's sentence pair: what is wrong, how to fix it. */
  readonly message: string;
  /** The code's entry on the docs site, a path on it (`/docs/diagnostics#wui103`). */
  readonly docs: string;
}
/**
 * The diagnostics of exactly one revision of a document: a list (empty: checked, nothing found),
 * or `null`, not checked. What Copy for agent writes on a line of its own, and what a design file
 * may hold as `diagnostics`.
 */
export interface DiagnosticsHandoff {
  readonly revision: string;
  readonly diagnostics: readonly DesignDiagnostic[] | null;
}
/**
 * Why no diagnostics were read: `absent`, none were given; `ambiguous`, the text has more than one
 * line that could be them; `corrupt`, not JSON; `shape`, JSON of another shape; `too-large`, past
 * `MAX_HANDOFF_CHARS`, `MAX_HANDED_DIAGNOSTICS` or `MAX_DIAGNOSTIC_CHARS`.
 */
export type HandoffFailure = "absent" | "ambiguous" | "corrupt" | "shape" | "too-large";
export type HandoffRead =
  { ok: true; handoff: DiagnosticsHandoff } | { ok: false; reason: HandoffFailure; detail: string };

const DIAGNOSTIC_KEYS = ["code", "nodeId", "component", "part", "message", "docs"] as const;
const refused = (reason: HandoffFailure, detail: string): HandoffRead => ({
  ok: false,
  reason,
  detail,
});

/**
 * `value` as diagnostics handed on with a design: `{ revision, diagnostics: [...] | null }`, each
 * entry's six fields text, its code `WUI` and digits, its docs a path on the site. Keys beyond
 * those are dropped. `undefined` is `absent`. Never throws.
 */
export function checkHandoff(value: unknown): HandoffRead {
  if (value === undefined) return refused("absent", "No diagnostics were given.");
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return refused("shape", "Diagnostics are { revision, diagnostics }.");
  const { revision, diagnostics } = value as Record<string, unknown>;
  if (typeof revision !== "string" || !/^[0-9a-f]{16}$/.test(revision))
    return refused("shape", "revision is a document's revision: 16 hexadecimal digits.");
  if (diagnostics === null) return { ok: true, handoff: { revision, diagnostics: null } };
  if (!Array.isArray(diagnostics))
    return refused("shape", "diagnostics is a list, or null when nothing was checked.");
  if (diagnostics.length > MAX_HANDED_DIAGNOSTICS)
    return refused("too-large", `More than ${MAX_HANDED_DIAGNOSTICS} diagnostics.`);
  const list: DesignDiagnostic[] = [];
  for (const [index, item] of diagnostics.entries()) {
    const at = `diagnostics[${index}]`;
    if (typeof item !== "object" || item === null || Array.isArray(item))
      return refused("shape", `${at} is not an object.`);
    const entry = item as Record<string, unknown>;
    const missing = DIAGNOSTIC_KEYS.find(
      (key) => typeof entry[key] !== "string" || !(entry[key] as string).trim(),
    );
    if (missing) return refused("shape", `${at}.${missing} is not text.`);
    const read = Object.fromEntries(
      DIAGNOSTIC_KEYS.map((key) => [key, entry[key]]),
    ) as unknown as DesignDiagnostic;
    if (JSON.stringify(read).length > MAX_DIAGNOSTIC_CHARS)
      return refused("too-large", `${at} is longer than ${MAX_DIAGNOSTIC_CHARS} characters.`);
    if (!/^WUI\d+$/.test(read.code)) return refused("shape", `${at}.code is not a WUI code.`);
    if (!/^\/(?!\/)[^\s\\]*$/.test(read.docs))
      return refused("shape", `${at}.docs is not a path on the docs site.`);
    list.push(read);
  }
  return { ok: true, handoff: { revision, diagnostics: list } };
}

/**
 * The diagnostics in Copy for agent's text: its one line that is a JSON object with a `revision`
 * (`{"revision":"…","diagnostics":[…]}`), checked by `checkHandoff`. A bare link, or a text whose
 * line was removed, is `absent`; one edited past reading says why. Never throws.
 */
export function handoffDiagnostics(text: string): HandoffRead {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("{") && line.includes('"revision"'));
  const [line] = lines;
  if (line === undefined) return refused("absent", "The text has no line of diagnostics.");
  if (lines.length > 1)
    return refused("ambiguous", "The text has more than one line that could be diagnostics.");
  if (line.length > MAX_HANDOFF_CHARS)
    return refused("too-large", `The diagnostics are longer than ${MAX_HANDOFF_CHARS} characters.`);
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return refused("corrupt", "The line of diagnostics is not JSON: edited or cut short.");
  }
  return checkHandoff(value);
}

/**
 * Why a link cannot be read: `version`, written by a newer codec; `unsupported`, compressed and
 * there is nothing to decompress with; `corrupt`, not a design link or damaged; `too-large`, longer
 * than `MAX_SHARE_CHARS` or unpacking past `MAX_SHARE_BYTES`.
 */
export type ShareFailure = "version" | "unsupported" | "corrupt" | "too-large";
export type ShareDecoded = { ok: true; text: string } | { ok: false; reason: ShareFailure };

/** The text a fragment carries, or why it cannot be read. Never throws. */
export async function decodeShare(
  hash: string,
  streams: ShareStreams = native(),
): Promise<ShareDecoded> {
  if (hash.length > MAX_SHARE_CHARS) return { ok: false, reason: "too-large" };
  const match = /^#design=([^.]*)\.([zb])\.(.*)$/s.exec(hash);
  if (!match) return { ok: false, reason: "corrupt" };
  const [, version, kind, data = ""] = match;
  if (version !== SHARE_VERSION) return { ok: false, reason: "version" };
  const bytes = fromBase64Url(data);
  if (!bytes) return { ok: false, reason: "corrupt" };
  try {
    let raw = bytes;
    if (kind === "z") {
      if (!streams.DecompressionStream) return { ok: false, reason: "unsupported" };
      raw = await pipe(bytes, new streams.DecompressionStream("deflate-raw"));
    }
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(raw) };
  } catch (error) {
    return { ok: false, reason: error instanceof TooLarge ? "too-large" : "corrupt" };
  }
}

/** Whether a whole link is long enough that some apps may cut it. */
export const isLongLink = (url: string) => url.length > LONG_LINK;

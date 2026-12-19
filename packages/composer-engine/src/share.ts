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

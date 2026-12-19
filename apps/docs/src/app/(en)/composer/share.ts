/*
 * A design in a link's fragment, which a browser never sends to a server: `#design=1.z.<data>`,
 * the design file deflated (`CompressionStream("deflate-raw")`) and written in base64url, or
 * `#design=1.b.<data>`, the file's UTF-8 in base64url where the browser cannot compress. The `1`
 * is the codec's version. Nothing here touches the network.
 */

export const SHARE_KEY = "design";
const VERSION = "1";
/** Past this many characters a whole link may be cut short by a chat app or a mail client. */
export const LONG_LINK = 2000;
/** What a link may unpack to: a design file is far smaller; this stops a deflate bomb. */
const MAX_BYTES = 4 * 1024 * 1024;

type Streams = {
  CompressionStream?: typeof CompressionStream | undefined;
  DecompressionStream?: typeof DecompressionStream | undefined;
};
const native = (): Streams => ({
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
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new RangeError("too large");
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

/** The fragment, `#` included, that carries `text`. */
export async function encodeShare(text: string, streams: Streams = native()): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  if (streams.CompressionStream) {
    const packed = await pipe(bytes, new streams.CompressionStream("deflate-raw"));
    return `#${SHARE_KEY}=${VERSION}.z.${toBase64Url(packed)}`;
  }
  return `#${SHARE_KEY}=${VERSION}.b.${toBase64Url(bytes)}`;
}

/** Whether a fragment is meant to carry a design at all. */
export const isShare = (hash: string) => hash.startsWith(`#${SHARE_KEY}=`);

export type Decoded =
  { ok: true; text: string } | { ok: false; reason: "version" | "unsupported" | "corrupt" };

/** The text a fragment carries, or why it cannot be read. Never throws. */
export async function decodeShare(hash: string, streams: Streams = native()): Promise<Decoded> {
  const match = /^#design=([^.]*)\.([zb])\.(.*)$/s.exec(hash);
  if (!match) return { ok: false, reason: "corrupt" };
  const [, version, kind, data = ""] = match;
  if (version !== VERSION) return { ok: false, reason: "version" };
  const bytes = fromBase64Url(data);
  if (!bytes) return { ok: false, reason: "corrupt" };
  try {
    let raw = bytes;
    if (kind === "z") {
      if (!streams.DecompressionStream) return { ok: false, reason: "unsupported" };
      raw = await pipe(bytes, new streams.DecompressionStream("deflate-raw"));
    }
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(raw) };
  } catch {
    return { ok: false, reason: "corrupt" };
  }
}

/** Whether a whole link is long enough that some apps may cut it. */
export const isLong = (url: string) => url.length > LONG_LINK;

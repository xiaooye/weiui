import { describe, expect, it } from "vitest";
import { createDocument } from "../document.js";
import { designJson } from "../file.js";
import {
  decodeShare,
  encodeShare,
  isLongLink,
  isShare,
  LONG_LINK,
  MAX_SHARE_BYTES,
  MAX_SHARE_CHARS,
  shareFragment,
} from "../share.js";

const text = designJson({ name: "Digest · 摘要", document: createDocument("zh") });
const none = { CompressionStream: undefined, DecompressionStream: undefined };

/** `size` zero bytes deflated as the codec does, written in base64url. */
async function deflated(size: number): Promise<string> {
  const stream = new Blob([new Uint8Array(size)])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const packed = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = "";
  for (const byte of packed) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("share link codec", () => {
  it("round-trips through deflate-raw where there is a CompressionStream", async () => {
    const hash = await encodeShare(text);
    expect(hash).toMatch(/^#design=1\.z\.[A-Za-z0-9_-]+$/);
    expect(hash.length).toBeLessThan(text.length);
    expect(await decodeShare(hash)).toEqual({ ok: true, text });
  });

  it("round-trips as plain base64url where there is none", async () => {
    const hash = await encodeShare(text, none);
    expect(hash).toMatch(/^#design=1\.b\.[A-Za-z0-9_-]+$/);
    expect(await decodeShare(hash, none)).toEqual({ ok: true, text });
    expect(await decodeShare(hash)).toEqual({ ok: true, text });
  });

  it("reads a link written before the codec moved, byte for byte", async () => {
    // `{"a":1}` in base64url, as the Composer has always written it.
    expect(await decodeShare("#design=1.b.eyJhIjoxfQ")).toEqual({ ok: true, text: '{"a":1}' });
  });

  it("says a compressed link cannot be read without a DecompressionStream", async () => {
    expect(await decodeShare(await encodeShare(text), none)).toEqual({
      ok: false,
      reason: "unsupported",
    });
  });

  it.each([
    ["#design=1.z.!!!", "corrupt"],
    ["#design=1.z.AAAA", "corrupt"],
    ["#design=1.b.__8", "corrupt"],
    ["#design=2.z.AAAA", "version"],
    ["#design=", "corrupt"],
    ["#other", "corrupt"],
  ])("refuses %s as %s, without throwing", async (hash, reason) => {
    expect(await decodeShare(hash)).toEqual({ ok: false, reason });
  });

  it("stops a link that unpacks past the limit: a deflate bomb", async () => {
    const bomb = `#design=1.z.${await deflated(MAX_SHARE_BYTES + 1)}`;
    expect(bomb.length).toBeLessThan(LONG_LINK * 4);
    expect(await decodeShare(bomb)).toEqual({ ok: false, reason: "too-large" });
  });

  it("does not read a link longer than a browser keeps", async () => {
    expect(await decodeShare(`#design=1.b.${"A".repeat(MAX_SHARE_CHARS)}`)).toEqual({
      ok: false,
      reason: "too-large",
    });
  });

  it("finds the fragment in a whole link, a fragment, or one without its #", () => {
    const hash = "#design=1.b.eyJhIjoxfQ";
    expect(shareFragment(`https://ui.wei-dev.com/composer${hash}`)).toBe(hash);
    expect(shareFragment(`  http://localhost:3000/zh/composer?x=1${hash}\n`)).toBe(hash);
    expect(shareFragment(hash)).toBe(hash);
    expect(shareFragment(hash.slice(1))).toBe(hash);
    expect(shareFragment(`A design, “x”. Read it with read_design:\nhttps://a.b/c${hash}\n`)).toBe(
      hash,
    );
    expect(shareFragment("https://ui.wei-dev.com/composer")).toBeUndefined();
    expect(shareFragment("https://ui.wei-dev.com/composer#main")).toBeUndefined();
  });

  it("knows a design fragment from any other, and a long link", () => {
    expect(isShare("#design=1.b.e30")).toBe(true);
    expect(isShare("#main-content")).toBe(false);
    expect(isLongLink("x".repeat(LONG_LINK))).toBe(false);
    expect(isLongLink("x".repeat(LONG_LINK + 1))).toBe(true);
  });
});

import { createDocument, designJson } from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare, isLong, isShare, LONG_LINK } from "../share";

const text = designJson({ name: "Digest · 摘要", document: createDocument("zh") });
const none = { CompressionStream: undefined, DecompressionStream: undefined };

describe("share link codec", () => {
  it("round-trips through deflate-raw where the browser compresses", async () => {
    const hash = await encodeShare(text);
    expect(hash.startsWith("#design=1.z.")).toBe(true);
    expect(hash).toMatch(/^#design=1\.z\.[A-Za-z0-9_-]+$/);
    expect(hash.length).toBeLessThan(text.length);
    expect(await decodeShare(hash)).toEqual({ ok: true, text });
  });

  it("round-trips as plain base64url where it does not", async () => {
    const hash = await encodeShare(text, none);
    expect(hash).toMatch(/^#design=1\.b\.[A-Za-z0-9_-]+$/);
    expect(await decodeShare(hash, none)).toEqual({ ok: true, text });
    // A compressing browser opens a plain link too.
    expect(await decodeShare(hash)).toEqual({ ok: true, text });
  });

  it("says a compressed link cannot be opened without DecompressionStream", async () => {
    const hash = await encodeShare(text);
    expect(await decodeShare(hash, none)).toEqual({ ok: false, reason: "unsupported" });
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

  it("knows a design fragment from any other", () => {
    expect(isShare("#design=1.b.e30")).toBe(true);
    expect(isShare("#main-content")).toBe(false);
  });

  it("calls a link long past the threshold", () => {
    expect(isLong("x".repeat(LONG_LINK))).toBe(false);
    expect(isLong("x".repeat(LONG_LINK + 1))).toBe(true);
  });
});

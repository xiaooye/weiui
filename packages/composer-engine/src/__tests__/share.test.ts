import { describe, expect, it } from "vitest";
import { createDocument } from "../document.js";
import { designJson } from "../file.js";
import {
  checkHandoff,
  decodeShare,
  encodeShare,
  handoffDiagnostics,
  isLongLink,
  isShare,
  LONG_LINK,
  MAX_DIAGNOSTIC_CHARS,
  MAX_HANDED_DIAGNOSTICS,
  MAX_HANDOFF_CHARS,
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

describe("diagnostics handed on with a design", () => {
  const revision = "3f2a00c1b2d4e5f6";
  const entry = {
    code: "WUI103",
    nodeId: "close",
    component: "Button",
    part: "root",
    message: "The button has no accessible name. Give it text or a label.",
    docs: "/docs/diagnostics#wui103",
  };
  const line = (value: unknown) => JSON.stringify(value);
  /** Copy for agent's text as the Composer writes it (its English note), around `json`. */
  const copied = (json: string) =>
    `A WeiUI Composer design, “Digest”, revision ${revision}. Its accessibility diagnostics as drawn (WeiUI Core's inspect; an empty list: checked, nothing found; null: not checked), as JSON:\n${json}\nRead it with the WeiUI MCP tool read_design, passing the link below as \`link\`. The design is inside the link itself:\nhttps://ui.wei-dev.com/composer#design=1.z.AAAA`;

  it("reads the line Copy for agent writes: a list, an empty list, or null", () => {
    expect(handoffDiagnostics(copied(line({ revision, diagnostics: [entry] })))).toEqual({
      ok: true,
      handoff: { revision, diagnostics: [entry] },
    });
    expect(handoffDiagnostics(copied(line({ revision, diagnostics: [] })))).toEqual({
      ok: true,
      handoff: { revision, diagnostics: [] },
    });
    expect(
      handoffDiagnostics(copied(line({ revision, diagnostics: null })).replace(/\n/g, "\r\n")),
    ).toEqual({ ok: true, handoff: { revision, diagnostics: null } });
  });

  it("keeps the six fields of an entry and drops any other key", () => {
    const read = checkHandoff({ revision, diagnostics: [{ ...entry, extra: 1 }], more: true });
    expect(read).toEqual({ ok: true, handoff: { revision, diagnostics: [entry] } });
  });

  it("is absent for a bare link, a text whose line was removed, or nothing", () => {
    for (const given of [
      "https://ui.wei-dev.com/composer#design=1.z.AAAA",
      copied("").replace(/\n\n/, "\n"),
      "",
    ])
      expect(handoffDiagnostics(given)).toMatchObject({ ok: false, reason: "absent" });
    expect(checkHandoff(undefined)).toMatchObject({ ok: false, reason: "absent" });
  });

  it("says why, and never throws, for an edited or damaged line", () => {
    const cases: [string, string][] = [
      [`{"revision":"${revision}","diagnostics":[`, "corrupt"],
      [line({ revision, diagnostics: "none" }), "shape"],
      [line({ revision, diagnostics: {} }), "shape"],
      [line({ revision: "abc", diagnostics: [] }), "shape"],
      [line({ revision: 7, diagnostics: [] }), "shape"],
      [line({ revision, diagnostics: [{ ...entry, code: "A11Y1" }] }), "shape"],
      [line({ revision, diagnostics: [{ ...entry, code: "WUI" }] }), "shape"],
      [line({ revision, diagnostics: [{ ...entry, nodeId: undefined }] }), "shape"],
      [line({ revision, diagnostics: [{ ...entry, part: 3 }] }), "shape"],
      [line({ revision, diagnostics: [{ ...entry, docs: "https://evil.example/x" }] }), "shape"],
      [line({ revision, diagnostics: [{ ...entry, docs: "//evil.example/x" }] }), "shape"],
      [line({ revision, diagnostics: ["WUI103"] }), "shape"],
      [
        `${line({ revision, diagnostics: [] })}\n${line({ revision, diagnostics: [] })}`,
        "ambiguous",
      ],
    ];
    for (const [json, reason] of cases) {
      const read = handoffDiagnostics(copied(json));
      expect(read, json).toMatchObject({ ok: false, reason });
      expect(read.ok ? "" : read.detail, json).not.toBe("");
    }
    for (const value of [null, [], "x", 3])
      expect(checkHandoff(value)).toMatchObject({ ok: false, reason: "shape" });
  });

  it("refuses too many entries, one too long, or a line past its limit", () => {
    const many = Array.from({ length: MAX_HANDED_DIAGNOSTICS + 1 }, () => entry);
    expect(checkHandoff({ revision, diagnostics: many })).toMatchObject({ reason: "too-large" });
    const long = { ...entry, message: "x".repeat(MAX_DIAGNOSTIC_CHARS) };
    expect(checkHandoff({ revision, diagnostics: [long] })).toMatchObject({ reason: "too-large" });
    const huge = `{"revision":"${revision}","diagnostics":[],"pad":"${"x".repeat(MAX_HANDOFF_CHARS)}"}`;
    expect(handoffDiagnostics(copied(huge))).toMatchObject({ reason: "too-large" });
  });
});

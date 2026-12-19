import {
  createDocument,
  decodeShare as decodeLink,
  designJson,
  parseDesign,
  revisionOf,
  shareFragment,
} from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import { messagesOf } from "../../../../i18n";
import { handoffOf } from "../diagnostics-model";
import { agentHandoff, decodeShare, encodeShare, isLong, isShare, LONG_LINK } from "../share";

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

describe("copy for agent", () => {
  const design = { name: "Digest · 摘要", document: createDocument("zh") };
  const page = "https://ui.wei-dev.com/composer";

  it.each(["en", "zh"] as const)(
    "copies, in %s, the link with the design's name, its revision and the tool that reads it",
    async (locale) => {
      const diagnostics = handoffOf(revisionOf(design.document), []);
      const { url, text } = await agentHandoff(
        design,
        page,
        messagesOf(locale).composer.files.agentText,
        diagnostics,
      );
      // The diagnostics ride on a line of their own, as JSON, with the revision they are of.
      const line = text.split("\n").find((each) => each.startsWith('{"revision"'));
      expect(line && JSON.parse(line)).toEqual({
        revision: revisionOf(design.document),
        diagnostics: [],
      });
      expect(url).toMatch(/^https:\/\/ui\.wei-dev\.com\/composer#design=1\.z\./);
      expect(text).toContain("WeiUI Composer");
      expect(text).toContain(design.name);
      expect(text).toContain(revisionOf(design.document));
      expect(text).toContain("read_design");
      expect(text.trimEnd().endsWith(url)).toBe(true);
      // The agent's server finds the link in the whole note and reads the same design.
      const decoded = await decodeLink(shareFragment(text) ?? "");
      expect(decoded).toEqual({ ok: true, text: designJson(design) });
      const read = parseDesign(decoded.ok ? decoded.text : "");
      expect(read.design && revisionOf(read.design.document)).toBe(revisionOf(design.document));
    },
  );

  it("opens a link that unpacks too far as a broken one, as before", async () => {
    const zeros = new ReadableStream<BufferSource>({
      start(controller) {
        controller.enqueue(new Uint8Array(4 * 1024 * 1024 + 1));
        controller.close();
      },
    });
    const bomb = zeros.pipeThrough(new CompressionStream("deflate-raw"));
    const packed = new Uint8Array(await new Response(bomb).arrayBuffer());
    const data = btoa(String.fromCharCode(...packed))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    expect(await decodeShare(`#design=1.z.${data}`)).toEqual({ ok: false, reason: "corrupt" });
  });
});

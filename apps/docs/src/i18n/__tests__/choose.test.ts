import { describe, expect, it } from "vitest";
import { chooseLocaleHref, localeChoice } from "../choose";

const answer = (query: string, origin = "https://ui.example") =>
  localeChoice(new URL(`${origin}/locale${query}`));

describe("choosing a language by hand", () => {
  it("links to the route with the page the visitor is on", () => {
    expect(chooseLocaleHref("/docs/tokens?tab=a", "zh")).toBe(
      "/locale?to=zh&from=%2Fdocs%2Ftokens%3Ftab%3Da",
    );
  });

  it("remembers the language and returns to the same page in it", () => {
    const zh = answer("?to=zh&from=%2Fdocs%2Ftokens%3Ftab%3Da");
    expect(zh.location).toBe("/zh/docs/tokens?tab=a");
    expect(zh.cookie).toBe(
      "wui-locale=zh; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly; Secure",
    );
    const en = answer("?to=en&from=%2Fzh%2Fdocs%2Ftokens");
    expect(en.location).toBe("/docs/tokens");
    expect(en.cookie).toContain("wui-locale=en;");
    expect(answer("?to=en&from=%2Fzh").location).toBe("/");
    expect(answer("?to=zh&from=%2F").location).toBe("/zh");
  });

  it("leaves a page that exists in one language where it is", () => {
    expect(answer("?to=zh&from=%2Fllms.txt").location).toBe("/llms.txt");
  });

  it("takes a tool with a language prefix there, its query kept", () => {
    expect(answer("?to=zh&from=%2Fplayground%3Fcomponent%3DDialog").location).toBe(
      "/zh/playground?component=Dialog",
    );
    expect(answer("?to=en&from=%2Fzh%2Fcomposer").location).toBe("/composer");
  });

  it("does not mark the cookie Secure on plain HTTP, where a browser would drop it", () => {
    expect(answer("?to=zh&from=%2F", "http://localhost:4670").cookie).not.toContain("Secure");
  });

  it("sets nothing for a language the site does not have", () => {
    expect(answer("?to=fr&from=%2Fdocs")).toEqual({ location: "/docs" });
    expect(answer("")).toEqual({ location: "/" });
  });

  it("never redirects off the site", () => {
    for (const from of [
      "//evil.example",
      "/\\evil.example",
      "https://evil.example",
      "docs",
      "/a\r\nx: y",
    ])
      expect(answer(`?to=zh&from=${encodeURIComponent(from)}`).location).toBe("/zh");
  });
});

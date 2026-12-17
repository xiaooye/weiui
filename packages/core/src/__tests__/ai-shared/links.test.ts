import { describe, expect, it } from "vitest";
import { checkLink, LINK_REL, linkAttributes } from "../../ai";

describe("checkLink", () => {
  it("passes http, https and mailto links, written back by the URL parser", () => {
    expect(checkLink("https://example.com/a b")).toEqual({
      href: "https://example.com/a%20b",
      protocol: "https:",
      host: "example.com",
      external: true,
    });
    expect(checkLink("http://example.com")?.href).toBe("http://example.com/");
    expect(checkLink("mailto:someone@example.com")).toEqual({
      href: "mailto:someone@example.com",
      protocol: "mailto:",
      host: "",
      external: false,
    });
  });

  it.each([
    ["script", "javascript:alert(1)"],
    ["script in capitals", "JAVASCRIPT:alert(1)"],
    ["script behind spaces and a tab", " java\tscript:alert(1)"],
    ["script behind a newline", "java\nscript:alert(document.cookie)"],
    ["an HTML data URL", "data:text/html,<script>alert(1)</script>"],
    ["an image data URL", "data:image/png;base64,AAAA"],
    ["vbscript", "vbscript:msgbox(1)"],
    ["a local file", "file:///etc/passwd"],
    ["a relative path", "/admin"],
    ["a path without a slash", "admin/delete"],
    ["a protocol-relative URL", "//evil.example"],
    ["a fragment", "#top"],
    ["a user name and password", "https://user:secret@example.com/"],
    ["a user name", "https://attacker@example.com/"],
    ["an empty string", ""],
    ["a host with a space", "https://exa mple.com"],
  ])("renders %s as text", (_, raw) => {
    expect(checkLink(raw)).toBeUndefined();
  });

  it("shows a look-alike host as punycode", () => {
    // The first letter is Cyrillic.
    expect(checkLink("https://аpple.com/login")?.host).toBe("xn--pple-43d.com");
  });

  it("allows only the policy's protocols, case aside", () => {
    expect(checkLink("http://example.com", { allowedProtocols: ["https:"] })).toBeUndefined();
    expect(checkLink("https://example.com", { allowedProtocols: ["HTTPS:"] })?.host).toBe(
      "example.com",
    );
    expect(checkLink("ftp://example.com/f", { allowedProtocols: ["ftp:"] })?.external).toBe(false);
    expect(checkLink("javascript:void(0)", { allowedProtocols: [] })).toBeUndefined();
  });
});

describe("linkAttributes", () => {
  it("gives href, the untrusted rel, and a new tab for a page", () => {
    const link = checkLink("https://example.com");
    if (link === undefined) throw new Error("expected a link");
    expect(linkAttributes(link)).toEqual({
      href: "https://example.com/",
      rel: LINK_REL,
      target: "_blank",
    });
    expect(linkAttributes(link, "_self")).toEqual({ href: "https://example.com/", rel: LINK_REL });
    expect(LINK_REL).toBe("noopener noreferrer nofollow ugc");
  });

  it("opens no tab for a mailto link", () => {
    const link = checkLink("mailto:a@example.com");
    if (link === undefined) throw new Error("expected a link");
    expect(linkAttributes(link, "_blank")).not.toHaveProperty("target");
  });
});

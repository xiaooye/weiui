import { describe, expect, it } from "vitest";
import { renderRobots } from "../robots";

const SITE = "https://docs.example";

describe("renderRobots", () => {
  it("allows every crawler and names the sitemap", () => {
    expect(renderRobots(SITE, {})).toBe(
      "User-agent: *\nAllow: /\n\nSitemap: https://docs.example/sitemap.xml\n",
    );
  });

  it("writes the declared content signals on one line, inside the group they apply to", () => {
    const text = renderRobots(SITE, { search: "yes", "ai-input": "yes", "ai-train": "no" });
    expect(text.split("\n").slice(0, 3)).toEqual([
      "User-agent: *",
      "Content-Signal: search=yes, ai-input=yes, ai-train=no",
      "Allow: /",
    ]);
  });

  it("says nothing about a use that is not declared", () => {
    const text = renderRobots(SITE, { search: "yes" });
    expect(text).toContain("Content-Signal: search=yes\n");
    expect(text).not.toContain("ai-");
  });

  it("names each AI crawler in the same group, so the signals and rules apply to it", () => {
    const text = renderRobots(SITE, { search: "yes" }, ["GPTBot", "ClaudeBot"]);
    expect(text.split("\n").slice(0, 5)).toEqual([
      "User-agent: *",
      "User-agent: GPTBot",
      "User-agent: ClaudeBot",
      "Content-Signal: search=yes",
      "Allow: /",
    ]);
  });
});

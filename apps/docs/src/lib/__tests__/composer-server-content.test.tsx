// The Composer page is a client tool that reads the address's query, so the server cannot render
// it. What the server sends instead is its title and what it is for, in the tool's own frame: a
// reader that runs no script still learns what the page is. (The prerendered HTML itself can only
// be checked after `next build`.)
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  COMPOSER_DESCRIPTION,
  COMPOSER_TITLE,
  ComposerIntro,
} from "../../app/(en)/composer/ComposerIntro";

const dir = join(import.meta.dirname, "../../app/(en)/composer");

describe("Composer page without JavaScript", () => {
  it("the intro renders its title as the page's h1, with the description", () => {
    const html = renderToString(<ComposerIntro />);
    expect(html).toMatch(/<h1[^>]*>Component Composer<\/h1>/);
    expect(html).toContain(COMPOSER_DESCRIPTION);
    expect(COMPOSER_TITLE).toBe("Component Composer");
  });

  it("the page is a server component and the tool is the client one", () => {
    expect(readFileSync(join(dir, "page.tsx"), "utf8")).not.toMatch(/^"use client"/);
    expect(readFileSync(join(dir, "ComposerApp.tsx"), "utf8")).toMatch(/^"use client"/);
  });

  it("the page hands the tool the server's placeholder, and the tool shows the same intro", () => {
    expect(readFileSync(join(dir, "page.tsx"), "utf8")).toContain(
      "fallback={<ComposerShellPlaceholder />}",
    );
    expect(readFileSync(join(dir, "ComposerApp.tsx"), "utf8")).toContain(
      "<ComposerIntro zh={zh} playground={solo} />",
    );
  });

  it("the playground's page sends its own intro: its title and description, in each language", () => {
    const playground = join(dir, "../playground/page.tsx");
    expect(readFileSync(playground, "utf8")).not.toMatch(/^"use client"/);
    expect(readFileSync(playground, "utf8")).toContain(
      "fallback={<ComposerShellPlaceholder playground />}",
    );
    const html = renderToString(<ComposerIntro playground />);
    expect(html).toMatch(/<h1[^>]*>Component Playground<\/h1>/);
    expect(renderToString(<ComposerIntro zh playground />)).toMatch(/<h1[^>]*>组件演练场<\/h1>/);
  });
});

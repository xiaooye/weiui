import { describe, expect, it } from "vitest";
import { packageName } from "../../package-name";
import { runAdd } from "../add";

describe("weiui add", () => {
  it("prints the import, the stylesheet import and the docs example as a component", () => {
    const out = runAdd("button");
    expect(out).toContain(`import "${packageName}/css";`);
    expect(out).toContain(`import { Button } from "${packageName}/react";`);
    expect(out).toContain("export function ButtonExample() {");
    expect(out).toContain('<Button variant="solid">Solid</Button>');
    expect(out).not.toContain("@weiui/");
  });

  it("keeps an example's own imports and hook calls", () => {
    const out = runAdd("Select");
    expect(out).toContain('import { useState } from "react";');
    expect(out.match(new RegExp(`from "${packageName}/react"`, "g"))).toHaveLength(1);
    expect(out).toMatch(/export function SelectExample\(\) \{\n {2}const \[lang, setLang\]/);
  });

  it("prints the other runtimes' import", () => {
    expect(runAdd("Button", { framework: "vue" })).toContain(
      `import { Button } from "${packageName}/vue";`,
    );
    expect(runAdd("Button", { framework: "elements" })).toContain("defineButton();");
    // A component with no behavior is an element too.
    expect(runAdd("Badge", { framework: "elements" })).toContain("defineBadge();");
  });

  it("names the nearest component for an unknown one, and refuses one a runtime lacks", () => {
    expect(() => runAdd("Buton")).toThrow(/Did you mean Button\?/);
    expect(() => runAdd("DoesNotExist")).toThrow(/Unknown component/);
    expect(() => runAdd("Editor", { framework: "vue" })).toThrow(/not available for vue/);
  });
});

import { describe, expect, it } from "vitest";
import { packageName } from "../package-name.js";
import type { RegistryComponentSchema } from "../registry-loader.js";
import { getComponent } from "../tools/get-component.js";

/** The registry as published: its import lines name the public package. */
const react = `${packageName}/react`;

const buttonRecord: RegistryComponentSchema = {
  name: "Button",
  category: "form",
  description: "Triggers an action.",
  importPath: react,
  subpathImport: null,
  dependencies: [react],
  props: [
    {
      name: "variant",
      type: "'solid' | 'outline'",
      default: "'solid'",
      description: "Visual treatment.",
    },
  ],
  compound: [],
  examples: [{ label: "Basic", code: "<Button>Go</Button>" }],
  accessibility: ["Minimum 44x44px touch target"],
  docs: "/docs/components/button",
};

const dialogRecord: RegistryComponentSchema = {
  name: "Dialog",
  category: "overlay",
  description: "A modal overlay.",
  importPath: react,
  subpathImport: null,
  dependencies: [],
  props: [{ name: "modal", type: "boolean", description: "" }],
  compound: ["DialogContent", "DialogTitle"],
  examples: [
    {
      label: "Basic",
      code: `import { Dialog } from "${react}";\n\n<Dialog><DialogContent /></Dialog>`,
    },
  ],
  accessibility: ["Escape closes dialog"],
  docs: "/docs/components/overlays#dialog",
};

const records: Record<string, RegistryComponentSchema> = {
  Button: buttonRecord,
  Dialog: dialogRecord,
};
const loadComponent = async (name: string) => {
  const record = records[name];
  if (record) return record;
  throw new Error(`Unknown component: ${name}`);
};

describe("getComponent tool", () => {
  it("describes a component without a controller from its registry record", async () => {
    const text = await getComponent({ loadComponent }, { name: "Button" });
    expect(text).toMatch(/^# Button\nTriggers an action\./);
    expect(text).toContain(`import { Button } from "${react}";`);
    expect(text).toContain("- variant?: 'solid' | 'outline' = 'solid' — Visual treatment.");
    expect(text).toContain("- Minimum 44x44px touch target");
    expect(text).toContain("<Button>Go</Button>");
  });

  it("takes parts, roles, states and option defaults of a specified component from Core", async () => {
    const text = await getComponent({ loadComponent }, { name: "dialog" });
    expect(text).toContain("stable · class B · react vue svelte elements");
    expect(text).toContain(`import { Dialog, DialogContent, DialogTitle } from "${react}";`);
    expect(text).toMatch(/- root: data-state=closed\|open\n {2}- trigger: /);
    expect(text).toMatch(/ {2}- content \[dialog\]: aria-modal=true/);
    expect(text).toMatch(/ {4}- title\n/);
    expect(text).toContain("- modal?: boolean = true");
    expect(text).not.toContain("component?");
    // The import the line above gives is not repeated in the example.
    expect(text.split(`from "${react}"`)).toHaveLength(2);
    expect(text).toContain("Docs: https://ui.wei-dev.com/docs/components/overlays#dialog.");
  });

  it("answers from the specification alone when the registry has no record", async () => {
    const text = await getComponent({ loadComponent }, { name: "Tabs" });
    expect(text).toContain("- list [tablist]");
    expect(text).not.toContain("example:");
  });

  it("rejects an unknown component, naming the near one", async () => {
    await expect(getComponent({ loadComponent }, { name: "Dialgo" })).rejects.toThrow(
      /Unknown component: Dialgo\. Did you mean Dialog\?/,
    );
    await expect(getComponent({ loadComponent }, { name: "Nope" })).rejects.toThrow(
      /Unknown component/,
    );
  });
});

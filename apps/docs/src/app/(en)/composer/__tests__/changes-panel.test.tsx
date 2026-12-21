import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createDocument, diff } from "@weiui/composer-engine";
import { describe, expect, it, vi } from "vitest";
import { ChangesPanel } from "../ChangesPanel";

/*
 * The panel alone, with what the engine's `diff` says a load changed: the workbench shows it with
 * those changes after a load (ComposerApp, `setLoaded`), which the end-to-end specs go through.
 */
describe("what a load changed", () => {
  it("names a node whose layout changed", async () => {
    const user = userEvent.setup();
    const digest = createDocument("en");
    const changed = {
      ...digest,
      nodes: digest.nodes.map((node) =>
        node.id === "save" ? { ...node, layout: { width: "fill" as const } } : node,
      ),
    };
    const onSelect = vi.fn();
    render(
      <ChangesPanel
        changes={diff(digest, changed)}
        doc={changed}
        selection={[changed.root]}
        locale="en"
        canUndoLoad
        onUndoLoad={vi.fn()}
        onClose={vi.fn()}
        onSelect={onSelect}
      />,
    );
    // Each changed node is a button that selects it.
    const button = screen.getByRole("button", { name: "Changed the layout of save" });
    expect(screen.getByText("1 changes", { exact: false })).toBeInTheDocument();
    await user.click(button);
    expect(onSelect).toHaveBeenCalledWith("save");
  });
});

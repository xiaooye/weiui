import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createDocument } from "@weiui/composer-engine";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/composer",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../../../components/chrome/Header", () => ({
  Header: () => null,
}));

import ComposerPage from "../page";

/** Replaces the design through the JSON view, as a person pastes a document there. */
async function load(user: ReturnType<typeof userEvent.setup>, doc: unknown) {
  await user.click(screen.getByRole("button", { name: "JSON" }));
  const field = document.getElementById("wc-json") as HTMLTextAreaElement;
  await user.clear(field);
  await user.click(field);
  await user.paste(JSON.stringify(doc));
  await user.click(screen.getByRole("button", { name: "Apply JSON" }));
}

describe("what a load changed", () => {
  it("names a node whose layout changed", async () => {
    const user = userEvent.setup();
    render(<ComposerPage />);
    const digest = createDocument("en");
    await load(user, digest);
    await load(user, {
      ...digest,
      nodes: digest.nodes.map((node) =>
        node.id === "save" ? { ...node, layout: { width: "fill" } } : node,
      ),
    });
    // Each changed node is a button that selects it.
    expect(
      await screen.findByRole("button", { name: "Changed the layout of save" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 changes", { exact: false })).toBeInTheDocument();
  });
});

// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GenDocumentInput } from "../format";
import { GenUI, type ReactComponents } from "../react";
import { standardComponents } from "../react/standard";
import { createDocumentStream } from "../stream";
import { catalog, documents } from "./fixtures/documents";

afterEach(cleanup);

const view = (props: Partial<Parameters<typeof GenUI>[0]> = {}) =>
  render(<GenUI catalog={catalog} components={standardComponents} label="Generated" {...props} />);

describe("GenUI", () => {
  it("renders the contact form, keeps its state in data, and submits through the action", () => {
    const send = vi.fn();
    const onDataChange = vi.fn();
    view({ document: documents.contactForm, actions: { "send-message": send }, onDataChange });
    const region = screen.getByRole("region", { name: "Generated" });
    expect(within(region).getByRole("heading", { level: 2, name: "Contact us" })).toBeTruthy();
    const name = screen.getByRole("textbox", { name: "Name" });
    const email = screen.getByRole("textbox", { name: "Email" });
    expect(email.getAttribute("type")).toBe("email");
    expect(screen.getByRole("textbox", { name: "Message" })).toBeTruthy();
    const radios = within(screen.getByRole("radiogroup", { name: "Topic" })).getAllByRole("radio");
    expect(radios.map((radio) => (radio as HTMLInputElement).checked)).toEqual([false, true]);
    const newsletter = screen.getByRole("checkbox", { name: "Send me news" });

    fireEvent.change(name, { target: { value: "Ada" } });
    fireEvent.change(email, { target: { value: "ada@example.com" } });
    fireEvent.click(newsletter);
    expect((name as HTMLInputElement).value).toBe("Ada");
    expect(onDataChange).toHaveBeenLastCalledWith({
      form: {
        name: "Ada",
        email: "ada@example.com",
        topic: "support",
        message: "",
        newsletter: true,
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      { topic: "support" },
      expect.objectContaining({
        action: "send-message",
        event: "submit",
        nodeId: "contact",
        data: { form: expect.objectContaining({ name: "Ada", newsletter: true }) },
      }),
    );
  });

  it("renders the card list, and each card's button opens its own project", () => {
    const open = vi.fn();
    view({ document: documents.cardList, actions: { "open-project": open } });
    expect(screen.getByRole("heading", { level: 2, name: "Projects" })).toBeTruthy();
    const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(["Atlas", "Beacon", "Comet"]);
    fireEvent.click(screen.getByRole("button", { name: "Open Beacon" }));
    expect(open).toHaveBeenCalledWith({ id: "p2" }, expect.objectContaining({ nodeId: "p2-open" }));
    const link = screen.getByRole("link", { name: "Read the docs" });
    expect(link.getAttribute("href")).toBe("https://ui.wei-dev.com/docs");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("renders the settings panel, and deletes only after the user approves", async () => {
    const remove = vi.fn();
    const save = vi.fn();
    view({
      document: documents.settingsPanel,
      actions: { "delete-account": remove, "save-settings": save },
    });
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
    const general = screen.getByRole("tab", { name: "General" });
    expect(general.getAttribute("aria-selected")).toBe("true");
    const notify = screen.getByRole("switch", { name: "Email notifications" });
    expect((notify as HTMLInputElement).checked).toBe(true);
    fireEvent.click(notify);
    expect((notify as HTMLInputElement).checked).toBe(false);
    expect(screen.getByRole("slider", { name: "Volume" }).getAttribute("aria-valuenow")).toBe("40");
    expect(screen.getByRole("combobox", { name: "Theme" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(save).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        data: expect.objectContaining({ settings: expect.objectContaining({ notify: false }) }),
      }),
    );

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Danger zone" }));
    fireEvent.click(screen.getByRole("tab", { name: "Danger zone" }));
    const del = await screen.findByRole("button", { name: "Delete account" });
    fireEvent.click(del);
    const confirm = await screen.findByRole("region", { name: "Delete your account?" });
    expect(
      within(confirm).getByText("Your projects and settings are removed for good."),
    ).toBeTruthy();
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(within(confirm).getByRole("button", { name: "Deny" }));
    expect(remove).not.toHaveBeenCalled();

    fireEvent.click(del);
    const again = await screen.findByRole("region", { name: "Delete your account?" });
    fireEvent.click(within(again).getByRole("button", { name: "Approve" }));
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("draws a stream as it arrives: skeletons for children not yet written, busy until done", async () => {
    const stream = createDocumentStream(catalog);
    const { container } = view({ stream });
    const text = JSON.stringify(documents.cardList);
    const cut = text.indexOf('{"id":"p1-card"');
    act(() => {
      stream.push(text.slice(0, cut));
    });
    const root = container.querySelector("[data-genui]");
    expect(root?.getAttribute("aria-busy")).toBe("true");
    expect(root?.getAttribute("data-state")).toBe("streaming");
    expect(screen.getByRole("heading", { name: "Projects" })).toBeTruthy();
    expect(container.querySelectorAll("[data-genui-pending]").length).toBeGreaterThanOrEqual(3);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Interface updating"));

    act(() => {
      stream.push(text.slice(cut));
      stream.end();
    });
    expect(root?.getAttribute("aria-busy")).toBeNull();
    expect(container.querySelectorAll("[data-genui-pending]").length).toBe(0);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Interface ready"));
  });

  it("re-renders only the nodes a chunk changed", () => {
    const stream = createDocumentStream(catalog);
    const renders: string[] = [];
    const Heading = standardComponents.Heading as unknown as (
      props: Record<string, unknown>,
    ) => ReactNode;
    const components: ReactComponents = {
      ...standardComponents,
      Heading: ((props: Record<string, unknown>) => {
        renders.push(String(props.children));
        return <Heading {...props} />;
      }) as ReactComponents[string],
    };
    render(<GenUI catalog={catalog} components={components} stream={stream} />);
    const text = JSON.stringify(documents.cardList);
    act(() => {
      stream.push(text.slice(0, text.indexOf('{"id":"project-grid"')));
    });
    const before = renders.length;
    expect(renders).toContain("Projects");
    act(() => {
      stream.push(
        text.slice(text.indexOf('{"id":"project-grid"'), text.indexOf('{"id":"p2-card"')),
      );
    });
    const added = renders.slice(before);
    expect(added).not.toContain("Projects");
    expect(added).toContain("Atlas");
  });

  it("contains a node that throws, and keeps rendering the rest", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const components: ReactComponents = {
      ...standardComponents,
      Badge: () => {
        throw new Error("broken badge");
      },
    };
    view({ document: documents.cardList, components });
    expect(screen.getAllByRole("note").map((note) => note.getAttribute("data-genui-node"))).toEqual(
      ["p1-status", "p2-status", "p3-status"],
    );
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    error.mockRestore();
  });

  it("shows a note for a component the host did not pass", () => {
    const { Badge: _, ...components } = standardComponents;
    view({ document: documents.cardList, components });
    expect(screen.getAllByRole("note")).toHaveLength(3);
    expect(screen.getAllByRole("note")[0]?.getAttribute("data-genui-note")).toBe("unavailable");
  });

  it("renders markup from the model as text, never as HTML", () => {
    const payload = '<img src=x onerror="window.__pwned=1"><script>window.__pwned=1</script>';
    const doc: GenDocumentInput = {
      version: 1,
      root: "root",
      nodes: [
        { id: "root", component: "Stack", children: ["h", "i", "l"] },
        { id: "h", component: "Heading", children: payload },
        { id: "i", component: "Input", props: { label: payload, placeholder: payload } },
        {
          id: "l",
          component: "Link",
          props: { href: "javascript:window.__pwned=1" },
          children: payload,
        },
      ],
    };
    const { container } = view({ document: doc });
    expect(container.querySelector("script, img, iframe")).toBeNull();
    expect(screen.getByRole("heading").textContent).toBe(payload);
    expect(container.querySelector('[href^="javascript"]')).toBeNull();
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it("ignores bound data that breaks the prop's rules", () => {
    const doc: GenDocumentInput = {
      version: 1,
      root: "l",
      nodes: [
        {
          id: "l",
          component: "Link",
          props: { href: "https://example.com/" },
          bind: { href: "/u" },
          children: "x",
        },
      ],
      data: { u: "javascript:alert(1)" },
    };
    view({ document: doc });
    expect(screen.getByRole("link", { name: "x" }).getAttribute("href")).toBe(
      "https://example.com/",
    );
  });

  it("renders a complete document on the server", () => {
    const html = renderToString(
      <GenUI
        catalog={catalog}
        components={standardComponents}
        document={documents.settingsPanel}
      />,
    );
    expect(html).toContain("Settings");
    expect(html).toContain('data-state="complete"');
    expect(html).toContain('role="switch"');
    expect(html).not.toContain("data-genui-pending");
  });
});

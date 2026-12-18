import { render } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";
import { useOverlayLayer } from "../../hooks/use-overlay-layer";
import { PopupPortal } from "../popup-portal";

/* A modal's content and backdrop, bound as the React generator prints a blueprint's `layer`
   with `portal` and `backdrop`: in place in the top layer, else portaled with the backdrop beside. */
function Modal({ open }: { open: boolean }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const { native } = useOverlayLayer(contentRef, open, {
    modal: true,
    lockScroll: true,
    backdrop: overlayRef,
  });
  return (
    <div data-testid="host">
      {open ? (
        <PopupPortal layer={{ native, container: null }}>
          {native ? null : <div ref={overlayRef} data-testid="backdrop" />}
          <div ref={contentRef} data-testid="content" role="dialog" aria-label="Settings" />
        </PopupPortal>
      ) : null}
    </div>
  );
}

describe("PopupPortal with an overlay layer's backdrop", () => {
  it("portals the content to the body, the backdrop just before it, where no top layer is", () => {
    const view = render(<Modal open />);
    const host = view.getByTestId("host");
    const content = view.getByTestId("content");
    const backdrop = view.getByTestId("backdrop");
    expect(host).not.toContainElement(content);
    expect(content.parentElement).toBe(document.body);
    expect(content.previousElementSibling).toBe(backdrop);
  });

  it("takes the content and its backdrop away as it closes", () => {
    const view = render(<Modal open />);
    view.rerender(<Modal open={false} />);
    expect(view.queryByTestId("content")).toBeNull();
    expect(view.queryByTestId("backdrop")).toBeNull();
  });

  it("renders in place, with no backdrop of its own, when the layer is native", () => {
    const view = render(
      <div data-testid="host">
        <PopupPortal layer={{ native: true, container: null }}>
          <div data-testid="content" />
        </PopupPortal>
      </div>,
    );
    expect(view.getByTestId("host")).toContainElement(view.getByTestId("content"));
  });
});

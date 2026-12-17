/*
 * Elements with no behavior: they put WeiUI's anatomy and `variant`/`size` modifiers on a node,
 * the element itself or the native control inside it, and keep them in step with the attributes.
 */
import { ElementBase } from "./define.js";

/** An element class that marks `target(this)` as the root of `component`. */
export function visualElement(
  component: string,
  target: (host: HTMLElement) => HTMLElement | null = (host) => host,
  role?: string,
): typeof HTMLElement {
  return class extends ElementBase {
    static readonly observedAttributes = ["variant", "size"];
    #marked: string[] = [];
    #waiting: MutationObserver | undefined;

    connectedCallback(): void {
      if (this.#apply() || this.#waiting) return;
      // Connected before its children were parsed: marked once the control is there.
      this.#waiting = new MutationObserver(() => {
        if (this.#apply()) this.disconnectedCallback();
      });
      this.#waiting.observe(this, { childList: true });
    }
    disconnectedCallback(): void {
      this.#waiting?.disconnect();
      this.#waiting = undefined;
    }
    attributeChangedCallback(): void {
      if (this.isConnected) this.#apply();
    }

    /** Marks the node; whether there was one to mark. */
    #apply(): boolean {
      const node = target(this);
      if (node === null) return false;
      if (role !== undefined && !this.hasAttribute("role")) this.setAttribute("role", role);
      node.setAttribute("data-wui-component", component);
      node.setAttribute("data-part", "root");
      const marks = [`wui-${component}`];
      for (const name of ["variant", "size"]) {
        const value = this.getAttribute(name);
        if (value) marks.push(`wui-${component}--${value}`);
        if (value) node.setAttribute(`data-${name}`, value);
        else node.removeAttribute(`data-${name}`);
      }
      node.classList.remove(...this.#marked.filter((mark) => !marks.includes(mark)));
      node.classList.add(...marks);
      this.#marked = marks;
      return true;
    }
  };
}

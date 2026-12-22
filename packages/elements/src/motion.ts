import { createPresenceMotion, type PresenceMotionOptions } from "@weiui/core/motion-dom";

export * from "@weiui/core/motion";
export * from "@weiui/core/motion-dom";

export interface MotionPresenceElement extends HTMLElement {
  /** The application-controlled open state, reflected in the `present` attribute. */
  present: boolean;
  /** Defaults to the host itself; set to a connected descendant to animate just that view. */
  target: HTMLElement | null;
  motionOptions: PresenceMotionOptions;
}

/** Define the optional element explicitly. Importing this entry does not register anything. */
export function defineMotionPresence(registry?: CustomElementRegistry): void {
  if (typeof HTMLElement === "undefined") return;
  const elements = registry ?? globalThis.customElements;
  if (!elements || elements.get("wui-motion-presence")) return;
  class PresenceElement extends HTMLElement implements MotionPresenceElement {
    static observedAttributes = ["present"];
    private view: HTMLElement | null = null;
    private concealed: HTMLElement | null = null;
    private options: PresenceMotionOptions = {};
    private motion: ReturnType<typeof createPresenceMotion> | undefined;
    private first = true;
    private entered = false;

    get present() {
      return this.hasAttribute("present");
    }
    set present(value) {
      this.toggleAttribute("present", value);
    }
    get target() {
      return this.view;
    }
    set target(value) {
      if (value === this.view) return;
      this.motion?.destroy();
      this.motion = undefined;
      if (this.concealed) {
        this.concealed.hidden = false;
        this.concealed = null;
      }
      this.view = value;
      this.first = true;
      this.entered = false;
      if (this.isConnected) this.sync();
    }
    get motionOptions() {
      return this.options;
    }
    set motionOptions(value) {
      this.options = value;
      if (this.isConnected) this.sync();
    }

    connectedCallback() {
      this.sync();
    }
    disconnectedCallback() {
      this.motion?.destroy();
      this.motion = undefined;
      this.first = true;
      this.entered = false;
    }
    attributeChangedCallback() {
      if (this.isConnected) this.sync();
    }

    private sync() {
      const node = this.view ?? this;
      if (!node.isConnected || (node !== this && !this.contains(node))) return;
      const initial = this.first;
      this.first = false;
      if (!this.motion)
        this.motion = createPresenceMotion(node, () => {
          if (this.present || !this.isConnected) return;
          node.hidden = true;
          this.concealed = node;
          const entered = this.entered;
          this.entered = false;
          if (entered) this.dispatchEvent(new Event("exit-complete"));
        });
      if (this.present) {
        this.entered = true;
        node.hidden = false;
        this.concealed = null;
      }
      this.motion.update(this.present, {
        ...this.options,
        appear: !initial || this.options.appear === true,
      });
    }
  }
  elements.define("wui-motion-presence", PresenceElement);
}

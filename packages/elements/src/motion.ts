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
    private childrenObserver: MutationObserver | undefined;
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
      this.releaseView(true);
      this.view = value;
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
      this.releaseView(true);
    }
    private releaseView(disconnect = false) {
      if (disconnect) {
        this.childrenObserver?.disconnect();
        this.childrenObserver = undefined;
      }
      this.motion?.destroy();
      this.motion = undefined;
      this.entered = false;
      if (this.concealed) {
        this.concealed.hidden = false;
        this.concealed = null;
      }
    }
    attributeChangedCallback() {
      if (this.isConnected) this.sync();
    }

    private sync() {
      const node = this.view ?? this;
      if (node !== this && !this.childrenObserver) {
        // An explicit target can leave or return without disconnecting the host.
        this.childrenObserver = new MutationObserver(() => {
          if (this.contains(node) !== !!this.motion) this.sync();
        });
        this.childrenObserver.observe(this, { childList: true, subtree: true });
      }
      if (!this.contains(node)) return this.releaseView();
      const initial = !this.motion;
      if (!this.motion)
        this.motion = createPresenceMotion(node, () => {
          if (this.present || !this.isConnected) return;
          if (!this.contains(node)) return this.releaseView();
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

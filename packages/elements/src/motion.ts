import {
  createPresenceMotion,
  type PresenceMotionOptions,
  watchShift,
} from "@weiui/core/motion-dom";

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
  const owners = new WeakMap<HTMLElement, PresenceElement>();
  class PresenceElement extends HTMLElement implements MotionPresenceElement {
    static observedAttributes = ["present"];
    private view: HTMLElement | null = null;
    private concealed = false;
    private options: PresenceMotionOptions = {};
    private motion: ReturnType<typeof createPresenceMotion> | undefined;
    private observer = new MutationObserver(() => {
      if (this.contains(this.view) !== !!this.motion) this.sync();
    });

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
      this.disconnectedCallback();
      this.view = value;
      if (this.isConnected) this.connectedCallback();
    }
    get motionOptions() {
      return this.options;
    }
    set motionOptions(value) {
      this.options = value;
      if (this.isConnected) this.sync();
    }

    connectedCallback() {
      if (this.view) this.observer.observe(this, { childList: true, subtree: true });
      this.sync();
    }
    disconnectedCallback() {
      this.observer.disconnect();
      this.release();
    }
    private release() {
      const motion = this.motion;
      if (!motion) return;
      const node = this.view ?? this;
      owners.delete(node);
      this.motion = undefined;
      const hidden = this.concealed;
      this.concealed = false;
      motion.destroy();
      if (hidden && !owners.has(node)) node.hidden = false;
    }
    attributeChangedCallback() {
      if (this.isConnected) this.sync();
    }

    private sync() {
      const node = this.view ?? this;
      if (!this.contains(node)) return this.release();
      // Only the first, synchronous closed render suppresses exit-complete.
      let initial = true;
      if (!this.motion) {
        // The old host's observer may not have seen the move yet.
        owners.get(node)?.release();
        owners.set(node, this);
        this.motion = createPresenceMotion(node, () => {
          if (this.present || !this.isConnected) return;
          if (!this.contains(node)) return this.release();
          this.concealed = true;
          node.hidden = true;
          if (!initial && this.concealed) this.dispatchEvent(new Event("exit-complete"));
        });
      }
      if (this.present) {
        this.concealed = false;
        node.hidden = false;
      }
      if (owners.get(node) === this) this.motion.update(this.present, this.options);
      initial = false;
    }
  }
  elements.define("wui-motion-presence", PresenceElement);
}

/**
 * Define `<wui-motion-shift>` explicitly. Around one element: as an update moves that element's
 * children, those that stay glide from where they were to where they are now. One on its way goes on
 * from where it is. Nothing moves so under reduced motion.
 */
export function defineMotionShift(registry?: CustomElementRegistry): void {
  if (typeof HTMLElement === "undefined") return;
  const elements = registry ?? globalThis.customElements;
  if (!elements || elements.get("wui-motion-shift")) return;
  class ShiftElement extends HTMLElement {
    private container: Element | null = null;
    private stop: (() => void) | undefined;
    private observer = new MutationObserver(() => this.sync());

    connectedCallback() {
      this.observer.observe(this, { childList: true });
      this.sync();
    }
    disconnectedCallback() {
      this.observer.disconnect();
      this.release();
    }
    private release() {
      this.stop?.();
      this.stop = undefined;
      this.container = null;
    }
    private sync() {
      const container = this.firstElementChild;
      if (container === this.container) return;
      this.release();
      this.container = container;
      if (container instanceof HTMLElement) this.stop = watchShift(container);
    }
  }
  elements.define("wui-motion-shift", ShiftElement);
}

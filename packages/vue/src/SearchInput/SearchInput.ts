// Generated from packages/core/src/blueprint/components/search-input.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e08089f9c6738359
import { defineComponent, h } from "vue";
import { glyph } from "../binding/glyphs";
import { Input } from "../Input/Input";

/**
 * An Input for searching: of type `search`, with a magnifier before it, and clearable unless
 * `clearable` is false. It takes every other prop of Input.
 */
export const SearchInput = /* @__PURE__ */ defineComponent({
  name: "WuiSearchInput",
  inheritAttrs: false,
  props: {
    /** Shows a button that clears the input while it holds text. Default: true. */
    clearable: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        Input,
        { ...attrs, type: "search", clearable: props.clearable ?? true },
        { ...slots, startAddon: () => glyph("search") },
      );
    };
  },
}) as unknown as typeof Input;

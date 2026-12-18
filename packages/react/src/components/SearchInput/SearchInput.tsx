// Generated from packages/core/src/blueprint/components/search-input.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 0d637f19a21be113
import { type ComponentPropsWithoutRef, type ComponentRef, forwardRef } from "react";
import { Input } from "../Input/Input";

/**
 * An Input for searching: of type `search`, with a magnifier before it, and clearable unless
 * `clearable` is false. It takes every other prop of Input.
 */
export interface SearchInputProps
  extends Omit<ComponentPropsWithoutRef<typeof Input>, "type" | "startAddon"> {
  /** Shows a button that clears the input while it holds text. Default: true. */
  clearable?: boolean;
}

/**
 * An Input for searching: of type `search`, with a magnifier before it, and clearable unless
 * `clearable` is false. It takes every other prop of Input.
 */
export const SearchInput = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<ComponentRef<typeof Input>, SearchInputProps>(function SearchInput(
    { clearable, ...rest },
    ref,
  ) {
    return (
      <Input
        ref={ref}
        {...rest}
        type="search"
        clearable={clearable ?? true}
        startAddon={
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" x2="16.65" y1="21" y2="16.65" />
          </svg>
        }
      />
    );
  }),
  { displayName: "SearchInput" },
);

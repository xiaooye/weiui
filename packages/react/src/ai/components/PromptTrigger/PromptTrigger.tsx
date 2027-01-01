// Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 220472abf0dd566a
"use client";
import type {
  CaretMeasure,
  PromptTriggerItem as CorePromptTriggerItem,
  PromptTriggerController,
  PromptTriggerDefinition,
} from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { usePromptTrigger } from "../../../ai/headless/prompt/PromptTrigger/use-prompt-trigger";
import { useFollowing } from "../../../headless/hooks/use-page";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";

/** What PromptTrigger gives its parts: a new object each render, so that each reads the controller afresh. */
export const PromptTriggerContext = /* @__PURE__ */ createContext<{
  readonly controller: PromptTriggerController;
} | null>(null);

/**
 * Place it around a PromptInput, with a PromptTriggerPopup inside the prompt. It renders no
 * element of its own. `onSelect` may answer `false` to write nothing (a command that runs at
 * once).
 */
export interface PromptTriggerProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  triggers: readonly PromptTriggerDefinition[];
  /** An item was chosen. `false` skips the insertion: a command that runs at once. */
  onSelect?: (kind: string, item: CorePromptTriggerItem) => unknown;
  /** The arrow keys wrap around the list. */
  loop?: boolean;
  /** Where the caret is drawn, for `placeAt`. */
  measureCaret?: CaretMeasure;
  /** The query of the open trigger changed (or it opened): fetch items for it here. */
  onQueryChange?: (kind: string, query: string) => void;
  /** Content associated with the trigger controller and its popup. */
  children?: ReactNode;
}

/**
 * Place it around a PromptInput, with a PromptTriggerPopup inside the prompt. It renders no
 * element of its own. `onSelect` may answer `false` to write nothing (a command that runs at
 * once).
 */
export const PromptTrigger = /* @__PURE__ */ Object.assign(
  function PromptTrigger({
    triggers,
    onSelect,
    loop = true,
    measureCaret,
    onQueryChange,
    children,
    ...rest
  }: PromptTriggerProps) {
    const controller = usePromptTrigger({
      id: rest.id,
      triggers,
      onQueryChange:
        onQueryChange !== undefined
          ? (kind: string, query: string) => onQueryChange?.(kind, query)
          : undefined,
      onSelect,
      loop,
      measureCaret,
    });
    const effect0 = triggers;
    useFollowing(effect0, () => controller.syncResults());
    return (
      <PromptTriggerContext.Provider value={{ controller }}>
        {children}
      </PromptTriggerContext.Provider>
    );
  },
  { displayName: "PromptTrigger" },
);

/**
 * The popup at the caret: the listbox, named by the trigger's `label`, and its status ("No
 * matches", "Loading") outside it. Rendered only while open. Its content replaces the listbox and
 * the status: a PromptTriggerItem for each of the shown items. The `item` slot (`{ item, index
 * }`) replaces only each item's content.
 */
export interface PromptTriggerPopupProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "item"> {
  /** The content of its `item` slot, or a function of what it gives that content. */
  item?:
    | ReactNode
    | ((scope: {
        item: NonNullable<
          ReturnType<PromptTriggerController["getItems"]>
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
        index: number;
      }) => ReactNode);
  /** Custom popup contents replacing the choices generated for the active trigger. */
  children?: ReactNode;
}

/**
 * The popup at the caret: the listbox, named by the trigger's `label`, and its status ("No
 * matches", "Loading") outside it. Rendered only while open. Its content replaces the listbox and
 * the status: a PromptTriggerItem for each of the shown items. The `item` slot (`{ item, index
 * }`) replaces only each item's content.
 */
export const PromptTriggerPopup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptTriggerPopupProps>(function PromptTriggerPopup(
    { item, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(PromptTriggerContext),
      "PromptTrigger",
      "PromptTriggerPopup",
    );
    const controller = root.controller;
    const popupRef = useRef<HTMLDivElement>(null);
    const effect0 = [
      controller.getState().kind,
      controller.getState().query,
      controller.getState().start,
    ];
    useFollowing(effect0, () => controller.placeAt(popupRef.current));
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, popupRef), [ref]);
    if (!controller.getState().open) return null;
    return (
      <div
        ref={setRef}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPopupProps(), rest)}
        className={className}
      >
        {children ?? (
          <>
            <div {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListboxProps())}>
              {controller.getItems().map((entry, at) => (
                <Fragment key={entry.value}>
                  {item != null ? (
                    <PromptTriggerItem index={at}>
                      {typeof item === "function" ? item({ item: entry, index: at }) : item}
                    </PromptTriggerItem>
                  ) : (
                    <PromptTriggerItem index={at} />
                  )}
                </Fragment>
              ))}
            </div>
            <PromptTriggerEmpty />
          </>
        )}
      </div>
    );
  }),
  { displayName: "PromptTriggerPopup" },
);

/**
 * One option. A press chooses it and leaves focus in the textarea; hovering highlights it. By
 * default its label, then its description.
 */
export interface PromptTriggerItemProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "index"> {
  /** Its place among the items shown. */
  index: number;
  /** Custom choice contents replacing the generated trigger-item label. */
  children?: ReactNode;
}

/**
 * One option. A press chooses it and leaves focus in the textarea; hovering highlights it. By
 * default its label, then its description.
 */
export const PromptTriggerItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptTriggerItemProps>(function PromptTriggerItem(
    { index, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(PromptTriggerContext),
      "PromptTrigger",
      "PromptTriggerItem",
    );
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getItemProps(index), rest)}
        className={className}
      >
        {children ?? (
          <>
            <span
              {...domProps<ComponentPropsWithoutRef<"span">>(controller.getItemLabelProps(index))}
            >
              {controller.getItem(index)?.label}
            </span>
            {controller.getItem(index)?.description ? (
              <span
                {...domProps<ComponentPropsWithoutRef<"span">>(
                  controller.getItemDescriptionProps(index),
                )}
              >
                {controller.getItem(index)?.description}
              </span>
            ) : null}
          </>
        )}
      </div>
    );
  }),
  { displayName: "PromptTriggerItem" },
);

/**
 * The list's status, outside the listbox: "No matches", "Loading"; hidden while there are items.
 */
export interface PromptTriggerEmptyProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /**
   * The list's status, outside the listbox: "No matches", "Loading"; hidden while there are items.
   */
  children?: ReactNode;
}

/**
 * The list's status, outside the listbox: "No matches", "Loading"; hidden while there are items.
 */
export const PromptTriggerEmpty = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptTriggerEmptyProps>(function PromptTriggerEmpty(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(PromptTriggerContext),
      "PromptTrigger",
      "PromptTriggerEmpty",
    );
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getStatusProps(), rest)}
        className={className}
      >
        {children ?? controller.getStatusText()}
      </div>
    );
  }),
  { displayName: "PromptTriggerEmpty" },
);

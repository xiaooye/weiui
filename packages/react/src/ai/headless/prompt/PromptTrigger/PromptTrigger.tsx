"use client";
import {
  type CaretMeasure,
  caretRect,
  type PromptTriggerItem as Item,
  type PromptEdit,
} from "@weiui/core/ai";
import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { usePromptInputContext } from "../PromptInput/context";
import { useIsomorphicLayoutEffect } from "../shared";
import { PromptTriggerContext, usePromptTriggerContext } from "./context";
import { type UsePromptTriggerOptions, usePromptTrigger } from "./use-prompt-trigger";

export interface PromptTriggerProps extends Omit<UsePromptTriggerOptions, "write"> {
  /**
   * Measures where the caret is, in client coordinates. @default `caretRect` (a mirror of the
   * textarea, measured when the list opens or its query changes)
   */
  measureCaret?: CaretMeasure;
  /** The prompt (`PromptInput`, with a `PromptTriggerPopup` inside): it renders no element of its own. */
  children?: ReactNode;
}

/**
 * Slash commands and @-mentions for the `PromptInput` inside it: a trigger character at a word
 * start opens a listbox at the caret, filtered by what follows. The textarea stays a textbox and
 * keeps focus; it points at the list and its highlighted option. Renders no element of its own.
 */
export function PromptTrigger({
  children,
  measureCaret = caretRect,
  ...options
}: PromptTriggerProps) {
  const writer = useRef<((edit: PromptEdit) => void) | undefined>(undefined);
  const controller = usePromptTrigger({ ...options, write: (edit) => writer.current?.(edit) });
  // Items the owner fetches arrive later: their count is said once they are in.
  useEffect(() => controller.syncResults());
  return (
    <PromptTriggerContext.Provider value={{ controller, measureCaret, writer }}>
      {children}
    </PromptTriggerContext.Provider>
  );
}

export interface PromptTriggerPopupProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /**
   * Each item's content (by default its label, then its description), or the whole popup's
   * content when it is not a function.
   */
  children?: ReactNode | ((item: Item, index: number) => ReactNode);
}

/**
 * The popup at the caret: the listbox, named by the trigger's `label`, and its status ("No
 * matches", "Loading") outside it. Rendered only while open. Place it inside the `PromptInput`.
 */
export function PromptTriggerPopup({ children, ...props }: PromptTriggerPopupProps) {
  const { controller, measureCaret } = usePromptTriggerContext("PromptTriggerPopup");
  const { textareaRef } = usePromptInputContext("PromptTriggerPopup");
  const popupRef = useRef<HTMLDivElement | null>(null);
  const { open } = controller.getState();

  useIsomorphicLayoutEffect(() => {
    const popup = popupRef.current;
    const textarea = textareaRef.current;
    if (!open || popup === null || textarea === null) return;
    const caret = measureCaret(textarea);
    if (caret === undefined) return;
    const view = textarea.ownerDocument.defaultView;
    const box = popup.getBoundingClientRect();
    controller.place(
      caret,
      { width: box.width, height: box.height },
      { width: view?.innerWidth ?? 0, height: view?.innerHeight ?? 0 },
    );
  });

  if (!open) return null;
  const items = controller.getItems();
  return (
    <div ref={popupRef} {...domProps(controller.getPopupProps(), props)}>
      {typeof children === "function" || children === undefined ? (
        <>
          <div {...domProps(controller.getListboxProps())}>
            {items.map((item, index) => (
              <PromptTriggerItem key={item.value} index={index}>
                {typeof children === "function" ? children(item, index) : undefined}
              </PromptTriggerItem>
            ))}
          </div>
          <PromptTriggerEmpty />
        </>
      ) : (
        children
      )}
    </div>
  );
}

export interface PromptTriggerItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Its place among the items shown. */
  index: number;
  /**
   * @default the item's label, then its description. Content of your own: give its label the
   * item's label part (`getItemLabelProps`), which names the option.
   */
  children?: ReactNode;
}

/** One option. A press chooses it and leaves focus in the textarea; hovering highlights it. */
export function PromptTriggerItem({ index, children, ...props }: PromptTriggerItemProps) {
  const { controller } = usePromptTriggerContext("PromptTriggerItem");
  const item = controller.getItems()[index];
  if (item === undefined) return null;
  return (
    <div {...domProps(controller.getItemProps(index), props)}>
      {children ?? (
        <>
          <span {...domProps(controller.getItemLabelProps(index))}>{item.label}</span>
          {item.description ? (
            <span {...domProps(controller.getItemDescriptionProps(index))}>{item.description}</span>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface PromptTriggerEmptyProps extends HTMLAttributes<HTMLDivElement> {
  /** @default "No matches" or "Loading" */
  children?: ReactNode;
}

/** The list's status, outside the listbox: "No matches", "Loading"; hidden while there are items. */
export function PromptTriggerEmpty({ children, ...props }: PromptTriggerEmptyProps) {
  const { controller } = usePromptTriggerContext("PromptTriggerEmpty");
  return (
    <div {...domProps(controller.getStatusProps(), props)}>
      {children ?? controller.getStatusText()}
    </div>
  );
}

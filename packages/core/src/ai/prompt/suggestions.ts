/*
 * PromptSuggestions (docs/design/ai-components.md §7.4): a row of ready-made prompts, each a
 * button and a Tab stop of its own (a short row; no roving focus). Choosing one either fills the
 * prompt (the runtime writes it and focuses the textarea) or sends it.
 */

import type { CollectionItem } from "../../collection";
import { type Controller, type Live, live } from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { type AiControllerOptions, aiTextFor } from "../options";
import { editText, type PromptInputController } from "./prompt-input";

export type PromptSuggestionAction = "fill" | "send";

/** Nothing changes inside a row of suggestions: its items and action are the owner's. */
export type PromptSuggestionsState = Record<string, never>;

export interface PromptSuggestionsOptions extends AiControllerOptions {
  id: string;
  /** @remarks Suggestions available for the user to choose. */
  items: Live<readonly CollectionItem[]>;
  /** @remarks Whether choosing a suggestion fills the prompt or submits it.  @default "fill" */
  action?: Live<PromptSuggestionAction>;
  /** The group's accessible name. @default `suggestions.label` */
  label?: Live<string | undefined>;
  /** A suggestion was chosen, and what is to be done with it. */
  onSelect?: (item: CollectionItem, action: PromptSuggestionAction) => void;
  /**
   * The prompt the suggestions sit in: a press carries the choice out itself — "fill" writes it
   * into the prompt's textarea as the user's edit and focuses it, "send" sends it. Without one,
   * the runtime carries out what `select` answers.
   */
  prompt?: Live<PromptInputController | undefined>;
}

export interface PromptSuggestionsController extends Controller<PromptSuggestionsState> {
  getItems(): readonly CollectionItem[];
  /** The item at `index`. */
  getItem(index: number): CollectionItem | undefined;
  getAction(): PromptSuggestionAction;
  /** Chooses the item at `index`; returns it, with the action, for the runtime to carry out. */
  select(index: number): { item: CollectionItem; action: PromptSuggestionAction } | undefined;
  getRootProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
}

export function createPromptSuggestionsController(
  options: PromptSuggestionsOptions,
): PromptSuggestionsController {
  const ids = createIds("prompt-suggestions", options.id);
  const text = aiTextFor(options);
  const store = createStore<PromptSuggestionsState>({});
  const getItems = () => live(options.items);
  const getAction = () => live(options.action ?? "fill");
  const select = (index: number) => {
    const item = getItems()[index];
    if (item === undefined || item.disabled) return undefined;
    const action = getAction();
    options.onSelect?.(item, action);
    return { item, action };
  };
  return {
    getState: store.getState,
    subscribe: store.subscribe,
    getItems,
    getItem: (index) => getItems()[index],
    getAction,
    select,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("prompt-suggestions", "root", { variant: getAction() }),
        id: ids.root,
        role: "group",
        "aria-label": live(options.label) ?? text("suggestions.label"),
      },
    }),
    getItemProps: (index) => {
      const item = getItems()[index];
      const disabled = item?.disabled ?? false;
      return {
        attributes: {
          ...semanticPart("prompt-suggestions", "item", { disabled }),
          id: item === undefined ? undefined : ids.part("item", item.value),
          type: "button",
          "aria-disabled": disabled ? "true" : undefined,
        },
        ...(options.prompt === undefined
          ? {}
          : {
              listeners: {
                click: (event) => {
                  const prompt = live(options.prompt);
                  const chosen = select(index);
                  if (chosen === undefined || prompt === undefined) return;
                  if (chosen.action === "send") {
                    prompt.submit(chosen.item.label);
                    return;
                  }
                  const value = prompt.getValue();
                  prompt.applyEdit(
                    editText(value, { start: 0, end: value.length }, chosen.item.label),
                    event.currentTarget,
                  );
                },
              },
            }),
      };
    },
  };
}

import type { MenuController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";

export interface MenuContext extends CoreBinding<MenuController> {
  /** The trigger: focus returns to it as the menu closes. */
  readonly trigger: HTMLElement | undefined;
  setTrigger(element: HTMLElement | undefined): void;
  /** The content's items, in the order of the page: an item's index is its place here. */
  readonly items: readonly Element[];
  /** An item's index before the page has said: the order the items were created in. */
  claimIndex(): number;
  /** Records an item, for as long as it is mounted; returns what forgets it. */
  addItem(element: Element, disabled: () => boolean): () => void;
}

export const menuContext = defineContext<MenuContext>("Menu");

// Generated from packages/core/src/blueprint/components/tree-view.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated dbda85cb32ee0ab3
import type { TreeNode, TreeViewController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What TreeView shares with its parts. */
export const TreeViewContext =
  defineContext<CoreBinding<TreeViewController<TreeNode<string>>>>("TreeView");

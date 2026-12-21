<!-- Generated from packages/core/src/blueprint/components/tree-view.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 45128745489c1b28 -->
<script lang="ts">
import { createTreeViewController, type TreeNode, type TreeViewController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { TreeViewContext } from "./context.ts";
import { type TreeViewProps } from "./types.ts";

let {
  id,
  nodes,
  expanded = $bindable(),
  defaultExpanded,
  selectionMode = "single",
  selected = $bindable(),
  selectedIds = $bindable(),
  defaultSelectedIds,
  checkboxes = false,
  loadChildren,
  label,
  onExpandedChange,
  onSelectedChange,
  onSelectedIdsChange,
  class: className,
  ...rest
}: TreeViewProps = $props();
const env = useConfig();
const generatedId = $props.id();
const expandedModel = ownerModel(
  () => expanded,
  (next) => (expanded = next),
);
const selectedModel = ownerModel(
  () => selected,
  (next) => (selected = next),
  true,
);
const selectedIdsModel = ownerModel(
  () => selectedIds,
  (next) => (selectedIds = next),
);
const binding = bindController(() =>
  createTreeViewController<TreeNode<string>>({
    id: id ?? generatedId,
    nodes: () => nodes,
    expanded: () => expandedModel.current,
    defaultExpanded: defaultExpanded,
    onExpandedChange: (next) => {
      const value = [...next];
      expandedModel.set(value);
      onExpandedChange?.(value);
    },
    selectionMode: () => selectionMode,
    selected: () => selectedModel.current,
    onSelectedChange: (next) => {
      const value = next;
      selectedModel.set(value);
      onSelectedChange?.(value);
    },
    selectedIds: () => selectedIdsModel.current,
    defaultSelectedIds: defaultSelectedIds,
    onSelectedIdsChange: (next) => {
      const value = [...next];
      selectedIdsModel.set(value);
      onSelectedIdsChange?.(value);
    },
    checkboxes: () => checkboxes,
    get loadChildren() {
      return loadChildren;
    },
    label: () => label,
    locale: () => env().locale,
    strings: () => env().strings?.treeView,
  }),
);
TreeViewContext.set(binding);
</script>

{#snippet nodesTree(list: ReturnType<TreeViewController["getNodes"]>)}
  {#each list ?? [] as node (node?.id)}
    <li {...partProps(binding.controller.getItemProps(node))} class="wui-tree__item">
      <div {...partProps(binding.controller.getTriggerProps(node))} class="wui-tree__node">
        <span
          {...partProps(binding.controller.getIndicatorProps(node))}
          class="wui-tree__toggle"
        >
          {#if binding.controller.isBranch(node)}
            ▶
          {/if}
        </span>{#if checkboxes}
          <input
            {...partProps(binding.controller.getCheckboxProps(node), { indeterminate: binding.controller.checkState(node) === "indeterminate" })}
            class="wui-tree__checkbox"
          />
        {/if}{#if node?.icon}
          <span aria-hidden="true" class="wui-tree__icon">
            {node?.icon}
          </span>
        {/if}<span class="wui-tree__label">
          {node?.label}
        </span>{#if binding.controller.isLoading(node?.id)}
          <span aria-hidden="true" class="wui-tree__loading">
            …
          </span>
        {/if}
      </div>{#if binding.controller.isBranch(node) && binding.controller.isExpanded(node?.id) && (!(binding.controller.childrenOf(node).length === 0))}
        <ul {...partProps(binding.controller.getBranchProps(node))} class="wui-tree__group">
          {@render nodesTree(binding.controller.childrenOf(node))}
        </ul>
      {/if}
    </li>
  {/each}
{/snippet}<ul
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-tree", className]}
  {@attach diagnosed({"name":"TreeView","visible":"TreeView"})}
>
  {@render nodesTree(binding.controller.getNodes())}
</ul>

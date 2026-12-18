<!-- Generated from packages/core/src/blueprint/components/ai/task-list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 64d7a07d216731ba -->
<!--
@component
One task: its status in words, its title, its detail, and its subtasks in a nested list. The task in progress is the current step.
-->
<script lang="ts">
import { type Task } from "@weiui/core/ai";
import { type Field, partProps } from "../../binding/core.svelte.ts";
import { TaskListContext } from "./context.ts";
import { type TaskListItemProps } from "./types.ts";

let { task, class: className, ...rest }: TaskListItemProps = $props();
const root = TaskListContext.get("TaskListItem");
</script>

{#snippet subtasks(list: NonNullable<Field<Task, "children">>)}
  {#each list ?? [] as subtask (subtask?.id)}
    <li {...partProps(root.controller.getItemProps(subtask))}>
      <span {...partProps(root.controller.getItemIconProps(subtask))}></span><span {...partProps(root.controller.getItemStatusProps(subtask))}>
        {root.controller.getStatusText(subtask?.status) === undefined ? undefined : `${root.controller.getStatusText(subtask?.status)}: `}
      </span><span {...partProps(root.controller.getItemTitleProps())}>
        {subtask?.title}
      </span>{#if subtask?.detail !== undefined}
        {" "}<span {...partProps(root.controller.getItemDetailProps())}>
          {subtask?.detail}
        </span>
      {/if}{#if subtask?.children?.length}
        <ol {...partProps(root.controller.getSublistProps())}>
          {@render subtasks(subtask?.children ?? [])}
        </ol>
      {/if}
    </li>
  {/each}
{/snippet}<li {...partProps(root.controller.getItemProps(task), rest)} class={[className]}>
  <span {...partProps(root.controller.getItemIconProps(task))}></span><span {...partProps(root.controller.getItemStatusProps(task))}>
    {root.controller.getStatusText(task?.status) === undefined ? undefined : `${root.controller.getStatusText(task?.status)}: `}
  </span><span {...partProps(root.controller.getItemTitleProps())}>
    {task?.title}
  </span>{#if task?.detail !== undefined}
    {" "}<span {...partProps(root.controller.getItemDetailProps())}>
      {task?.detail}
    </span>
  {/if}{#if task?.children?.length}
    <ol {...partProps(root.controller.getSublistProps())}>
      {@render subtasks(task?.children ?? [])}
    </ol>
  {/if}
</li>

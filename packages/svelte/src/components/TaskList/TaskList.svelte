<!-- Generated from packages/core/src/blueprint/components/ai/task-list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 785e80338aeb99d7 -->
<script lang="ts">
import { createTaskListController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { TaskListContext } from "./context.ts";
import TaskListItem from "./TaskListItem.svelte";
import { type TaskListProps } from "./types.ts";

let {
  id,
  tasks,
  label,
  announce = "failures",
  headingLevel = 3,
  children,
  class: className,
  ...rest
}: TaskListProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const binding = bindController(() =>
  createTaskListController({
    id: id ?? generatedId,
    tasks: () => tasks,
    label: () => label,
    announce: () => announce,
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
TaskListContext.set(binding);
useSync(
  () => tasks,
  (value) => binding.controller.syncTasks(value),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  <div {...partProps(binding.controller.getHeaderProps())}>
    <svelte:element
      this={`h${headingLevel}`}
      {...partProps(binding.controller.getHeadingProps())}
    >
      {binding.controller.getLabel()}
    </svelte:element>{" "}<span {...partProps(binding.controller.getProgressProps())}>
      {binding.controller.getProgressText()}
    </span>
  </div><ol {...partProps(binding.controller.getListProps())}>
    {#if children}
      {@render children()}
    {:else}
      {#each tasks as task (task?.id)}
        <TaskListItem task={task} />
      {/each}
    {/if}
  </ol>
</div>

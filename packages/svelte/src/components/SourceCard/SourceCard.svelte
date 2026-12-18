<!-- Generated from packages/core/src/blueprint/components/ai/source-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a759f32c5b347eda -->
<script lang="ts">
import { createSourceCardController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { SourceCardContext } from "./context.ts";
import { type SourceCardProps } from "./types.ts";

let {
  id,
  source,
  linkTarget = "_blank",
  allowedProtocols,
  onOpen,
  icon,
  class: className,
  ...rest
}: SourceCardProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
let rootElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createSourceCardController({
    id: id ?? generatedId,
    source: () => source,
    onOpen: onOpen !== undefined ? () => onOpen?.() : undefined,
    linkTarget: linkTarget,
    allowedProtocols: allowedProtocols,
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
SourceCardContext.set(binding);
</script>

{#if binding.controller.getElement() === "a"}
  <a
    {...partProps(binding.controller.getRootProps(), rest)}
    bind:this={rootElement}
    class={[className]}
  >
    <span {...partProps(binding.controller.getIconProps())}>
      {@render icon?.()}
    </span><span {...partProps(binding.controller.getTitleProps())}>
      {binding.controller.getTitle()}
    </span><span {...partProps(binding.controller.getKindProps())}>
      {binding.controller.getKindText()}
    </span>{#if !binding.controller.getHostProps()?.attributes?.hidden}
      <span {...partProps(binding.controller.getHostProps())}>
        {binding.controller.getHost()}
      </span>
    {/if}{#if !binding.controller.getNewTabProps()?.attributes?.hidden}
      <span {...partProps(binding.controller.getNewTabProps())}>
        {binding.controller.getNewTabText()}
      </span>
    {/if}
  </a>
{:else}
  {#if binding.controller.getElement() === "button"}
    <button
      {...partProps(binding.controller.getRootProps(), rest)}
      bind:this={rootElement}
      class={[className]}
    >
      <span {...partProps(binding.controller.getIconProps())}>
        {@render icon?.()}
      </span><span {...partProps(binding.controller.getTitleProps())}>
        {binding.controller.getTitle()}
      </span><span {...partProps(binding.controller.getKindProps())}>
        {binding.controller.getKindText()}
      </span>{#if !binding.controller.getHostProps()?.attributes?.hidden}
        <span {...partProps(binding.controller.getHostProps())}>
          {binding.controller.getHost()}
        </span>
      {/if}{#if !binding.controller.getNewTabProps()?.attributes?.hidden}
        <span {...partProps(binding.controller.getNewTabProps())}>
          {binding.controller.getNewTabText()}
        </span>
      {/if}
    </button>
  {:else}
    <div
      {...partProps(binding.controller.getRootProps(), rest)}
      bind:this={rootElement}
      class={[className]}
    >
      <span {...partProps(binding.controller.getIconProps())}>
        {@render icon?.()}
      </span><span {...partProps(binding.controller.getTitleProps())}>
        {binding.controller.getTitle()}
      </span><span {...partProps(binding.controller.getKindProps())}>
        {binding.controller.getKindText()}
      </span>{#if !binding.controller.getHostProps()?.attributes?.hidden}
        <span {...partProps(binding.controller.getHostProps())}>
          {binding.controller.getHost()}
        </span>
      {/if}{#if !binding.controller.getNewTabProps()?.attributes?.hidden}
        <span {...partProps(binding.controller.getNewTabProps())}>
          {binding.controller.getNewTabText()}
        </span>
      {/if}
    </div>
  {/if}
{/if}

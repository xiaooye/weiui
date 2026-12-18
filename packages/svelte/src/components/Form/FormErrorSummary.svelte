<!-- Generated from packages/core/src/blueprint/components/form.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated bd9d479e9140f10f -->
<!--
@component
The errors of the enclosing `Form`, after a submit has failed: a heading and a link to each invalid control. Hidden while there are none.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { FormContext } from "./context.ts";
import { type FormErrorSummaryProps } from "./types.ts";

let { title, class: className, ...rest }: FormErrorSummaryProps = $props();
const root = FormContext.get("FormErrorSummary");
</script>

<div
  {...partProps(root.controller.getSummaryProps(), rest)}
  class={["wui-form-summary", className]}
>
  <p {...partProps(root.controller.getSummaryTitleProps())} class="wui-form-summary__title">
    {#if typeof title === "function"}
      {@render title()}
    {:else}
      {(typeof title === "function" ? undefined : title) ?? root.controller.getSummaryText()}
    {/if}
  </p><ul class="wui-form-summary__list">
    {#each root.state.formErrors as message (message)}
      <li>
        {message}
      </li>
    {/each}{#each root.controller.getErrors() as error (error?.name)}
      <li>
        <a {...partProps(root.controller.getSummaryLinkProps(error?.name))}>
          {error?.message}
        </a>
      </li>
    {/each}
  </ul>
</div>

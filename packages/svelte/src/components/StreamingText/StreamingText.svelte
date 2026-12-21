<!-- Generated from packages/core/src/blueprint/components/ai/streaming-text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5cb71030e6ee3d26 -->
<!--
@component
Give it the text so far and whether more is coming. The `code` slot replaces how a fence renders (`{ code, language, streaming }`), the `citation` slot a citation (`{ citation }`).
-->
<script lang="ts">
import {
  type Block,
  createStreamingTextController,
  fenceCode,
  tableCellAlign,
  tightItemInlines,
} from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, type Entry, type Field, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import CodeBlock from "../CodeBlock/CodeBlock.svelte";
import { MessageContext } from "../Message/context.ts";
import { StreamingTextContext } from "./context.ts";
import { type StreamingTextProps } from "./types.ts";

let {
  id,
  streaming = false,
  markdown = true,
  citations,
  sourceNumbers,
  headingOffset = 2,
  linkTarget = "_blank",
  allowedProtocols,
  linkHost = "mismatch",
  allowImage,
  announceInterval = 1500,
  announcePause = 1000,
  text,
  announce,
  citation,
  code,
  class: className,
  ...rest
}: StreamingTextProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const messageContext = MessageContext.optional();
const binding = bindController(
  () =>
    createStreamingTextController({
      id: id ?? generatedId,
      initialText: text ?? "",
      streaming: () => streaming,
      markdown: () => markdown,
      citations: () => citations,
      sourceNumbers: () => sourceNumbers,
      headingOffset: headingOffset,
      linkTarget: linkTarget,
      allowedProtocols: allowedProtocols,
      linkHost: linkHost,
      get allowImage() {
        return allowImage;
      },
      announce: () => announce ?? env().announce,
      announceInterval: announceInterval,
      announcePause: announcePause,
      strings: () => env().strings?.ai,
      locale: () => env().locale,
      announcer: env().announcer,
      reducedMotion: () => envReducedMotion(),
    }),
  (controller) => controller.dispose(),
);
StreamingTextContext.set(binding);
useSync(
  () => text ?? "",
  (value) => binding.controller.setText(value),
);
useSync(
  () => streaming ?? false,
  (value) => binding.controller.syncStreaming(value),
);
whileOn(
  () => messageContext?.controller !== undefined,
  () => messageContext?.controller?.whenArrived(binding.controller.arrived),
);
</script>

{#snippet inlines(list: Field<Entry<readonly Block[]>, "inlines">)}
  {#each list ?? [] as node (node?.key)}
    {#if node?.type === "text"}
      {node?.text}
    {/if}{#if node?.type === "strong"}
      <strong>
        {@render inlines(node?.children)}
      </strong>
    {/if}{#if node?.type === "emphasis"}
      <em>
        {@render inlines(node?.children)}
      </em>
    {/if}{#if node?.type === "strike"}
      <s>
        {@render inlines(node?.children)}
      </s>
    {/if}{#if node?.type === "code"}
      <code>
        {node?.text}
      </code>
    {/if}{#if node?.type === "break"}
      <br />
    {/if}{#if node?.type === "imageText"}
      {binding.controller.getImageText(node?.alt)}
    {/if}{#if node?.type === "image"}
      <img {...partProps(binding.controller.getImageProps(node), { alt: node?.alt })} />
    {/if}{#if node?.type === "citation"}
      {#if citation}
        {@render citation({ citation: node })}
      {:else}
        {binding.controller.getCitationText(node)}
      {/if}
    {/if}{#if node?.type === "link"}
      <a {...partProps(binding.controller.getLinkProps(node))}>
        {@render inlines(node?.children)}{#if node?.newTab}
          <span {...partProps(binding.controller.getNewTabProps())}>
            {binding.controller.getNewTabText() === undefined ? undefined : ` ${binding.controller.getNewTabText()}`}
          </span>
        {/if}
      </a>{#if !(node?.host === null)}
        {" "}<span {...partProps(binding.controller.getHostProps())}>
          {node?.host === undefined ? undefined : `(${node?.host})`}
        </span>
      {/if}
    {/if}
  {/each}
{/snippet}{#snippet blocks(list: readonly Block[])}
  {#each list ?? [] as block (block?.key)}
    {#if block?.kind === "paragraph"}
      <p {...partProps(binding.controller.getBlockProps(block))}>
        {@render inlines(block?.inlines)}{#if block === binding.controller.getCaretBlock()}
          <span {...partProps(binding.controller.getCaretProps())}></span>
        {/if}
      </p>
    {/if}{#if (block?.kind === "heading") && (block?.level === 1)}
      <h1 {...partProps(binding.controller.getBlockProps(block))}>
        {@render inlines(block?.inlines)}{#if block === binding.controller.getCaretBlock()}
          <span {...partProps(binding.controller.getCaretProps())}></span>
        {/if}
      </h1>
    {/if}{#if (block?.kind === "heading") && (block?.level === 2)}
      <h2 {...partProps(binding.controller.getBlockProps(block))}>
        {@render inlines(block?.inlines)}{#if block === binding.controller.getCaretBlock()}
          <span {...partProps(binding.controller.getCaretProps())}></span>
        {/if}
      </h2>
    {/if}{#if (block?.kind === "heading") && (block?.level === 3)}
      <h3 {...partProps(binding.controller.getBlockProps(block))}>
        {@render inlines(block?.inlines)}{#if block === binding.controller.getCaretBlock()}
          <span {...partProps(binding.controller.getCaretProps())}></span>
        {/if}
      </h3>
    {/if}{#if (block?.kind === "heading") && (block?.level === 4)}
      <h4 {...partProps(binding.controller.getBlockProps(block))}>
        {@render inlines(block?.inlines)}{#if block === binding.controller.getCaretBlock()}
          <span {...partProps(binding.controller.getCaretProps())}></span>
        {/if}
      </h4>
    {/if}{#if (block?.kind === "heading") && (block?.level === 5)}
      <h5 {...partProps(binding.controller.getBlockProps(block))}>
        {@render inlines(block?.inlines)}{#if block === binding.controller.getCaretBlock()}
          <span {...partProps(binding.controller.getCaretProps())}></span>
        {/if}
      </h5>
    {/if}{#if (block?.kind === "heading") && (block?.level === 6)}
      <h6 {...partProps(binding.controller.getBlockProps(block))}>
        {@render inlines(block?.inlines)}{#if block === binding.controller.getCaretBlock()}
          <span {...partProps(binding.controller.getCaretProps())}></span>
        {/if}
      </h6>
    {/if}{#if block?.kind === "code"}
      {#if code}
        {@render code({ code: fenceCode(block), language: block?.language, streaming: !block?.closed })}
      {:else}
        <CodeBlock code={fenceCode(block)} language={block?.language} streaming={!block?.closed} />
      {/if}
    {/if}{#if block?.kind === "blockquote"}
      <blockquote {...partProps(binding.controller.getBlockProps(block))}>
        {@render blocks(block?.blocks)}
      </blockquote>
    {/if}{#if block?.kind === "list"}
      {#if block?.ordered}
        <ol {...partProps(binding.controller.getBlockProps(block))}>
          {#each block?.items ?? [] as entry (entry?.key)}
            <li>
              {#if tightItemInlines(block, entry) !== undefined}
                {@render inlines(tightItemInlines(block, entry) ?? [])}
              {:else}
                {@render blocks(entry?.blocks)}
              {/if}
            </li>
          {/each}
        </ol>
      {:else}
        <ul {...partProps(binding.controller.getBlockProps(block))}>
          {#each block?.items ?? [] as entry (entry?.key)}
            <li>
              {#if tightItemInlines(block, entry) !== undefined}
                {@render inlines(tightItemInlines(block, entry) ?? [])}
              {:else}
                {@render blocks(entry?.blocks)}
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    {/if}{#if block?.kind === "table"}
      <table {...partProps(binding.controller.getBlockProps(block))}>
        <thead>
          <tr>
            {#each block?.head ?? [] as cell, column (cell?.key)}
              <th scope="col" style:text-align={tableCellAlign(block, column)}>
                {@render inlines(cell?.inlines)}
              </th>
            {/each}
          </tr>
        </thead><tbody>
          {#each block?.rows ?? [] as row (row?.key)}
            <tr>
              {#each row?.cells ?? [] as cell, column (cell?.key)}
                <td style:text-align={tableCellAlign(block, column)}>
                  {@render inlines(cell?.inlines)}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}{#if block?.kind === "thematicBreak"}
      <hr {...partProps(binding.controller.getBlockProps(block))} />
    {/if}
  {/each}
{/snippet}<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={[className]}
  {@attach diagnosed({"image":"StreamingText"})}
>
  {@render blocks(binding.controller.getBlocks())}{#if binding.state.streaming && (!(binding.controller.getCaretBlock() !== undefined))}
    <span {...partProps(binding.controller.getCaretProps())}></span>
  {/if}
</div>

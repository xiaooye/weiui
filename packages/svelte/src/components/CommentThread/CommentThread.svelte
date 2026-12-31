<!-- Generated from packages/core/src/blueprint/components/comment-thread.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c2b9cc7a8c311409 -->
<!--
@component
Comments and the answers to them, however deep and however many: only those near the view are on the page. It stands in a ScrollArea.
-->
<script lang="ts">
import {
  commentThreadStrings as commentThreadDefaults,
  createCommentThreadController,
  readDirection,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { ScrollAreaContext } from "../ScrollArea/context.ts";
import { CommentThreadContext } from "./context.ts";
import { type CommentThreadProps } from "./types.ts";

let {
  comments,
  label,
  openLevels,
  firstReply = false,
  onAuthor,
  folds = $bindable(),
  defaultFolds,
  sorts,
  sort = $bindable(),
  defaultSort,
  branch = $bindable(),
  defaultBranch,
  onLoadMore,
  estimateSize,
  overscan = 1,
  branches = false,
  hideNext = false,
  hideHeader = false,
  onFoldsChange,
  onSortChange,
  onBranchChange,
  onReachEnd,
  avatar,
  byline,
  children,
  actions,
  class: className,
  ...rest
}: CommentThreadProps = $props();
const env = useConfig();
const scrollAreaContext = ScrollAreaContext.optional();
let listElement: HTMLElement | null = $state(null);
const foldsModel = ownerModel(
  () => folds,
  (next) => (folds = next),
);
const sortModel = ownerModel(
  () => sort,
  (next) => (sort = next),
);
const branchModel = ownerModel(
  () => branch,
  (next) => (branch = next),
);
const binding = bindController(() =>
  createCommentThreadController({
    comments: () => comments,
    label: () => label,
    openLevels: () => openLevels,
    firstReply: () => firstReply,
    get onAuthor() {
      return onAuthor;
    },
    folds: () => foldsModel.current,
    defaultFolds: defaultFolds,
    onFoldsChange: (next) => {
      const value = next;
      foldsModel.set(value);
      onFoldsChange?.(value);
    },
    sorts: () => sorts,
    sort: () => sortModel.current,
    defaultSort: defaultSort,
    onSortChange: (next) => {
      const value = next;
      sortModel.set(value);
      onSortChange?.(value);
    },
    branch: () => branchModel.current,
    defaultBranch: defaultBranch,
    onBranchChange: (next) => {
      const value = next;
      branchModel.set(value);
      onBranchChange?.(value);
    },
    get onLoadMore() {
      return onLoadMore;
    },
    onReachEnd: () => onReachEnd?.(),
    get estimateSize() {
      return estimateSize;
    },
    overscan: () => overscan,
    area: () => scrollAreaContext?.controller,
    direction: readDirection,
    locale: () => env().locale,
    strings: () => env().strings?.commentThread,
  }),
);
CommentThreadContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.observe(listElement),
);
useSync(
  () => binding.controller.getRevision(),
  () => binding.controller.rendered(),
);
export const scrollToComment = binding.controller.scrollToComment;
export const jump = binding.controller.jump;
</script>

<section
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-comment-thread", className]}
>
  {#if binding.controller.getBranch() !== undefined}
    <div class={["wui-comment-thread__header", "wui-comment-thread__header--branch"]}>
      <button {...partProps(binding.controller.getAllProps())} class="wui-comment__button">
        {stringsOf(env, "commentThread", commentThreadDefaults).all}
      </button>
    </div>
  {/if}{#if (!hideHeader) && (!(binding.controller.getBranch() !== undefined))}
    <div class="wui-comment-thread__header">
      <span class="wui-comment-thread__count">
        {binding.controller.getCountText()}
      </span>{#if binding.controller.getSorts()?.[0] !== undefined}
        <div
          {...partProps(binding.controller.getSortsProps())}
          class="wui-comment-thread__sorts"
        >
          {#each binding.controller.getSorts() as choice (choice?.value)}
            <button
              {...partProps(binding.controller.getSortProps(choice))}
              class="wui-comment-thread__sort"
            >
              {choice?.label}
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/if}<div
    {...partProps(binding.controller.getListProps())}
    bind:this={listElement}
    class="wui-virtual-list"
  >
    {#each binding.controller.getRows() as row (row?.key)}
      <div {...partProps(binding.controller.getItemProps(row))} class="wui-virtual-list__item">
        <div
          {...partProps(binding.controller.getRowProps(row))}
          class={["wui-virtual-list__row", "wui-comment"]}
        >
          {#each binding.controller.getLines(row) as line (line?.id)}
            <button
              {...partProps(binding.controller.getLineProps(line))}
              class="wui-comment__line"
            ></button>
          {/each}{#if row?.kind === "more"}
            <button
              {...partProps(binding.controller.getMoreProps(row))}
              class="wui-comment__button"
            >
              {binding.controller.getMoreLabel(row)}
            </button>
          {:else}
            <div class="wui-comment__main">
              {#if avatar !== undefined}
                <div class="wui-comment__avatar">
                  {@render avatar?.({ comment: row?.comment })}
                </div>
              {/if}<div class="wui-comment__byline">
                {#if row?.comment?.author !== undefined}
                  {#if row?.comment?.authorHref !== undefined}
                    <a
                      {...partProps(binding.controller.getAuthorProps(row))}
                      class="wui-comment__author"
                    >
                      {row?.comment?.author}
                    </a>
                  {:else}
                    {#if binding.controller.hasAuthorPress()}
                      <button
                        {...partProps(binding.controller.getAuthorProps(row))}
                        class="wui-comment__author"
                      >
                        {row?.comment?.author}
                      </button>
                    {:else}
                      {#if row?.comment?.author !== undefined}
                        <span class="wui-comment__author">
                          {row?.comment?.author}
                        </span>
                      {/if}
                    {/if}
                  {/if}
                {/if}{#if row?.comment?.writer}
                  <span class="wui-comment__writer">
                    {stringsOf(env, "commentThread", commentThreadDefaults).writer}
                  </span>
                {/if}{#if binding.controller.getReplyText(row) !== undefined}
                  <span
                    class={[
                      "wui-comment__to",
                      (binding.controller.getDepth(row) === "narrow") && "wui-comment__to--narrow",
                      (binding.controller.getDepth(row) === "wide") && "wui-comment__to--wide",
                    ]}
                  >
                    {binding.controller.getReplyText(row)}
                  </span>
                {/if}{#if row?.comment?.time !== undefined}
                  <span class="wui-comment__time">
                    {row?.comment?.time}
                  </span>
                {/if}{#if byline !== undefined}
                  {@render byline?.({ comment: row?.comment })}
                {/if}
              </div><div class="wui-comment__body">
                {#if children !== undefined}
                  {@render children?.({ comment: row?.comment })}
                {:else}
                  {row?.comment?.text}
                {/if}
              </div><div class="wui-comment__foot">
                {#if row?.comment?.facts !== undefined}
                  <span class="wui-comment__facts">
                    {row?.comment?.facts}
                  </span>
                {/if}{#if binding.controller.hasReplies(row)}
                  <button
                    {...partProps(binding.controller.getFoldProps(row))}
                    class="wui-comment__button"
                  >
                    {binding.controller.getFoldLabel(row)}
                  </button>
                {/if}{#if branches && binding.controller.hasReplies(row)}
                  <button
                    {...partProps(binding.controller.getBranchProps(row))}
                    class="wui-comment__button"
                  >
                    {stringsOf(env, "commentThread", commentThreadDefaults).branch}
                  </button>
                {/if}{#if actions !== undefined}
                  {@render actions?.({ comment: row?.comment })}
                {/if}
              </div>
            </div>
          {/if}
        </div>
      </div>
    {/each}
  </div>{#if binding.controller.canJump() && (!hideNext)}
    <button {...partProps(binding.controller.getNextProps())} class="wui-comment-thread__next">
      {stringsOf(env, "commentThread", commentThreadDefaults).next}
    </button>
  {/if}
</section>

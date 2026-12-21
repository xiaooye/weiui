<!-- Generated from packages/core/src/blueprint/components/pagination.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated feaaf663aba14c19 -->
<script lang="ts">
import {
  createPaginationController,
  formatFor,
  paginationStrings as paginationDefaults,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { PaginationContext } from "./context.ts";
import { type PaginationProps } from "./types.ts";

let {
  id,
  totalPages = 1,
  siblingCount = 1,
  page = $bindable(),
  defaultPage = 1,
  pageSize = $bindable(),
  defaultPageSize,
  total,
  size = "md",
  showFirstLast = false,
  showTotal = false,
  jumpInput = false,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
  class: className,
  ...rest
}: PaginationProps = $props();
const env = useConfig();
const generatedId = $props.id();
const pageModel = ownerModel(
  () => page,
  (next) => (page = next),
);
const pageSizeModel = ownerModel(
  () => pageSize,
  (next) => (pageSize = next),
);
const binding = bindController(() =>
  createPaginationController({
    id: id ?? generatedId,
    totalPages: () => totalPages,
    siblingCount: () => siblingCount,
    page: () => pageModel.current,
    defaultPage: defaultPage,
    onPageChange: (next) => {
      const value = next;
      pageModel.set(value);
      onPageChange?.(value);
    },
    pageSize: () => pageSizeModel.current,
    defaultPageSize: defaultPageSize,
    onPageSizeChange: (next) => {
      const value = next;
      pageSizeModel.set(value);
      onPageSizeChange?.(value);
    },
    total: () => total,
    size: size,
    locale: () => env().locale,
    strings: () => env().strings?.pagination,
  }),
);
PaginationContext.set(binding);
</script>

<nav
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-pagination", className]}
>
  {#if showTotal && (binding.controller.getRangeText() !== undefined)}
    <span class="wui-pagination__total">
      {binding.controller.getRangeText()}
    </span>
  {/if}{#if showFirstLast}
    <button {...partProps(binding.controller.getFirstProps())} class="wui-pagination__btn">
      «
    </button>
  {/if}<button {...partProps(binding.controller.getPreviousProps())} class="wui-pagination__btn">
    ‹
  </button>{#each binding.controller.getPageItems() as entry ((entry?.type === "page") ? entry?.page === undefined ? undefined : `${entry?.page}` : entry?.side === undefined ? undefined : `gap-${entry?.side}`)}
    {#if entry?.type === "page"}
      <button
        {...partProps(binding.controller.getItemProps(entry?.page))}
        class="wui-pagination__btn"
      >
        {formatFor(env().locale)?.number(entry?.page)}
      </button>
    {:else}
      <span
        {...partProps(binding.controller.getEllipsisProps())}
        class="wui-pagination__ellipsis"
      >
        …
      </span>
    {/if}
  {/each}<button {...partProps(binding.controller.getNextProps())} class="wui-pagination__btn">
    ›
  </button>{#if showFirstLast}
    <button {...partProps(binding.controller.getLastProps())} class="wui-pagination__btn">
      »
    </button>
  {/if}{#if pageSizeOptions !== undefined}
    <label class="wui-pagination__page-size">
      <span class="wui-pagination__page-size-label">
        {stringsOf(env, "pagination", paginationDefaults).pageSizeLabel}
      </span><select
        {...partProps(binding.controller.getPageSizeSelectProps())}
        class="wui-pagination__page-size-select"
      >
        {#each pageSizeOptions as option (option)}
          <option value={option}>
            {option}
          </option>
        {/each}
      </select>
    </label>
  {/if}{#if jumpInput}
    <span class="wui-pagination__jump">
      <span class="wui-pagination__jump-label">
        {stringsOf(env, "pagination", paginationDefaults).jumpLabel}
      </span><input
        {...partProps(binding.controller.getJumpInputProps())}
        class="wui-pagination__jump-input"
      />
    </span>
  {/if}
</nav>

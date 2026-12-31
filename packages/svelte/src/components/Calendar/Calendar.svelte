<!-- Generated from packages/core/src/blueprint/components/calendar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ccb88cbcfc6707e0 -->
<script lang="ts">
import { createCalendarController, readDirection } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useFocusApply, useSync } from "../../binding/page.svelte.ts";
import { CalendarContext } from "./context.ts";
import { type CalendarProps } from "./types.ts";

let {
  id,
  mode = "single",
  granularity = "day",
  value = $bindable(),
  defaultValue,
  range,
  onRangeChange,
  openEnded = false,
  min,
  max,
  isDateDisabled,
  disabled = false,
  firstDayOfWeek = 0,
  label,
  yearRange,
  monthChoice = false,
  autoFocus = false,
  locale,
  onValueChange,
  day,
  class: className,
  ...rest
}: CalendarProps = $props();
const env = useConfig();
const generatedId = $props.id();
let elementElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createCalendarController({
    id: id ?? generatedId,
    mode: () => mode,
    granularity: () => granularity,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    range: () => range,
    get onRangeChange() {
      return onRangeChange;
    },
    openEnded: () => openEnded,
    min: () => min,
    max: () => max,
    get isDateDisabled() {
      return isDateDisabled;
    },
    disabled: () => disabled,
    firstDayOfWeek: () => firstDayOfWeek,
    label: () => label,
    yearRange: () => yearRange,
    monthChoice: () => monthChoice,
    autoFocus: autoFocus,
    direction: readDirection,
    locale: () => locale ?? env().locale,
    strings: () => env().strings?.calendar,
  }),
);
CalendarContext.set(binding);
useSync(
  () => valueModel.current ?? binding.controller.getValue(),
  (value) => binding.controller.followValue(value),
);
useFocusApply(
  () => binding.state.focusPending,
  () => elementElement,
  { call: (element) => binding.controller.applyFocus(element) },
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-calendar", className]}
>
  <div {...partProps(binding.controller.getHeaderProps())} class="wui-calendar__header">
    <button
      {...partProps(binding.controller.getPreviousTriggerProps())}
      class="wui-calendar__nav"
    >
      ‹
    </button>{#if monthChoice}
      <div class="wui-calendar__dropdowns">
        {#if !(granularity === "month")}
          <select
            {...partProps(binding.controller.getMonthSelectProps())}
            class="wui-calendar__select"
          >
            {#each binding.controller.getMonthOptions() as option (option?.month)}
              <option value={option?.month}>
                {option?.label}
              </option>
            {/each}
          </select>
        {/if}<select
          {...partProps(binding.controller.getYearSelectProps())}
          class="wui-calendar__select"
        >
          {#each binding.controller.getYearOptions() as year (year)}
            <option value={year}>
              {year}
            </option>
          {/each}
        </select>
      </div>
    {:else}
      <span {...partProps(binding.controller.getTitleProps())} class="wui-calendar__title">
        {binding.controller.getMonthLabel()}
      </span>
    {/if}<button {...partProps(binding.controller.getNextTriggerProps())} class="wui-calendar__nav">
      ›
    </button>
  </div><table {...partProps(binding.controller.getGridProps())} class="wui-calendar__grid">
    {#if !(granularity === "month")}
      <thead>
        <tr>
          {#each binding.controller.getWeekdays() as weekday (weekday?.day)}
            <th
              {...partProps(binding.controller.getWeekdayProps(weekday))}
              class="wui-calendar__weekday"
            >
              {weekday?.label}
            </th>
          {/each}
        </tr>
      </thead>
    {/if}<tbody>
      {#each binding.controller.getWeeks() as week (week?.key)}
        <tr>
          {#each week?.days ?? [] as date (date?.toISOString())}
            <td {...partProps(binding.controller.getCellProps(date))} class="wui-calendar__day">
              <button
                {...partProps(binding.controller.getDayProps(date))}
                class="wui-calendar__day-btn"
              >
                {#if day}
                  {@render day({ date: date, state: binding.controller.getDayState(date) })}
                {:else}
                  {binding.controller.getDayLabel(date)}
                {/if}
              </button>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

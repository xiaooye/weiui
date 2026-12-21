/*
 * Vue's fixtures for the scenarios of the controls that pick from a range — sliders, ratings,
 * toggle groups, splitters and a pagination (`radio-group` is the pilot's).
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, computed, ref } from "vue";
import { fixture } from "./shared";

export const rangesFixtures: Partial<Record<FixtureName, Component>> = {
  slider: fixture(
    `
    <FormHarness>
      <Slider label="Volume" :default-value="[40]" name="volume" />
      <Slider
        label="Price"
        :min="0"
        :max="1000"
        :step="10"
        :default-value="[200, 800]"
        :format-value-text="dollars"
        name="price"
      />
      <Slider label="Treble" orientation="vertical" :min="-12" :max="12" :default-value="[0]" />
      <Slider label="Brightness" :default-value="[50]" disabled />
    </FormHarness>
  `,
    () => ({ dollars: (value: number) => `$${value}` }),
  ),
  rating: fixture(`
    <FormHarness>
      <Rating label="Quality" :default-value="3" name="quality" />
      <Rating label="Service" :default-value="4" read-only />
      <Rating label="Value" :default-value="2" disabled />
    </FormHarness>
  `),
  "toggle-group": fixture(`
    <FormHarness>
      <ToggleGroup label="Alignment" name="align" :default-value="['left']">
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
        <ToggleGroupItem value="center">Center</ToggleGroupItem>
        <ToggleGroupItem value="justify" disabled>Justify</ToggleGroupItem>
        <ToggleGroupItem value="right">Right</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup label="Formatting" type="multiple" name="format">
        <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
        <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
        <ToggleGroupItem value="underline">Underline</ToggleGroupItem>
      </ToggleGroup>
    </FormHarness>
  `),
  splitter: fixture(`
    <button type="button">Before</button>
    <Splitter>
      <SplitterPanel :default-size="30" :min-size="20" :max-size="60" collapsible>
        Navigation pane
      </SplitterPanel>
      <SplitterPanel :min-size="10" :max-size="90">Content pane</SplitterPanel>
    </Splitter>
    <button type="button">After</button>
  `),
  "splitter-vertical": fixture(`
    <Splitter orientation="vertical">
      <SplitterPanel :default-size="60" :min-size="10" :max-size="90">Editor pane</SplitterPanel>
      <SplitterPanel :min-size="10" :max-size="90">Terminal pane</SplitterPanel>
    </Splitter>
    <button type="button">After</button>
  `),
  pagination: fixture(
    `
    <Pagination
      v-model:page="page"
      :total-pages="totalPages"
      show-first-last
      jump-input
      show-total
      :total="95"
      :page-size="pageSize"
      :page-size-options="[10, 25, 50]"
      @update:page-size="resize"
    />
    <button type="button">After</button>
  `,
    () => {
      const page = ref(1);
      const pageSize = ref(10);
      const totalPages = computed(() => Math.ceil(95 / pageSize.value));
      const resize = (size: number) => {
        pageSize.value = size;
        page.value = 1;
      };
      return { page, pageSize, totalPages, resize };
    },
  ),
};

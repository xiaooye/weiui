/*
 * React's fixtures for the ranges group's scenarios (`@weiui/scenarios`, `rangesFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */
import type { RangesFixtureName } from "@weiui/scenarios";
import { type ComponentType, useState } from "react";
import { Pagination } from "../../components/Pagination";
import { RadioGroup, RadioGroupItem } from "../../components/RadioGroup";
import { Rating } from "../../components/Rating";
import { Slider } from "../../components/Slider";
import { Splitter, SplitterPanel } from "../../components/Splitter";
import { ToggleGroup, ToggleGroupItem } from "../../components/ToggleGroup";
import { FormHarness } from "./fixtures-harness";

function SliderFixture() {
  return (
    <FormHarness>
      <Slider label="Volume" defaultValue={40} name="volume" />
      <Slider
        label="Price"
        min={0}
        max={1000}
        step={10}
        defaultValue={[200, 800]}
        formatValueText={(value) => `$${value}`}
        name="price"
      />
      <Slider label="Treble" orientation="vertical" min={-12} max={12} defaultValue={0} />
      <Slider label="Brightness" defaultValue={50} disabled />
    </FormHarness>
  );
}

function RatingFixture() {
  return (
    <FormHarness>
      <Rating label="Quality" defaultValue={3} name="quality" />
      <Rating label="Service" defaultValue={4} readOnly />
      <Rating label="Value" defaultValue={2} disabled />
    </FormHarness>
  );
}

function RadioGroupFixture() {
  return (
    <FormHarness>
      <RadioGroup aria-label="Delivery" name="delivery" defaultValue="standard">
        <RadioGroupItem value="standard" label="Standard" />
        <RadioGroupItem value="express" label="Express" description="Arrives tomorrow." />
        <RadioGroupItem value="pickup" label="Pickup" disabled />
        <RadioGroupItem value="overnight" label="Overnight" />
      </RadioGroup>
      <RadioGroup aria-label="Gift wrap" name="gift">
        <RadioGroupItem value="yes" label="Yes" />
        <RadioGroupItem value="no" label="No" />
      </RadioGroup>
    </FormHarness>
  );
}

function ToggleGroupFixture() {
  return (
    <FormHarness>
      <ToggleGroup label="Alignment" name="align" defaultValue="left">
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
        <ToggleGroupItem value="center">Center</ToggleGroupItem>
        <ToggleGroupItem value="justify" disabled>
          Justify
        </ToggleGroupItem>
        <ToggleGroupItem value="right">Right</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup label="Formatting" type="multiple" name="format">
        <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
        <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
        <ToggleGroupItem value="underline">Underline</ToggleGroupItem>
      </ToggleGroup>
    </FormHarness>
  );
}

function SplitterFixture() {
  return (
    <>
      <button type="button">Before</button>
      <Splitter>
        <SplitterPanel defaultSize={30} minSize={20} maxSize={60} collapsible>
          Navigation pane
        </SplitterPanel>
        <SplitterPanel minSize={10} maxSize={90}>
          Content pane
        </SplitterPanel>
      </Splitter>
      <button type="button">After</button>
    </>
  );
}

function SplitterVerticalFixture() {
  return (
    <>
      <Splitter orientation="vertical">
        <SplitterPanel defaultSize={60} minSize={10} maxSize={90}>
          Editor pane
        </SplitterPanel>
        <SplitterPanel minSize={10} maxSize={90}>
          Terminal pane
        </SplitterPanel>
      </Splitter>
      <button type="button">After</button>
    </>
  );
}

function PaginationFixture() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  return (
    <>
      <Pagination
        page={page}
        totalPages={Math.ceil(95 / pageSize)}
        onPageChange={setPage}
        showFirstLast
        jumpInput
        showTotal
        total={95}
        pageSize={pageSize}
        pageSizeOptions={[10, 25, 50]}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
      <button type="button">After</button>
    </>
  );
}

export const rangesFixtures: Record<RangesFixtureName, ComponentType> = {
  slider: SliderFixture,
  rating: RatingFixture,
  "radio-group": RadioGroupFixture,
  "toggle-group": ToggleGroupFixture,
  splitter: SplitterFixture,
  "splitter-vertical": SplitterVerticalFixture,
  pagination: PaginationFixture,
};

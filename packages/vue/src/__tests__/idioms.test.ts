/*
 * Vue's own conventions on top of Core: `v-model` and named models, scoped slots, attribute
 * fallthrough onto the root part. Behavior itself is the scenarios' to check.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Component, createApp, defineComponent, nextTick, ref } from "vue";
import * as WeiUI from "../index";

const components = Object.fromEntries(
  Object.entries(WeiUI).filter(([name]) => /^[A-Z]/.test(name)),
) as Record<string, Component>;

async function mount(template: string, setup: () => Record<string, unknown> = () => ({})) {
  const container = document.createElement("div");
  document.body.append(container);
  const app = createApp(defineComponent({ components, setup, template }));
  app.mount(container);
  await nextTick();
  return container;
}

const click = async (element: Element | null) => {
  (element as HTMLElement).click();
  await nextTick();
};

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("Vue idioms", () => {
  it("v-model holds the value: a click reports it, and the owner's value is what shows", async () => {
    const tab = ref("one");
    const container = await mount(
      `<Tabs v-model="tab">
        <TabsList aria-label="T"><TabsTrigger value="one">One</TabsTrigger><TabsTrigger value="two">Two</TabsTrigger></TabsList>
        <TabsContent value="one">1</TabsContent><TabsContent value="two">2</TabsContent>
      </Tabs>`,
      () => ({ tab }),
    );
    await click(container.querySelectorAll('[role="tab"]')[1] ?? null);
    expect(tab.value).toBe("two");
    tab.value = "one";
    await nextTick();
    expect(container.querySelector('[aria-selected="true"]')?.textContent).toBe("One");
  });

  it("a named model, v-model:open, opens and closes a dialog from either side", async () => {
    const open = ref(false);
    await mount(
      `<Dialog v-model:open="open">
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent inline><DialogTitle>Edit</DialogTitle><DialogClose>Done</DialogClose></DialogContent>
      </Dialog>`,
      () => ({ open }),
    );
    await click(document.querySelector('[aria-haspopup="dialog"]'));
    expect(open.value).toBe(true);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    open.value = false;
    await nextTick();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("a checkbox the owner holds shows the owner's state, even after the browser toggled it", async () => {
    const checked = ref(false);
    const container = await mount(`<Checkbox label="Keep" :checked="checked" />`, () => ({
      checked,
    }));
    const input = container.querySelector("input") as HTMLInputElement;
    await click(input);
    await nextTick();
    expect(input.checked).toBe(false);
  });

  it("scoped slots expose the state, and attributes fall through onto the root part", async () => {
    const container = await mount(
      `<Select default-value="b" class="mine" data-test="root" v-slot="{ value, open }">
        <p>{{ value }} {{ open }}</p>
        <SelectTrigger aria-label="Letter"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="a">A</SelectItem><SelectItem value="b">B</SelectItem></SelectContent>
      </Select>`,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.test).toBe("root");
    expect(root.className).toBe("wui-select mine");
    expect(container.querySelector("p")?.textContent).toBe("b false");
    expect(container.querySelector('[role="combobox"]')?.textContent).toBe("B");
  });

  it("a tooltip waits out its openDelay", async () => {
    vi.useFakeTimers();
    const container = await mount(
      `<Tooltip :open-delay="300"><TooltipTrigger><button type="button">Save</button></TooltipTrigger><TooltipContent>Saves</TooltipContent></Tooltip>`,
    );
    container.querySelector("button")?.dispatchEvent(new Event("pointerenter"));
    await nextTick();
    // Rendered only while it shows, moved to the end of the page where there is no top layer.
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    vi.advanceTimersByTime(300);
    await nextTick();
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe("Saves");
  });

  it("a TooltipProvider gives its tooltips its open delay", async () => {
    vi.useFakeTimers();
    const container = await mount(
      `<TooltipProvider :open-delay="500"><Tooltip><TooltipTrigger><button type="button">Save</button></TooltipTrigger><TooltipContent>Saves</TooltipContent></Tooltip></TooltipProvider>`,
    );
    container.querySelector("button")?.dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(499);
    await nextTick();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe("Saves");
  });

  it("a part outside its root says where it belongs", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() =>
      createApp(WeiUI.SelectItem, { value: "a" }).mount(document.createElement("div")),
    ).toThrow(/WUI101.*within <Select>, but SelectItem was rendered outside it/);
    warn.mockRestore();
  });
});

describe("asChild", () => {
  it("renders the consumer's element with the part's props, keeping its own content", async () => {
    const page = await mount(
      `<Button as-child disabled variant="outline"><a href="#docs">Docs</a></Button>`,
    );
    const link = page.querySelector("a");
    expect(page.querySelector("button")).toBeNull();
    expect(link?.textContent).toBe("Docs");
    expect(link?.classList.contains("wui-button")).toBe(true);
    expect(link?.classList.contains("wui-button--outline")).toBe(true);
    expect(link?.hasAttribute("data-disabled")).toBe(true);
    expect(link?.getAttribute("href")).toBe("#docs");
  });
});

describe("Field", () => {
  const filled = {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value: unknown) =>
        value === "" ? { issues: [{ message: "Required" }] } : { value },
    },
  };

  it("checks a lone field's `validate` as focus leaves its control", async () => {
    const page = await mount(
      `<Field :validate="schema"><FieldLabel>Name</FieldLabel><Input /></Field>`,
      () => ({ schema: filled }),
    );
    const input = page.querySelector("input") as HTMLInputElement;
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(page.querySelector(".wui-field__error")?.textContent).toBe("Required");
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("wires any control through FieldControl, and a checkbox by itself", async () => {
    const page = await mount(
      `<Field error="Wrong" disabled><FieldLabel>Plan</FieldLabel><FieldControl><select><option>A</option></select></FieldControl></Field>
       <Field error="Agree first"><Checkbox label="Agree" /></Field>`,
    );
    const select = page.querySelector("select") as HTMLSelectElement;
    const label = page.querySelector("label") as HTMLLabelElement;
    expect(select.id).toBe(label.htmlFor);
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select.disabled).toBe(true);
    const checkbox = page.querySelector('input[type="checkbox"]') as HTMLInputElement;
    const error = page.querySelectorAll(".wui-field__error")[1] as HTMLElement;
    expect(checkbox.getAttribute("aria-describedby")).toBe(error.id);
    expect(checkbox.getAttribute("aria-invalid")).toBe("true");
  });

  it("shows a success given as a flag or a message", async () => {
    const page = await mount(
      `<Field success="Looks good"><Input /></Field><Field :success="true"><Input /></Field>`,
    );
    expect(page.querySelectorAll(".wui-field__success")).toHaveLength(1);
    expect(page.querySelector(".wui-field__success")?.textContent).toBe("Looks good");
    expect(page.querySelectorAll("[data-success]")).toHaveLength(2);
  });
});

describe("Checkbox and Switch", () => {
  it("take a size, a color, an error flag and track labels", async () => {
    const page = await mount(
      `<Checkbox label="A" size="lg" color="success" :error="true" />
       <Switch label="B" size="sm"><template #onLabel>On</template><template #offLabel>Off</template></Switch>`,
    );
    const checkbox = page.querySelector(".wui-checkbox") as HTMLElement;
    expect(checkbox.className).toContain("wui-checkbox--lg");
    expect(checkbox.className).toContain("wui-checkbox--color-success");
    expect(checkbox.querySelector("input")?.getAttribute("aria-invalid")).toBe("true");
    expect(checkbox.querySelector(".wui-checkbox__error")).toBeNull();
    const toggle = page.querySelector(".wui-switch") as HTMLElement;
    expect(toggle.className).toContain("wui-switch--sm");
    expect(toggle.className).toContain("wui-switch--with-track-labels");
    expect(toggle.querySelector(".wui-switch__track-label--on")?.textContent).toBe("On");
  });
});

describe("Select and RadioGroup in a Form", () => {
  it("take part in the form's check: a missing required value marks the trigger", async () => {
    const page = await mount(
      `<Form><Select name="plan" required><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="a">A</SelectItem></SelectContent></Select>
       <RadioGroup name="size"><RadioGroupItem value="s" label="S" /></RadioGroup><button type="submit">Go</button></Form>`,
    );
    const anchor = page.querySelector('input[data-wui-name="plan"]') as HTMLInputElement;
    expect(anchor.required).toBe(true);
    expect(anchor.getAttribute("data-wui-control")).toBe(
      page.querySelector(".wui-select__trigger")?.id,
    );
    expect(page.querySelector('input[data-wui-name="size"]')).not.toBeNull();
    (page.querySelector("form") as HTMLFormElement).requestSubmit();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(page.querySelector(".wui-select__trigger")?.getAttribute("aria-invalid")).toBe("true");
  });
});

describe("overlays", () => {
  it("render no root element, and take an arrow, a radio item and an owner's open state", async () => {
    const page = await mount(
      `<Popover :default-open="true" side="top"><PopoverTrigger>Open</PopoverTrigger><PopoverContent aria-label="Info">Text<PopoverArrow :size="10" /></PopoverContent></Popover>
       <Menu v-model:open="menuOpen"><MenuTrigger>Sort</MenuTrigger><MenuContent><MenuRadioItem value="a" checked shortcut="mod+k">A</MenuRadioItem></MenuContent></Menu>`,
      () => ({ menuOpen: ref(true) }),
    );
    expect(page.querySelector(".wui-popover")).toBeNull();
    expect(page.querySelector(".wui-menu")).toBeNull();
    expect(document.querySelector('[data-part="arrow"]')?.getAttribute("data-arrow-size")).toBe(
      "10",
    );
    const radio = document.querySelector('[role="menuitemradio"]') as HTMLElement;
    expect(radio.getAttribute("aria-checked")).toBe("true");
    expect(radio.querySelector(".wui-menu__shortcut")).not.toBeNull();
  });

  it("a menu group is named by its label; its items are walked with the rest, a radio item says its value", async () => {
    const chosen: string[] = [];
    await mount(
      `<Menu :default-open="true"><MenuTrigger>Edit</MenuTrigger><MenuContent>
         <MenuItem>Undo</MenuItem>
         <MenuGroup><MenuLabel>Sort</MenuLabel><MenuRadioItem value="name" @select="pick">Name</MenuRadioItem><MenuRadioItem value="date" @select="pick">Date</MenuRadioItem></MenuGroup>
         <MenuLabel>Loose</MenuLabel>
       </MenuContent></Menu>`,
      () => ({ pick: (value: string) => chosen.push(value) }),
    );
    const group = document.querySelector('[role="group"]') as HTMLElement;
    const label = document.getElementById(group.getAttribute("aria-labelledby") ?? "");
    expect(label?.textContent).toBe("Sort");
    const loose = [...document.querySelectorAll("div")].find(
      (each) => each.textContent === "Loose",
    );
    expect(loose?.hasAttribute("id")).toBe(false);
    const items = [...document.querySelectorAll('[role^="menuitem"]')] as HTMLElement[];
    expect(items.map((each) => each.textContent)).toEqual(["Undo", "Name", "Date"]);
    expect(new Set(items.map((each) => each.id)).size).toBe(3);
    items[2]?.click();
    await nextTick();
    expect(chosen).toEqual(["date"]);
  });
});

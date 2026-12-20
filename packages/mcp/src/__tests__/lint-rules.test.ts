import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LINT_RULES, lintCode } from "../lint.js";
import { packageName } from "../package-name.js";
import { lintFile } from "../rules.js";
import { readUsage, type UsageSyntax } from "../usage-source.js";

/** For each rule: code that must trigger it (with a word of the message or fix) and code that must not. */
const FIXTURES: Record<string, { bad: Array<[string, RegExp]>; good: string[] }> = {
  WUI001: {
    bad: [
      ["<Dialog><DialogTtle>Hi</DialogTtle></Dialog>", /DialogTitle/],
      ["<Dialog.Title>Hi</Dialog.Title>", /DialogTitle/],
      ['import { Modal } from "@weiui/react";\n<Modal />', /Dialog/],
      ["<Buton>Save</Buton>", /Button/],
    ],
    good: [
      "<Select><SelectTrigger><SelectValue /></SelectTrigger></Select>",
      "<MyWidget />",
      'import { Modal } from "@radix-ui/themes";\n<Modal />',
      'import { Share } from "@weiui/icons";\n<Share />',
    ],
  },
  WUI002: {
    bad: [
      ['<Tabs defualtValue="a" />', /defaultValue/],
      ["<Dialog onOpenChnage={f} />", /onOpenChange/],
    ],
    good: [
      '<Tabs defaultValue="a" className="x" data-id="1" aria-label="t" onKeyDown={f} />',
      '<Input type="email" placeholder="e" />',
    ],
  },
  WUI003: {
    bad: [
      ['<Tabs><TabsTrigger value="a">A</TabsTrigger></Tabs>', /TabsList/],
      ["<Dialog><DialogTitle>T</DialogTitle></Dialog>", /DialogContent/],
    ],
    good: [
      '<Tabs><TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList></Tabs>',
      "<Dialog><DialogContent><div><DialogTitle>T</DialogTitle></div></DialogContent></Dialog>",
      "<DialogTitle>Only a fragment of a larger file</DialogTitle>",
    ],
  },
  WUI004: {
    bad: [
      ["<Button iconOnly><CloseIcon /></Button>", /aria-label/],
      ["<DialogTrigger><MenuIcon /></DialogTrigger>", /aria-label/],
      ['<Button><svg viewBox="0 0 1 1" /></Button>', /aria-label/],
      ['import { Trash } from "@weiui/icons/react";\n<Button><Trash /></Button>', /aria-label/],
      [
        'import { Copy } from "lucide-react";\n<DialogTrigger><Copy /></DialogTrigger>',
        /aria-label/,
      ],
      ['<TabsTrigger value="settings"><SettingsIcon /></TabsTrigger>', /tab.*accessible name/],
      ["<MenuItem><CopyIcon /></MenuItem>", /menuitem.*accessible name/],
      ['<div role="option"><CheckIcon /></div>', /option.*accessible name/],
      ['<div role="treeitem"><FolderIcon /></div>', /treeitem.*accessible name/],
    ],
    good: [
      '<Button iconOnly aria-label="Close"><CloseIcon /></Button>',
      'import { Trash } from "@weiui/icons/react";\n<Button aria-label="Delete"><Trash /></Button>',
      'import { Plus } from "@weiui/icons/react";\n<Button><Plus /> Add</Button>',
      "<Button><SaveIcon /> Save</Button>",
      "<DialogTrigger><MenuIcon /><VisuallyHidden>Menu</VisuallyHidden></DialogTrigger>",
      "<Dialog><DialogContent><DialogTitle>T</DialogTitle><DialogClose><XIcon /></DialogClose></DialogContent></Dialog>",
      '<TabsTrigger value="settings" aria-label="Settings"><SettingsIcon /></TabsTrigger>',
      "<MenuItem><CopyIcon /> Copy</MenuItem>",
      '<div role="option" aria-label="Selected"><CheckIcon /></div>',
      '<div role="treeitem"><FolderIcon /> Documents</div>',
    ],
  },
  WUI005: {
    bad: [
      ["<Dialog><DialogContent><p>Sure?</p></DialogContent></Dialog>", /DialogTitle/],
      ["<Drawer><DrawerContent><p>Menu</p></DrawerContent></Drawer>", /aria-label/],
      ["<Popover><PopoverContent><p>Settings</p></PopoverContent></Popover>", /PopoverContent/],
      ['<div role="alertdialog">Continue?</div>', /alertdialog/],
      ['<CommandPalette label="   " />', /CommandPalette/],
    ],
    good: [
      "<Dialog><DialogContent><DialogTitle>Sure?</DialogTitle></DialogContent></Dialog>",
      '<Dialog><DialogContent aria-label="Sure?"><p>x</p></DialogContent></Dialog>',
      '<Drawer><DrawerContent aria-labelledby="h"><h2 id="h">Menu</h2></DrawerContent></Drawer>',
      '<Popover><PopoverContent aria-label="Settings" /></Popover>',
      '<Popover><PopoverContent role="region">Settings</PopoverContent></Popover>',
      '<div role="alertdialog" aria-label="Continue?" />',
      "<CommandPalette />",
    ],
  },
  WUI006: {
    bad: [
      ["<Tabs value={tab}><TabsList /></Tabs>", /onValueChange/],
      ["<Dialog open={open}><DialogContent /></Dialog>", /onOpenChange/],
    ],
    good: [
      "<Tabs value={tab} onValueChange={setTab} />",
      '<Tabs defaultValue="a" />',
      "<Dialog open={open} onOpenChange={setOpen} />",
      "<Tabs {...props} value={tab} />",
      "<Stepper activeStep={step} />",
      '<Input aria-label="Code" readOnly value="WUI-42" />',
    ],
  },
  WUI007: {
    bad: [
      ['<div style={{ color: "#fff" }} />', /--wui-color/],
      ['<div style={{ backgroundColor: "rgb(0 0 0)" }} />', /--wui-color/],
      ["<div style={{ marginLeft: 8 }} />", /marginInlineStart/],
      ['<div style={{ textAlign: "left" }} />', /start/],
      ['<div style="padding-right: 4px" />', /paddingInlineEnd/],
    ],
    good: [
      '<div style={{ color: "var(--wui-color-foreground)", marginInlineStart: "var(--wui-spacing-2)" }} />',
      '<div style={{ color: "inherit", textAlign: "start" }} />',
    ],
  },
  WUI008: {
    bad: [['<Button className="inline-flex items-center h-11">Hi</Button>', /Tailwind/]],
    good: ['<Button variant="solid" className="wui-custom">Hi</Button>'],
  },
  WUI009: {
    bad: [
      ['import { Editor } from "@weiui/react";', new RegExp(`${packageName}/react/editor`)],
      [`import { Editor } from "${packageName}/react";`, /Heavy component "Editor"/],
    ],
    good: [
      'import { Editor } from "@weiui/react/editor";',
      'import { Button } from "@weiui/react";',
      `import { Editor } from "${packageName}/react/editor";`,
    ],
  },
  WUI010: {
    bad: [
      ['<Input placeholder="Email" />', /<Input>.*textbox/],
      ["<Field><FieldLabel> </FieldLabel><Input /></Field>", /<Input>/],
      ['<label htmlFor="other">Email</label><Input id="email" />', /<Input>/],
      ['<Input aria-labelledby="missing" />', /aria-labelledby/],
      [
        "<Select><SelectTrigger><SelectValue /></SelectTrigger></Select>",
        /<SelectTrigger>.*combobox/,
      ],
      ["<Combobox><ComboboxInput /></Combobox>", /<ComboboxInput>.*combobox/],
      ['<DatePicker variant="input" />', /<DatePicker>.*combobox/],
      ['<Slider aria-labelledby="missing" />', /<Slider>.*slider/],
      ["<Checkbox />", /<Checkbox>.*checkbox/],
    ],
    good: [
      '<Input aria-label="Email" />',
      "<Field><FieldLabel>Email</FieldLabel><Input /></Field>",
      '<label htmlFor="email">Email</label><Input id="email" />',
      "<label>Email<Input /></label>",
      '<span id="email-label">Email</span><Input aria-labelledby="email-label" />',
      '<Select aria-label="Fruit"><SelectTrigger><SelectValue /></SelectTrigger></Select>',
      '<Combobox aria-label="Fruit"><ComboboxInput /></Combobox>',
      '<DatePicker variant="input" aria-label="Start date" />',
      '<Slider aria-label="Volume" />',
      "<Checkbox>Remember me</Checkbox>",
      '<Switch label="Notifications" />',
      "<Input aria-label={fieldName} />",
      "<Input {...props} />",
    ],
  },
  WUI011: {
    bad: [
      ['<Button aria-label="Submit">Save</Button>', /shows "Save".*aria-label/],
      [
        '<span id="name">Remove</span><Button aria-labelledby="name">Delete</Button>',
        /"Delete".*"Remove".*aria-labelledby/,
      ],
      ['<Checkbox label="Subscribe" aria-label="Join" />', /"Subscribe".*"Join"/],
    ],
    good: [
      '<Button aria-label="Add Stack" aria-describedby="hint">Stack<span id="hint">Arrange items</span></Button>',
      '<Button aria-label="Save changes">Save</Button>',
      '<Button aria-label="save this file">SAVE THIS FILE</Button>',
      '<Button aria-label="Save"><SaveIcon /> Save</Button>',
      '<Button aria-label="Save">Save<VisuallyHidden>shortcut</VisuallyHidden></Button>',
      '<span id="name">Delete item</span><Button aria-labelledby="name">Delete</Button>',
      "<Button aria-label={computedName}>Save</Button>",
      '<Button aria-label="Save">{visibleText}</Button>',
      '<Select aria-label="Fruit"><SelectTrigger>Apple</SelectTrigger></Select>',
    ],
  },
  WUI012: {
    bad: [
      ['<img src="profile.png" />', /image.*text alternative/],
      ['<Avatar src="profile.png" />', /<Avatar>/],
      ['<Avatar><AvatarImage src="profile.png" /></Avatar>', /<AvatarImage>/],
      ['<img src="profile.png" alt="  " />', /alt/],
    ],
    good: [
      '<img src="profile.png" alt="Jane" />',
      '<img src="decoration.png" alt="" />',
      '<img src="decoration.png" alt={""} />',
      '<img src="decoration.png" role="presentation" />',
      '<Avatar src="profile.png" name="Jane" />',
      '<Avatar name="Jane" />',
      '<Avatar><AvatarImage src="profile.png" alt="" /></Avatar>',
      '<Avatar><AvatarImage src="profile.png" alt="Jane" /></Avatar>',
      '<img src="profile.png" alt={imageDescription} />',
    ],
  },
  WUI013: {
    bad: [
      ['<Toast duration={5000} actionLabel="Undo" />', /5000 ms.*an action/],
      [
        `<Toast duration={5000} title="${"a".repeat(39)}" description="${"界".repeat(40)}" />`,
        /long content/,
      ],
      [`<Toast duration={5000} description="${"😀".repeat(80)}" />`, /long content/],
    ],
    good: [
      '<Toast actionLabel="Undo" />',
      '<Toast duration={0} actionLabel="Undo" />',
      '<Toast duration={-1} actionLabel="Undo" />',
      '<Toast duration={5000} title="Saved" />',
      `<Toast duration={5000} description="${"😀".repeat(79)}" />`,
      `<Toast duration={5000} description=" ${"a ".repeat(38)}a  " />`,
      '<Toast duration={configuredDuration} actionLabel="Undo" />',
    ],
  },
  WUI014: {
    bad: [
      ["<Button tabIndex={2}>Save</Button>", /positive tabindex/],
      ['<button style={{outline: "none"}}>Save</button>', /focus outline/],
    ],
    good: [
      "<Button tabIndex={0}>Save</Button>",
      '<div style={{outline: "none"}}>Decorative</div>',
      '<button style={{outline: "none", boxShadow: "0 0 0 3px var(--wui-color-ring)"}}>Save</button>',
    ],
  },
};

const codesOf = (code: string): string[] => lintCode(code).map((w) => w.code);

describe("usage rules", () => {
  it("has stable, unique, consecutive codes, each with a fixture", () => {
    const codes = LINT_RULES.map((rule) => rule.code);
    expect(codes).toEqual(codes.map((_, index) => `WUI${String(index + 1).padStart(3, "0")}`));
    expect(Object.keys(FIXTURES)).toEqual(codes);
    for (const rule of LINT_RULES) expect(rule.title.length).toBeGreaterThan(10);
  });

  for (const [code, { bad, good }] of Object.entries(FIXTURES)) {
    describe(code, () => {
      for (const [source, fix] of bad)
        it(`flags ${source.replace(/\s+/g, " ").slice(0, 60)}`, () => {
          const found = lintCode(source).filter((w) => w.code === code);
          expect(found.length).toBeGreaterThan(0);
          const text = found.map((w) => `${w.message} ${w.suggestion ?? ""}`).join(" ");
          expect(text).toMatch(fix);
        });
      for (const source of good)
        it(`accepts ${source.replace(/\s+/g, " ").slice(0, 60)}`, () => {
          expect(codesOf(source)).not.toContain(code);
        });
    });
  }

  it("reports each finding once, in line order, with the code", () => {
    const warnings = lintCode(
      ["<Button iconOnly><CloseIcon /></Button>", "<div style={{ marginLeft: 1 }} />"].join("\n"),
    );
    expect(warnings.map((w) => [w.line, w.code])).toEqual([
      [1, "WUI004"],
      [2, "WUI007"],
    ]);
  });

  const templates: Record<Exclude<UsageSyntax, "jsx">, { bad: string[]; good: string[] }> = {
    vue: {
      bad: [
        "<wui-input />",
        '<Button aria-label="Submit">Save</Button>',
        '<Avatar src="profile.png" />',
        '<Toast :duration="5000" action-label="Undo" />',
        '<TabsTrigger value="a"><svg /></TabsTrigger>',
        "<PopoverContent />",
        '<button :tabindex="2">Save</button>',
        '<button style="outline: none">Save</button>',
      ],
      good: [
        '<label for="email">Email</label><wui-input id="email" />',
        '<Button aria-label="Save changes">Save</Button>',
        '<Avatar src="profile.png" name="Jane" />',
        '<Toast :duration="0" action-label="Undo" />',
        '<TabsTrigger value="a" aria-label="Account"><svg /></TabsTrigger>',
        '<PopoverContent aria-label="Settings" />',
      ],
    },
    svelte: {
      bad: [
        "<Input />",
        '<Button aria-label="Submit">Save</Button>',
        '<Avatar src="profile.png" />',
        '<Toast duration={5000} actionLabel="Undo" />',
        '<TabsTrigger value="a"><svg></svg></TabsTrigger>',
        "<PopoverContent />",
        "<button tabindex={2}>Save</button>",
        '<button style:outline="none">Save</button>',
      ],
      good: [
        '<label for="email">Email</label><Input id="email" />',
        '<Button aria-label="Save changes">Save</Button>',
        '<Avatar src="profile.png" name="Jane" />',
        '<Toast duration={0} actionLabel="Undo" />',
        '<TabsTrigger value="a" aria-label="Account"><svg></svg></TabsTrigger>',
        '<PopoverContent aria-label="Settings" />',
      ],
    },
    html: {
      bad: [
        "<wui-input></wui-input>",
        '<wui-button aria-label="Submit">Save</wui-button>',
        '<wui-avatar src="profile.png"></wui-avatar>',
        '<wui-toast duration="5000" action-label="Undo"></wui-toast>',
        '<wui-tabs><button data-part="trigger"><svg></svg></button></wui-tabs>',
        '<wui-popover><div data-part="content"></div></wui-popover>',
        '<button tabindex="2">Save</button>',
        '<button style="outline: none">Save</button>',
      ],
      good: [
        '<wui-input><input aria-label="Email"></wui-input>',
        '<wui-button aria-label="Save changes">Save</wui-button>',
        '<wui-avatar src="profile.png" name="Jane"></wui-avatar>',
        '<wui-toast duration="0" action-label="Undo"></wui-toast>',
        '<wui-tabs><button data-part="trigger" aria-label="Account"><svg></svg></button></wui-tabs>',
        '<wui-popover><div data-part="content" aria-label="Settings"></div></wui-popover>',
      ],
    },
  };

  for (const syntax of ["vue", "svelte", "html"] as const) {
    it(`locates naming, image, timing and focus findings in ${syntax} templates`, async () => {
      const { bad, good } = templates[syntax];
      const codes = [
        "WUI010",
        "WUI011",
        "WUI012",
        "WUI013",
        "WUI004",
        "WUI005",
        "WUI014",
        "WUI014",
      ];
      const wrap = (lines: string[]): string =>
        syntax === "vue" ? ["<template>", ...lines, "</template>"].join("\n") : lines.join("\n");
      const wanted = new Set(codes);
      const source = wrap(bad);
      const parsed = await readUsage(source, undefined, syntax);
      expect(parsed.syntax).toBe(syntax);
      expect(
        lintFile(source, parsed)
          .filter((finding) => wanted.has(finding.code))
          .map((finding) => [finding.line, finding.code]),
      ).toEqual(codes.map((code, index) => [index + (syntax === "vue" ? 2 : 1), code]));
      const cleanSource = wrap(good);
      const clean = await readUsage(cleanSource, undefined, syntax);
      expect(clean.elements.length).toBeGreaterThanOrEqual(codes.length);
      expect(lintFile(cleanSource, clean).filter((finding) => wanted.has(finding.code))).toEqual(
        [],
      );
    });
  }

  it("uses the registry's React props and exports when given", () => {
    const context = {
      props: (name: string) => (name === "Button" ? ["variant", "size"] : undefined),
    };
    expect(lintCode('<Button varient="solid">Go</Button>', context)[0]?.suggestion).toMatch(
      /variant/,
    );
    expect(lintCode('<Button varient="solid">Go</Button>')).toEqual([]);
    expect(
      lintCode("<Stepper><StepSeparator /></Stepper>", { exports: ["Stepper", "StepSeparator"] }),
    ).toEqual([]);
  });

  it("takes a part the component renders around its content as holding what is written in it", () => {
    const dial = '<SpeedDial label="Create"><SpeedDialAction label="Copy" /></SpeedDial>';
    const childrenIn = (tag: string) => (tag === "SpeedDial" ? ["SpeedDialMenu"] : undefined);
    expect(lintCode(dial, { childrenIn }).map((w) => w.code)).not.toContain("WUI003");
    // Without the registry's word for it, the specification's nesting is all the rule has.
    expect(lintCode(dial).map((w) => w.code)).toContain("WUI003");
    expect(
      lintCode('<Tabs><TabsTrigger value="a">A</TabsTrigger></Tabs>', { childrenIn }).map(
        (w) => w.code,
      ),
    ).toContain("WUI003");
  });
});

/**
 * The rule list in the README is generated from `LINT_RULES`; this fails when they differ.
 * Update it with `WEIUI_UPDATE=1 pnpm --filter @weiui/mcp test`.
 */
describe("README rule table", () => {
  const readme = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "README.md");
  const START = "<!-- wui-rules:start -->";
  const END = "<!-- wui-rules:end -->";
  const rows = LINT_RULES.map((rule) => [`\`${rule.code}\``, rule.title]);
  const width = Math.max("Checks".length, ...rows.map((row) => row[1]?.length ?? 0));
  const table = [
    `| Code     | ${"Checks".padEnd(width)} |`,
    `| -------- | ${"-".repeat(width)} |`,
    ...rows.map((row) => `| ${row[0]} | ${(row[1] ?? "").padEnd(width)} |`),
  ].join("\n");

  it("lists every rule", () => {
    const text = readFileSync(readme, "utf8");
    const start = text.indexOf(START);
    const end = text.indexOf(END);
    expect(start).toBeGreaterThan(-1);
    const expected = `${text.slice(0, start + START.length)}\n${table}\n${text.slice(end)}`;
    if (process.env.WEIUI_UPDATE === "1" && expected !== text) writeFileSync(readme, expected);
    else expect(text).toBe(expected);
  });
});

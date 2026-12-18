import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LINT_RULES, lintCode } from "../lint.js";
import { packageName } from "../package-name.js";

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
    ],
    good: [
      '<Button iconOnly aria-label="Close"><CloseIcon /></Button>',
      'import { Trash } from "@weiui/icons/react";\n<Button aria-label="Delete"><Trash /></Button>',
      'import { Plus } from "@weiui/icons/react";\n<Button><Plus /> Add</Button>',
      "<Button><SaveIcon /> Save</Button>",
      "<DialogTrigger><MenuIcon /><VisuallyHidden>Menu</VisuallyHidden></DialogTrigger>",
      "<Dialog><DialogContent><DialogTitle>T</DialogTitle><DialogClose><XIcon /></DialogClose></DialogContent></Dialog>",
    ],
  },
  WUI005: {
    bad: [
      ["<Dialog><DialogContent><p>Sure?</p></DialogContent></Dialog>", /DialogTitle/],
      ["<Drawer><DrawerContent><p>Menu</p></DrawerContent></Drawer>", /aria-label/],
    ],
    good: [
      "<Dialog><DialogContent><DialogTitle>Sure?</DialogTitle></DialogContent></Dialog>",
      '<Dialog><DialogContent aria-label="Sure?"><p>x</p></DialogContent></Dialog>',
      '<Drawer><DrawerContent aria-labelledby="h"><h2 id="h">Menu</h2></DrawerContent></Drawer>',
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

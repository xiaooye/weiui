import { describe, expect, it } from "vitest";
import { type AiTextKey, aiText } from "../ai/strings";
import { createFormat, directionOf, enStrings, type WeiFormat, type WeiLocalePack } from "../i18n";
import { ar } from "../locales/ar";
import { zhCN } from "../locales/zh-CN";

type Leaf = string | ((...args: unknown[]) => unknown);

const CATEGORIES = ["zero", "one", "two", "few", "many", "other"] as const;
const VARIANT = /^(.+)_(zero|one|two|few|many|other)$/;
const COUNTS = [0, 1, 2, 3, 5, 11, 100, 1.5];
const NAME = "report.pdf";

/** Every leaf of a table (a string or a function) by its path, `/`-joined. */
function leaves(value: unknown, path: string[] = [], out = new Map<string, Leaf>()) {
  if (typeof value === "string" || typeof value === "function") {
    out.set(path.join("/"), value as Leaf);
  } else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) leaves(child, [...path, key], out);
  }
  return out;
}

const english = leaves(enStrings);

/** An AI plural variant a translation may add: `<base>_<category>` where English has `<base>_other`. */
function isAiVariant(path: string): boolean {
  if (!path.startsWith("ai/")) return false;
  const match = VARIANT.exec(path.slice(3));
  return match !== null && english.has(`ai/${match[1]}_other`);
}

const placeholdersOf = (text: string) =>
  new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string));

/** Strings that are legitimately the same as English, by path, with the reason. */
const SAME_AS_ENGLISH: Record<string, Record<string, string>> = {
  "zh-CN": {
    "kbd/modNeutral": "Ctrl/⌘ is a symbol pair, not a word",
    "kbd/keyNames/alt": "the key is labelled Alt on a Chinese keyboard",
    "kbd/keyNames/command": "the key is labelled Command on a Chinese Mac",
    "kbd/keyNames/meta": "no Chinese label",
    "kbd/keyNames/option": "the key is labelled Option on a Chinese Mac",
    "kbd/keyNames/shift": "the key is labelled Shift on a Chinese keyboard",
    "kbd/keyNames/tab": "the key is labelled Tab on a Chinese keyboard",
    "kbd/keyNames/home": "the key is labelled Home on a Chinese keyboard",
    "kbd/keyNames/end": "the key is labelled End on a Chinese keyboard",
  },
  ar: {
    "kbd/modNeutral": "Ctrl/⌘ is a symbol pair, not a word",
    "kbd/keyNames/alt": "the key is labelled Alt on an Arabic keyboard",
    "kbd/keyNames/command": "the key is labelled Command on an Arabic Mac",
    "kbd/keyNames/meta": "no Arabic label",
    "kbd/keyNames/option": "the key is labelled Option on an Arabic Mac",
    "kbd/keyNames/shift": "the key is labelled Shift on an Arabic keyboard",
    "kbd/keyNames/tab": "the key is labelled Tab on an Arabic keyboard",
  },
};

/** What each function entry is called with: the argument lists, `format` last. */
const CASES: Record<string, (format: WeiFormat) => unknown[][]> = {
  "avatar/more": (f) => COUNTS.map((n) => [n, f]),
  "chip/remove": (f) => [["Design", f]],
  "colorPicker/areaValue": (f) => [
    [0.5, 0.25, f],
    [0, 1, f],
  ],
  "colorPicker/changed": () => [["#ff0000"], ["oklch(0.5 0.1 20)"]],
  "commandPalette/status": () => [["Open settings"]],
  "datePicker/rangeFrom": () => [["Jan 5, 2026"]],
  "datePicker/rangeUntil": () => [["Jan 5, 2026"]],
  "commentThread/count": (f) => COUNTS.map((n) => [n, f]),
  "commentThread/replyTo": () => [["Mara"]],
  "commentThread/unfold": (f) => COUNTS.map((n) => [n, f]),
  "commentThread/more": (f) => COUNTS.map((n) => [n, f]),
  "commentThread/branchOf": () => [["Mara"]],
  "mediaViewer/picture": (f) => COUNTS.map((n) => [n, f]),
  "mediaViewer/count": (f) => COUNTS.map((n) => [1, n, f]),
  "list/moved": () => [
    [1, 1],
    [3, 12],
  ],
  "sparkline/summary": () => [["12", "9", "8"]],
  "slider/segment": () => [["1:24", "Refrain"]],
  "dataTable/toggleColumn": (f) => [["Name", f]],
  "dataTable/pinLeft": (f) => [["Name", f]],
  "dataTable/pinRight": (f) => [["Name", f]],
  "dataTable/selectRow": (f) => [["3", f]],
  "dataTable/resizeColumn": (f) => [["Name", f]],
  "dataTable/filter": (f) => [["Name", f]],
  "dataTable/pageOf": (f) => [
    [1, 1, f],
    [2, 5, f],
    [3, 100, f],
  ],
  "editor/heading": (f) => [1, 2, 3, 6].map((level) => [level, f]),
  "editor/count": (f) => COUNTS.map((n) => [n, n, f]),
  "fileUpload/remove": (f) => [[NAME, f]],
  "fileUpload/progress": (f) => [[NAME, f]],
  "fileUpload/tooLarge": (f) => [500, 1536, 5 * 1024 * 1024].map((bytes) => [NAME, bytes, f]),
  "fileUpload/wrongType": (f) => [[NAME, f]],
  "fileUpload/tooMany": (f) => COUNTS.map((n) => [NAME, n, f]),
  "fileUpload/onlyOne": (f) => [[NAME, f]],
  "form/typeMismatch": (f) => ["email", "url", "number"].map((type) => [type, f]),
  "form/tooShort": (f) => COUNTS.map((n) => [n, f]),
  "form/tooLong": (f) => COUNTS.map((n) => [n, f]),
  "form/rangeUnderflow": (f) => [
    ["5", f],
    ["2026-01-01", f],
  ],
  "form/rangeOverflow": (f) => [
    ["5", f],
    ["2026-01-01", f],
  ],
  "form/summary": (f) => COUNTS.map((n) => [n, f]),
  "input/count": (f) => [
    [0, undefined, f],
    [5, undefined, f],
    [5, 100, f],
  ],
  "textarea/count": (f) => [
    [0, undefined, f],
    [5, undefined, f],
    [5, 100, f],
  ],
  "inputOTP/digit": (f) => [
    [1, 6, f],
    [3, 6, f],
    [6, 6, f],
  ],
  "kbd/shortcut": (f) => [
    [["Ctrl", "K"], f],
    [["Escape"], f],
  ],
  "multiSelect/remove": (f) => [["Tag", f]],
  "multiSelect/create": (f) => [["Tag", f]],
  "multiSelect/searchIn": (f) => [["Tags", f]],
  "pagination/page": (f) => COUNTS.map((n) => [n, f]),
  "pagination/range": (f) => [[1, 10, 1200, f]],
  "rating/value": (f) => COUNTS.map((n) => [n, f]),
  "slider/thumb": (f) => [
    ["Price", 1, 2, f],
    ["Price", 2, 2, f],
    ["Price", 2, 3, f],
    ["Price", 1, 1, f],
  ],
  "transfer/selectAll": (f) => [["Available", f]],
  "transfer/search": (f) => [["Available", f]],
  "treeView/check": (f) => [["Documents", f]],
};

const render = (fn: Leaf, args: unknown[]) => (fn as (...a: unknown[]) => unknown)(...args);
const NUMBERS = /[\d٠-٩]+/g;

const packs: readonly [string, WeiLocalePack][] = [
  ["zh-CN", zhCN],
  ["ar", ar],
];

describe.each(packs)("locale pack %s", (_name, pack) => {
  const own = leaves(pack.strings);
  const format = createFormat(pack.locale);

  it("has every English group and key, and none English lacks", () => {
    const missing = [...english.keys()].filter((path) => !own.has(path));
    const extra = [...own.keys()].filter((path) => !english.has(path) && !isAiVariant(path));
    expect(missing).toEqual([]);
    expect(extra).toEqual([]);
    for (const [path, value] of english) {
      if (own.has(path)) expect(typeof own.get(path), path).toBe(typeof value);
    }
    expect(Object.keys(pack.strings).sort()).toEqual(Object.keys(enStrings).sort());
  });

  it("runs every function entry with representative values", () => {
    for (const [path, value] of own) {
      if (typeof value !== "function") continue;
      const cases = CASES[path];
      expect(cases, `a test case for ${path}`).toBeDefined();
      for (const args of cases?.(format) ?? []) {
        const text = render(value, args);
        expect(typeof text, path).toBe("string");
        expect((text as string).length, path).toBeGreaterThan(0);
        expect(text, `${path}(${JSON.stringify(args.slice(0, -1))})`).not.toMatch(
          /undefined|NaN|\[object/,
        );
      }
    }
  });

  it("resolves every AI key for each count, with no placeholder left over", () => {
    const bases = new Set<string>();
    for (const path of english.keys()) {
      if (!path.startsWith("ai/")) continue;
      const key = path.slice(3);
      bases.add(
        english.has(`ai/${key.replace(VARIANT, "$1")}_other`) ? key.replace(VARIANT, "$1") : key,
      );
    }
    expect(bases.size).toBeGreaterThan(100);
    for (const base of bases) {
      const names = new Set<string>();
      for (const path of english.keys()) {
        const key = path.slice(3);
        if (path.startsWith("ai/") && (key === base || key.replace(VARIANT, "$1") === base)) {
          for (const name of placeholdersOf(english.get(path) as string)) names.add(name);
        }
      }
      for (const count of [0, 1, 2, 3, 11, 100]) {
        const values: Record<string, string | number> = {};
        for (const name of names) values[name] = name === "count" ? count : `‹${name}›`;
        const text = aiText(base as AiTextKey, values, pack.strings.ai, pack.locale);
        expect(text, `${base} (${count})`).not.toMatch(/\{\w+\}/);
        expect(text.length, base).toBeGreaterThan(0);
      }
    }
  });

  it("keeps the English placeholders of every AI string", () => {
    const categories = new Intl.PluralRules(pack.locale).resolvedOptions().pluralCategories;
    for (const [path, value] of own) {
      if (!path.startsWith("ai/")) continue;
      const reference = english.get(path) ?? english.get(`${path.replace(VARIANT, "$1")}_other`);
      const expected = placeholdersOf(reference as string);
      const actual = placeholdersOf(value as string);
      const category = VARIANT.exec(path.slice(3))?.[2];
      // A count the locale spells out in the word itself ("ملفان", "رسالة واحدة") may be dropped,
      // only in a form its own plural rules have.
      const mayDropCount =
        category !== undefined &&
        ["zero", "one", "two"].includes(category) &&
        categories.includes(category as (typeof categories)[number]);
      const required = new Set(expected);
      if (mayDropCount) required.delete("count");
      expect(
        [...actual].filter((name) => !expected.has(name)),
        path,
      ).toEqual([]);
      expect(
        [...required].filter((name) => !actual.has(name)),
        path,
      ).toEqual([]);
    }
  });

  it("leaves no string as English, except the allow-listed", () => {
    const allowed = SAME_AS_ENGLISH[pack.locale] ?? {};
    const same = [...own]
      .filter(([path, value]) => typeof value === "string" && english.get(path) === value)
      .map(([path]) => path)
      .filter((path) => !(path in allowed));
    expect(same).toEqual([]);
    // An allow-list entry that is no longer needed is removed.
    for (const path of Object.keys(allowed)) {
      expect(own.get(path) === english.get(path), `${path} still needs its entry`).toBe(true);
    }
  });

  it("declares the direction its locale writes in", () => {
    expect(pack.dir).toBe(directionOf(pack.locale));
  });
});

describe("Arabic plurals", () => {
  const format = createFormat(ar.locale);
  const forms = (n: number) =>
    ar.strings.fileUpload.tooMany(NAME, n, format).replace(NUMBERS, "#").replace(NAME, "");

  it("uses a different noun form for one, two, few and many", () => {
    const seen = new Set([0, 1, 2, 3, 11, 100].map(forms));
    expect(seen.size).toBeGreaterThanOrEqual(5);
    expect(forms(1)).toContain("ملف واحد");
    expect(forms(2)).toContain("ملفان");
    expect(forms(3)).toContain("ملفات");
    expect(forms(11)).toContain("ملفًا");
    expect(forms(100)).not.toBe(forms(11));
  });

  it("adds the zero, two, few and many variants of every AI plural", () => {
    const bases = [...english.keys()]
      .filter((path) => path.startsWith("ai/") && path.endsWith("_other"))
      .map((path) => path.slice(3, -"_other".length));
    expect(bases.length).toBeGreaterThan(0);
    for (const base of bases) {
      for (const category of CATEGORIES) {
        expect(
          (ar.strings.ai as Record<string, string | undefined>)[`${base}_${category}`],
          `${base}_${category}`,
        ).toBeDefined();
      }
    }
  });

  it("keeps the AI forms apart by count", () => {
    const text = (count: number) =>
      aiText("messageList.historyLoaded", { count }, ar.strings.ai, ar.locale);
    expect(new Set([0, 1, 2, 3, 11, 100].map(text)).size).toBe(6);
  });
});

describe("Chinese has no plural forms", () => {
  it("gives the AI plural keys the same text in _one and _other", () => {
    const ai = zhCN.strings.ai as Record<string, string | undefined>;
    for (const key of Object.keys(ai)) {
      if (!key.endsWith("_one")) continue;
      const other = `${key.slice(0, -4)}_other`;
      if (key === "attachments.added_one") continue; // names the file: `{name}`, not `{count}`
      expect(ai[key], key).toBe(ai[other]);
    }
  });
});

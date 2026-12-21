/*
 * No controller writes English of its own: every label it returns comes from the strings table.
 * Shown with a pseudo-locale — every string the table gives wrapped in ⟦…⟧, and the locale's rules
 * Chinese, so that `Intl`'s dates and numbers carry no Latin letters — every controller of the
 * specification samples is called in every state the samples list, and each label-like attribute
 * its parts return must hold no word outside the markers but the ones the samples gave it.
 */
import { describe, expect, it, vi } from "vitest";
import type { WeiDOMProps } from "../dom";
import type { AnySample } from "../spec/sample";

vi.mock("../i18n", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../i18n")>();
  const mark = (text: string) => `⟦${text}⟧`;
  const pseudo = <Strings extends object>(table: Strings): Strings =>
    Object.fromEntries(
      Object.entries(table).map(([key, value]) => [
        key,
        typeof value === "string"
          ? mark(value)
          : typeof value === "function"
            ? (...args: unknown[]) => mark(String(value(...args)))
            : value,
      ]),
    ) as Strings;
  return {
    ...actual,
    localized: <Strings extends object>(
      defaults: Strings,
      options: Parameters<typeof actual.localized<Strings>>[1],
    ) => {
      const own = actual.localized(defaults, { ...options, locale: "zh-CN" });
      return { ...own, strings: () => pseudo(own.strings()) };
    },
    // The same, for a controller whose text takes none of the locale's rules.
    localizedStrings: <Strings extends object>(
      defaults: Strings,
      options: Parameters<typeof actual.localizedStrings<Strings>>[1],
    ) => {
      const own = actual.localizedStrings(defaults, { ...options, locale: "zh-CN" });
      return { ...own, strings: () => pseudo(own.strings()) };
    },
  };
});

vi.mock("../ai/options", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../ai/options")>();
  return {
    ...actual,
    aiTextFor: (options: Parameters<typeof actual.aiTextFor>[0]) => {
      const text = actual.aiTextFor({ ...options, locale: "zh-CN" });
      return (...args: Parameters<ReturnType<typeof actual.aiTextFor>>) => `⟦${text(...args)}⟧`;
    },
  };
});

const { controllerSamples } = await import("../spec/samples");
// Core declares no Node types: the file system comes in untyped, as the test runner has it.
const { readFileSync } = (await import("node:fs" as string)) as {
  readFileSync(path: URL, encoding: "utf8"): string;
};

/** Attributes a user reads or hears. */
const LABELS = [
  "aria-label",
  "aria-description",
  "aria-roledescription",
  "aria-valuetext",
  "aria-placeholder",
  "placeholder",
  "title",
  "alt",
];

/** Every word the samples themselves give a controller: an item's label, a file's name. */
const sampleWords = new Set(
  [
    "../spec/samples.ts",
    "../ai/conversation/spec-samples.ts",
    "../ai/prompt/spec-samples.ts",
    "../ai/activity/spec-samples.ts",
  ].flatMap((path) =>
    [
      ...readFileSync(new URL(path, import.meta.url), "utf8").matchAll(
        /(["'`])((?:\\.|(?!\1).)*)\1/g,
      ),
    ]
      .flatMap((match) => match[2]?.match(/\p{L}+/gu) ?? [])
      .map((word) => word.toLowerCase()),
  ),
);

interface Finding {
  controller: string;
  method: string;
  attribute: string;
  value: string;
}

function argsOf(sample: AnySample, method: string, controller: object): unknown[][] {
  const given = sample.args?.[method];
  const calls = typeof given === "function" ? given(controller) : (given ?? []);
  return [[], ...calls];
}

function scan(name: string, sample: AnySample): Finding[] {
  const controllers: object[] = [sample.create()];
  for (const enter of Object.values(sample.states ?? {})) {
    const fresh = sample.create();
    enter(fresh);
    controllers.push(fresh);
  }
  for (const make of Object.values(sample.variants ?? {})) controllers.push(make());
  const findings: Finding[] = [];
  for (const controller of controllers) {
    for (const [method, call] of Object.entries(controller)) {
      if (!/^get\w*Props$/.test(method) || typeof call !== "function") continue;
      for (const args of argsOf(sample, method, controller)) {
        let props: WeiDOMProps;
        try {
          props = call.apply(controller, args) as WeiDOMProps;
        } catch {
          continue; // a method that cannot do without arguments, called without them
        }
        for (const attribute of LABELS) {
          const value = props?.attributes?.[attribute];
          if (typeof value !== "string") continue;
          const outside = value.replace(/⟦[^⟦⟧]*(?:⟦[^⟦⟧]*⟧[^⟦⟧]*)*⟧/g, " ");
          const words = (outside.match(/\p{L}{2,}/gu) ?? []).filter(
            (word) => !/\p{Script=Han}/u.test(word) && !sampleWords.has(word.toLowerCase()),
          );
          if (words.length > 0) findings.push({ controller: name, method, attribute, value });
        }
      }
    }
  }
  return findings;
}

describe("Core controllers", () => {
  it("take every label they return from the strings table", () => {
    const findings = Object.entries(controllerSamples).flatMap(([name, sample]) =>
      scan(name, sample),
    );
    expect([
      ...new Set(findings.map((f) => `${f.controller}.${f.method} ${f.attribute}: ${f.value}`)),
    ]).toEqual([]);
  });

  it("would notice one that did not", () => {
    const sample: AnySample = {
      create: () => ({
        getRootProps: () => ({ attributes: { "aria-label": "Close notification" } }),
      }),
    };
    expect(scan("Fake", sample)).toHaveLength(1);
  });
});

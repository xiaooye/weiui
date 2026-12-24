"use client";

import { ArrowRight } from "@weiui/icons/react";
import NextLink from "next/link";
import { useState } from "react";
import { useLocale, useLocalizedHref } from "../../i18n/client";
import { format } from "../../i18n/format";
import { homeMessages } from "../../i18n/home";
import { CodeBlock } from "../mdx/CodeBlock";

const choices = ["React", "Vue", "Svelte", "Elements"] as const;
type Runtime = (typeof choices)[number];

function SymbolFor({ name }: { name: Runtime }) {
  return (
    <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32">
      {name === "React" && (
        <g stroke="#0ba8d2" strokeWidth="1.65" fill="none">
          <ellipse cx="16" cy="16" rx="15" ry="5.7" />
          <ellipse cx="16" cy="16" rx="15" ry="5.7" transform="rotate(60 16 16)" />
          <ellipse cx="16" cy="16" rx="15" ry="5.7" transform="rotate(120 16 16)" />
          <circle cx="16" cy="16" r="2.65" fill="#0ba8d2" stroke="none" />
        </g>
      )}
      {name === "Vue" && (
        <>
          <path d="M0 3h7l9 16L25 3h7L16 30Z" fill="#36b982" />
          <path d="M7 3h6l3 6 3-6h6l-9 16Z" fill="#34495e" />
        </>
      )}
      {name === "Svelte" && (
        <g
          transform="rotate(-31 16 16)"
          fill="none"
          stroke="#ff4611"
          strokeWidth="4"
          strokeLinecap="round"
        >
          <path d="M6 13V9a6 6 0 0 1 6-6h8a6 6 0 0 1 6 6v2a6 6 0 0 1-6 6H12" />
          <path d="M26 19v4a6 6 0 0 1-6 6h-8a6 6 0 0 1-6-6v-2a6 6 0 0 1 6-6h8" />
        </g>
      )}
      {name === "Elements" && (
        <g
          fill="none"
          stroke="#4566ed"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 9-7 7 7 7m14-14 7 7-7 7M19 4l-6 24" />
        </g>
      )}
    </svg>
  );
}

export function Comparison({
  counts,
  componentCount,
  examples,
}: {
  counts: Record<string, number>;
  componentCount: number;
  examples: Record<string, string>;
}) {
  const localized = useLocalizedHref();
  const t = homeMessages(useLocale()).compare;
  const [selected, setSelected] = useState<Runtime | null>(null);
  return (
    <section className="wei-runtimes" aria-label={t.framework}>
      <div className="wei-wrap">
        <div className="wei-runtimes__row">
          {choices.map((name) => (
            <button
              key={name}
              type="button"
              aria-expanded={selected === name}
              aria-controls="wei-example"
              onClick={() => setSelected(name === selected ? null : name)}
            >
              <SymbolFor name={name} />
              <span>
                {name}
                <small>{format(t.count, { count: counts[name.toLowerCase()] ?? 0 })}</small>
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M3 8h10M8 3v10" />
              </svg>
            </button>
          ))}
        </div>
        <div id="wei-example" hidden={!selected}>
          {selected && (
            <div className="wei-runtime-code">
              <div>
                <h2>{t.title}</h2>
                <p>{t.sub}</p>
                <NextLink href={localized(`/docs/getting-started/${selected.toLowerCase()}`)}>
                  {selected} {t.guide}
                  <ArrowRight size={16} aria-hidden="true" />
                </NextLink>
                <NextLink href={localized("/docs/components")}>
                  {format(t.all, { count: componentCount })}
                  <ArrowRight size={16} aria-hidden="true" />
                </NextLink>
              </div>
              <CodeBlock>
                <code>{examples[selected.toLowerCase()]}</code>
              </CodeBlock>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

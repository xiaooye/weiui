"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@weiui/react";
import { useEffect, useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { format } from "../../i18n/format";
import type { BoundPart } from "../../lib/api-reference-types";
import { readStorage, writeStorage } from "../../lib/safe-storage";
import { CodeBlock } from "../mdx/CodeBlock";
import { ScrollTable } from "../mdx/ScrollTable";

interface Bytes {
  bytes: number;
  gzipBytes: number;
}
interface Size extends Bytes {
  externalImports: string[];
}
export interface RuntimeSize {
  common: Size;
  bundled: Size;
  direct?: Size & { moduleCount: number; sharedRuntime: Bytes };
  importPath: string;
  bundler: string;
  compiler?: string;
}
export interface RuntimeTab {
  runtime: string;
  label: string;
  code: string;
  language: string;
  origin: string;
  parts: BoundPart[];
  size: RuntimeSize;
}

const STORAGE_KEY = "wui-runtime";

/** Held above the tabs: only the chosen runtime's folds are rendered, and a switch keeps them. */
interface Fold {
  open: boolean;
  onToggle: (open: boolean) => void;
}

function NativeParts({ parts, open, onToggle }: Fold & { parts: BoundPart[] }) {
  const { api, runtimes: t } = useMessages();
  return (
    <details
      className="wui-native-reference"
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
    >
      <summary>{t.bindings}</summary>
      {parts.map((part) => (
        <div key={part.name}>
          <p>
            <strong>
              <code>{part.name}</code>
            </strong>
          </p>
          {part.fields.length > 0 ? (
            <ScrollTable aria-label={part.name}>
              <thead>
                <tr>
                  <th>{api.prop}</th>
                  <th>{api.type}</th>
                  <th>{api.default}</th>
                  <th>{t.binding}</th>
                </tr>
              </thead>
              <tbody>
                {part.fields.map((f) => (
                  <tr key={f.source}>
                    <td>
                      <code>{f.name}</code>
                      {f.required ? (
                        <span className="wui-api__required"> {api.required}</span>
                      ) : null}
                    </td>
                    <td>
                      <code>{f.type}</code>
                    </td>
                    <td>{f.default === undefined ? "—" : <code>{f.default}</code>}</td>
                    <td>
                      {f.kind ? t[f.kind] : null} {f.property ? <code>.{f.property} </code> : null}
                      {f.binding ? <code>{f.binding}</code> : !f.kind ? "—" : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </ScrollTable>
          ) : null}
          {part.events.length ? (
            <p>
              {api.events} · <code>{part.events.join(", ")}</code>
            </p>
          ) : null}
          {part.slots.length ? (
            <p>
              {t.slots} ·{" "}
              <code>
                {part.slots
                  .map((s) => (s.scope.length ? `${s.name} (${s.scope.join(", ")})` : s.name))
                  .join(", ")}
              </code>
            </p>
          ) : null}
        </div>
      ))}
    </details>
  );
}

function Sizes({ size, open, onToggle }: Fold & { size: RuntimeSize }) {
  const t = useMessages().runtimes;
  const rows: [string, Bytes][] = [
    [t.bundle, size.bundled],
    [t.common, size.common],
  ];
  const direct = size.direct;
  if (direct)
    rows.push(
      [format(t.direct, { count: direct.moduleCount }), direct],
      [t.included, direct.sharedRuntime],
    );
  return (
    <details
      className="wui-native-reference"
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
    >
      <summary>
        {t.bundle} · {size.bundled.gzipBytes} B gzip
      </summary>
      <p>
        <code>{size.importPath}</code> · {size.bundler}
        {size.compiler ? ` · Svelte ${size.compiler}` : null}
      </p>
      <ScrollTable>
        <thead>
          <tr>
            <th>{t.measurement}</th>
            <th>{t.raw}</th>
            <th>gzip (B)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([title, b]) => (
            <tr key={title}>
              <th scope="row">{title}</th>
              <td>{b.bytes}</td>
              <td>{b.gzipBytes}</td>
            </tr>
          ))}
        </tbody>
      </ScrollTable>
      <p>
        {t.external} · <code>{size.bundled.externalImports.join(", ") || "—"}</code>
      </p>
      <p>
        {t.method}
        {direct ? ` ${t.directMethod}` : null}
      </p>
    </details>
  );
}

function Example({
  tab,
  rows,
  parts,
  sizes,
}: {
  tab: RuntimeTab;
  rows?: number;
  parts: Fold;
  sizes: Fold;
}) {
  const t = useMessages().runtimes;
  const locale = useLocale();
  const origin =
    tab.runtime === "elements"
      ? t.elementsOrigin
      : tab.runtime === "react"
        ? t.reactOrigin
        : format(t.origin, { origin: tab.label });
  return (
    <div data-runtime={tab.runtime} data-gzip={tab.size.bundled.gzipBytes}>
      <CodeBlock
        style={
          rows
            ? { blockSize: `calc(${rows}lh + 2rem)`, overflow: "auto", scrollbarGutter: "stable" }
            : undefined
        }
      >
        <code data-language={tab.language}>{tab.code}</code>
      </CodeBlock>
      <NativeParts parts={tab.parts} {...parts} />
      <Sizes size={tab.size} {...sizes} />
      <p className="wui-runtime-tabs__origin">{locale === "zh" ? origin : tab.origin}</p>
    </div>
  );
}

export function RuntimeTabsView({ component, tabs }: { component: string; tabs: RuntimeTab[] }) {
  const [active, setActive] = useState(tabs[0]?.runtime ?? "react");
  const [expanded, setExpanded] = useState(false);
  const [partsOpen, setPartsOpen] = useState(false);
  const [sizesOpen, setSizesOpen] = useState(false);
  const t = useMessages().runtimes;

  useEffect(() => {
    const stored = readStorage(STORAGE_KEY);
    setActive(tabs.find((tab) => tab.runtime === stored)?.runtime ?? tabs[0]?.runtime ?? "react");
  }, [tabs]);

  const rows = Math.min(18, Math.max(...tabs.map((tab) => tab.code.split("\n").length)));
  const choose = (runtime: string) => {
    setActive(runtime);
    writeStorage(STORAGE_KEY, runtime);
  };
  // Keep the runtime switch available even when code is collapsed.
  const reference = (tab: RuntimeTab) => (
    <details
      className="wui-native-reference wui-example-reference"
      open={expanded}
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary>
        {format(t.examples, { component })} · {tab.label}
      </summary>
      <Example
        tab={tab}
        rows={tabs.length > 1 ? rows : undefined}
        parts={{ open: partsOpen, onToggle: setPartsOpen }}
        sizes={{ open: sizesOpen, onToggle: setSizesOpen }}
      />
    </details>
  );
  if (tabs.length === 1 && tabs[0])
    return (
      <div className="wui-runtime-tabs" data-reference={component}>
        {reference(tabs[0])}
      </div>
    );
  return (
    <Tabs
      value={active}
      onValueChange={choose}
      className="wui-runtime-tabs"
      data-reference={component}
    >
      <TabsList aria-label={format(t.tabs, { component })}>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.runtime} value={tab.runtime}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.runtime} value={tab.runtime}>
          {active === tab.runtime ? reference(tab) : null}
        </TabsContent>
      ))}
    </Tabs>
  );
}

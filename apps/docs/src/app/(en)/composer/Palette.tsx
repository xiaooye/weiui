"use client";

import {
  type Component,
  catalog,
  type Document as DesignDocument,
  type Language,
} from "@weiui/composer-engine";
import { Badge, Button, Input } from "@weiui/react";
import { Fragment, type PointerEvent, useEffect, useMemo, useState } from "react";
import { type ComposerMessages, composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { contextual, paletteGroups } from "./model";

interface Props {
  doc: DesignDocument;
  selected: string;
  locale: Language;
  onAdd(component: Component, into?: string): void;
  onPress(e: PointerEvent, component: Component): void;
  dragged(): boolean;
}

const groups = paletteGroups(true);

let summaries: Promise<Readonly<Record<string, string>>> | undefined;
/** The Chinese summary of each component, derived when the site is built from its translated
 * component index (see `summaries.json/route.ts`); none when it cannot be read. */
function chineseSummaries() {
  summaries ??= fetch("/composer/summaries.json")
    .then((response) => (response.ok ? response.json() : {}))
    .catch(() => ({}));
  return summaries;
}

/** What a component is besides stable and in every runtime, in words: preview, React only. */
export const marksOf = (component: Component, t: ComposerMessages) => [
  ...(catalog[component].status === "preview" ? [t.statusPreview] : []),
  ...(catalog[component].reactOnly ? [t.reactOnly] : []),
];

function Entry({
  component,
  slot,
  locale,
  summary,
  onAdd,
  onPress,
  dragged,
}: {
  component: Component;
  slot?: string;
  locale: Language;
  /** The component's summary in the page's language, when there is one. */
  summary?: string;
  onAdd(): void;
  onPress(e: PointerEvent): void;
  dragged(): boolean;
}) {
  const t = composerMessages(locale);
  const id = `wc-entry-${component}${slot ? `-${slot}` : ""}`.replace(/\W/g, "-");
  const marks = marksOf(component, t);
  return (
    <li>
      <Button
        variant="outline"
        className="wc-entry"
        data-add={component}
        aria-label={format(t.add, { component })}
        aria-describedby={marks.length ? `${id}-marks ${id}` : id}
        onPointerDown={onPress}
        onClick={(e) => {
          if (!dragged() || e.detail === 0) onAdd();
        }}
      >
        <span className="wc-entry-name">
          <span aria-hidden="true">＋ </span>
          {component}
          {slot && <span className="wc-layer-slot">{format(t.slot, { slot })}</span>}
          {marks.length > 0 && (
            <span id={`${id}-marks`}>
              {marks.map((mark) => (
                <Fragment key={mark}>
                  {" "}
                  <Badge variant="outline" size="sm">
                    {mark}
                  </Badge>
                </Fragment>
              ))}
            </span>
          )}
        </span>
        <span id={id} className="wc-entry-description" lang={summary ? locale : "en"}>
          {summary ?? catalog[component].description}
        </span>
      </Button>
    </li>
  );
}

/** Every catalog name that is not a part, by kind; the parts of the selection's owner first. */
export function Palette({ doc, selected, locale, onAdd, onPress, dragged }: Props) {
  const t = composerMessages(locale);
  const [query, setQuery] = useState("");
  const [local, setLocal] = useState<Readonly<Record<string, string>>>({});
  useEffect(() => {
    let live = true;
    if (locale === "zh") chineseSummaries().then((found) => live && setLocal(found));
    else setLocal({});
    return () => {
      live = false;
    };
  }, [locale]);
  const summaryOf = (name: Component) => (locale === "zh" ? local[name] : undefined);
  const needle = query.trim().toLowerCase();
  const matches = (name: Component) =>
    !needle ||
    name.toLowerCase().includes(needle) ||
    catalog[name].description.toLowerCase().includes(needle) ||
    marksOf(name, t).some((mark) => mark.toLowerCase().includes(needle)) ||
    !!summaryOf(name)?.toLowerCase().includes(needle);
  const context = useMemo(() => contextual(doc, selected), [doc, selected]);
  const kinds: Readonly<Record<string, string>> = t.kinds;
  const shown = groups
    .map(([kind, names]) => [kind, names.filter(matches)] as const)
    .filter(([, names]) => names.length);
  const inside = context?.items.filter((item) => matches(item.component)) ?? [];
  return (
    <section className="wc-palette" aria-labelledby="wc-palette-title">
      <h2 id="wc-palette-title">{t.components}</h2>
      <label htmlFor="wc-palette-search" className="wc-label">
        {t.searchComponents}
      </label>
      <Input
        id="wc-palette-search"
        type="search"
        value={query}
        onValueChange={setQuery}
        autoComplete="off"
      />
      {context && inside.length > 0 && (
        <section aria-labelledby="wc-group-inside" className="wc-group wc-group-context">
          <h3 id="wc-group-inside">
            {format(t.inside, { component: `${context.host.component} · ${context.host.id}` })}
          </h3>
          <ul>
            {inside.map((item) => (
              <Entry
                key={`${item.component}:${item.slot ?? ""}`}
                component={item.component}
                slot={item.slot}
                locale={locale}
                summary={summaryOf(item.component)}
                onAdd={() => onAdd(item.component, context.host.id)}
                onPress={(e) => onPress(e, item.component)}
                dragged={dragged}
              />
            ))}
          </ul>
        </section>
      )}
      {shown.map(([kind, names]) => (
        <section key={kind} aria-labelledby={`wc-group-${kind}`} className="wc-group">
          <h3 id={`wc-group-${kind}`}>{kinds[kind] ?? kind}</h3>
          {kind === "host" && <p className="wc-help">{t.data.hostHint}</p>}
          <ul>
            {names.map((name) => (
              <Entry
                key={name}
                component={name}
                locale={locale}
                summary={summaryOf(name)}
                onAdd={() => onAdd(name)}
                onPress={(e) => onPress(e, name)}
                dragged={dragged}
              />
            ))}
          </ul>
        </section>
      ))}
      {!shown.length && !inside.length && (
        <p className="wc-hint" role="status">
          {format(t.noMatch, { query })}
        </p>
      )}
    </section>
  );
}

"use client";

import {
  type Component,
  catalog,
  type Document as DesignDocument,
  type Language,
} from "@weiui/composer-engine";
import { Button, Input } from "@weiui/react";
import { type PointerEvent, useMemo, useState } from "react";
import { format, messagesOf } from "../../../i18n";
import { contextual, paletteGroups } from "./model";

interface Props {
  doc: DesignDocument;
  selected: string;
  locale: Language;
  onAdd(component: Component, into?: string): void;
  onPress(e: PointerEvent, component: Component): void;
  dragged(): boolean;
}

const groups = paletteGroups();

function Entry({
  component,
  slot,
  locale,
  onAdd,
  onPress,
  dragged,
}: {
  component: Component;
  slot?: string;
  locale: Language;
  onAdd(): void;
  onPress(e: PointerEvent): void;
  dragged(): boolean;
}) {
  const t = messagesOf(locale).composer;
  const id = `wc-entry-${component}${slot ? `-${slot}` : ""}`.replace(/\W/g, "-");
  return (
    <li>
      <Button
        variant="outline"
        className="wc-entry"
        data-add={component}
        aria-label={format(t.add, { component })}
        aria-describedby={id}
        onPointerDown={onPress}
        onClick={(e) => {
          if (!dragged() || e.detail === 0) onAdd();
        }}
      >
        <span className="wc-entry-name">
          <span aria-hidden="true">＋ </span>
          {component}
          {slot && <span className="wc-layer-slot">{format(t.slot, { slot })}</span>}
        </span>
        <span id={id} className="wc-entry-description" lang="en">
          {catalog[component].description}
        </span>
      </Button>
    </li>
  );
}

/** Every catalog name that is not a part, by kind; the parts of the selection's owner first. */
export function Palette({ doc, selected, locale, onAdd, onPress, dragged }: Props) {
  const t = messagesOf(locale).composer;
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = (name: Component) =>
    !needle ||
    name.toLowerCase().includes(needle) ||
    catalog[name].description.toLowerCase().includes(needle);
  const context = useMemo(() => contextual(doc, selected), [doc, selected]);
  const kinds: Readonly<Record<string, string>> = t.kinds;
  const shown = groups
    .map(([kind, names]) => [kind, names.filter(matches)] as const)
    .filter(([, names]) => names.length);
  const local = context?.items.filter((item) => matches(item.component)) ?? [];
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
      {context && local.length > 0 && (
        <section aria-labelledby="wc-group-inside" className="wc-group wc-group-context">
          <h3 id="wc-group-inside">
            {format(t.inside, { component: `${context.host.component} · ${context.host.id}` })}
          </h3>
          <ul>
            {local.map((item) => (
              <Entry
                key={`${item.component}:${item.slot ?? ""}`}
                component={item.component}
                slot={item.slot}
                locale={locale}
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
          <ul>
            {names.map((name) => (
              <Entry
                key={name}
                component={name}
                locale={locale}
                onAdd={() => onAdd(name)}
                onPress={(e) => onPress(e, name)}
                dragged={dragged}
              />
            ))}
          </ul>
        </section>
      ))}
      {!shown.length && !local.length && (
        <p className="wc-hint" role="status">
          {format(t.noMatch, { query })}
        </p>
      )}
    </section>
  );
}

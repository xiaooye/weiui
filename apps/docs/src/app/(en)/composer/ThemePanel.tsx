"use client";

import type { DesignTheme, Language } from "@weiui/composer-engine";
import { Button, Input, SelectItem } from "@weiui/react";
import { useState } from "react";
import { composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import {
  DENSITIES,
  DEPTHS,
  type Evaluation,
  evaluate,
  formatRatio,
  THEME_FIELDS,
  type ThemeField,
  type ThemeValues,
  toThemeInput,
} from "../themes/lib/theme-state";
import { Choice } from "./Choice";
import { themeValuesOf } from "./model";

/**
 * The design's theme: `createTheme`'s fields, checked and measured by the themes page's own
 * functions. A value `createTheme` accepts applies at once; one it refuses stays in the field with
 * the reason, and the design keeps its last theme.
 */
export function ThemePanel({
  locale,
  theme,
  onTheme,
  onClose,
}: {
  locale: Language;
  theme: DesignTheme | undefined;
  onTheme(next: DesignTheme | undefined): void;
  onClose(): void;
}) {
  const t = composerMessages(locale).files;
  const [values, setValues] = useState<ThemeValues>(() => themeValuesOf(theme));
  const [result, setResult] = useState<Evaluation | undefined>(() =>
    theme ? evaluate(themeValuesOf(theme)) : undefined,
  );
  const change = (field: ThemeField, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    const evaluation = evaluate(next, field);
    setResult(evaluation);
    if (evaluation.ok) onTheme(toThemeInput(next));
  };
  const pairs = result?.ok ? result.theme.pairs : [];
  const missed = pairs.filter((pair) => pair.ratio < pair.target);
  return (
    <section
      className="wc-theme"
      aria-labelledby="wc-theme-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className="wc-row wc-changes-head">
        <h2 id="wc-theme-title" tabIndex={-1}>
          {t.themeTitle}
        </h2>
        <div className="wc-row">
          <Button
            variant="outline"
            disabled={!theme}
            onClick={() => {
              onTheme(undefined);
              setValues(themeValuesOf(undefined));
              setResult(undefined);
            }}
          >
            {t.themeRemove}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t.close}
          </Button>
        </div>
      </div>
      <p className="wc-help">{theme ? t.themeHint : `${t.themeNone} ${t.themeHint}`}</p>
      <div className="wc-theme-fields">
        {THEME_FIELDS.map((field) => {
          const id = `wc-theme-${field}`;
          const wrong = result && !result.ok && result.field === field ? result.message : undefined;
          if (field === "density")
            return (
              <div key={field} className="wc-theme-field">
                <Choice
                  id={id}
                  label={t.themeFields.density}
                  value={values.density}
                  onValueChange={(value) => change("density", value)}
                >
                  {DENSITIES.map((density) => (
                    <SelectItem className="wui-select__item" key={density} value={density}>
                      {t.densities[density]}
                    </SelectItem>
                  ))}
                </Choice>
              </div>
            );
          if (field === "depth" || field === "oled")
            return (
              <div key={field} className="wc-theme-field">
                <Choice
                  id={id}
                  label={t.themeFields[field]}
                  value={values[field]}
                  onValueChange={(value) => change(field, value)}
                >
                  {(field === "depth"
                    ? DEPTHS.map((depth) => [depth, t.depths[depth]] as const)
                    : (["false", "true"] as const).map((on) => [on, t.oled[on]] as const)
                  ).map(([value, name]) => (
                    <SelectItem className="wui-select__item" key={value} value={value}>
                      {name}
                    </SelectItem>
                  ))}
                </Choice>
              </div>
            );
          return (
            <div key={field} className="wc-theme-field">
              <label className="wc-label" htmlFor={id}>
                {t.themeFields[field]}
              </label>
              <Input
                id={id}
                value={values[field]}
                inputMode={field === "radius" ? "decimal" : undefined}
                spellCheck={false}
                invalid={wrong !== undefined}
                aria-describedby={wrong ? `${id}-error` : undefined}
                onValueChange={(value: string) => change(field, value)}
              />
              {wrong && (
                <p id={`${id}-error`} className="wc-field-error" lang="en">
                  {wrong}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {result?.ok && (
        <div className="wc-help" aria-live="polite">
          {missed.length ? (
            <>
              <p>{format(t.contrastMiss, { missed: missed.length, count: pairs.length })}</p>
              <ul>
                {missed.map((pair) => (
                  <li key={`${pair.scheme}:${pair.fg}:${pair.bg}`} lang="en">
                    {pair.scheme} · <code>{pair.fg}</code> / <code>{pair.bg}</code>:{" "}
                    {formatRatio(pair.ratio)} &lt; {pair.target}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>{format(t.contrastOk, { count: pairs.length })}</p>
          )}
        </div>
      )}
    </section>
  );
}

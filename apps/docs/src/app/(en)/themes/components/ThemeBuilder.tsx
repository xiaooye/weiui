"use client";

import { publicText } from "@weiui/core/distribution";
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  RadioGroup,
  RadioGroupItem,
  Slider,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToggleGroup,
  ToggleGroupItem,
} from "@weiui/react";
import { announce } from "@weiui/react/headless";
import type { Scheme, Theme } from "@weiui/tokens";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { type Locale, localizePath } from "../../../../i18n/config";
import { themesMessages } from "../../../../i18n/themes";
import { useScrollFocus } from "../../../../lib/use-scroll-focus";
import {
  createThemeCode,
  DEFAULT_VALUES,
  DENSITIES,
  DEPTHS,
  evaluate,
  exportCss,
  exportDtcg,
  PREVIEW_ATTRIBUTE,
  previewCss,
  SCHEMES,
  sameValues,
  searchFromValues,
  type ThemeField,
  type ThemeValues,
  valuesFromSearch,
} from "../lib/theme-state";
import { ThemePreview } from "./ThemePreview";
import { AdjustmentTable, ContrastTables } from "./ThemeReport";

/** An export text. It scrolls both ways, so it takes the focus while it overflows (WCAG 2.1.1). */
function ExportCode({ id, text }: { id: string; text: string }) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <pre ref={ref} className="wui-themes__code" tabIndex={useScrollFocus(ref)} data-export={id}>
      <code>{text}</code>
    </pre>
  );
}

interface State {
  /** What the form shows, as typed. */
  values: ThemeValues;
  /** The last values `createTheme` accepted, and their theme: what the page shows and the address holds. */
  applied: ThemeValues;
  theme: Theme;
  error?: { field: ThemeField; message: string };
}

function initialState(): State {
  const result = evaluate(DEFAULT_VALUES);
  if (!result.ok) throw new Error(`The default theme input is rejected: ${result.message}`);
  return { values: DEFAULT_VALUES, applied: DEFAULT_VALUES, theme: result.theme };
}

/** `values` through `createTheme`: a new theme, or the old one kept and the error on its field. */
function apply(state: State, values: ThemeValues, changed?: ThemeField): State {
  const result = evaluate(values, changed);
  if (result.ok) return { values, applied: values, theme: result.theme };
  return { ...state, values, error: { field: result.field, message: result.message } };
}

/** Puts the applied values in the address, without a history entry: the link is the theme. */
function writeAddress(values: ThemeValues) {
  const search = searchFromValues(values);
  if (search === window.location.search) return;
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${search}${window.location.hash}`,
  );
}

async function copy(text: string, done: string, failed: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    announce(done);
    return true;
  } catch {
    announce(failed, "assertive");
    return false;
  }
}

const TEXT_FIELDS = [
  ["brand", "brand", "brandHelp"],
  ["neutral", "neutral", "neutralHelp"],
] as const;
const FONT_FIELDS = [
  ["sans", "fontSans", "fontSansHelp"],
  ["mono", "fontMono", "fontMonoHelp"],
  ["display", "fontDisplay", "fontDisplayHelp"],
] as const;

/**
 * The interactive part of the theme builder: the inputs, the preview, the contrast and adjustment
 * tables and the exports, all from one `createTheme` result. The server renders it with the default
 * theme; once it runs, it reads the address and keeps it in step with the inputs.
 */
export function ThemeBuilder({ locale }: { locale: Locale }) {
  const t = themesMessages(locale);
  const id = useId();
  const [state, setState] = useState(initialState);
  const [scheme, setScheme] = useState<Scheme>("light");
  const [exportFormat, setExportFormat] = useState("css");
  const [copied, setCopied] = useState<string | undefined>();

  // The address names the theme: read it once the page runs (the server rendered the default).
  useEffect(() => {
    const fromAddress = valuesFromSearch(window.location.search);
    if (!sameValues(fromAddress, DEFAULT_VALUES)) {
      setState((current) => apply(current, fromAddress));
    }
  }, []);

  useEffect(() => {
    if (copied === undefined) return;
    const timer = setTimeout(() => setCopied(undefined), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const commit = (values: ThemeValues, changed?: ThemeField) => {
    // Leaving a field that was not changed generates nothing.
    if (state.error === undefined && sameValues(values, state.applied)) return;
    const next = apply(state, values, changed);
    setState(next);
    if (next.error === undefined) writeAddress(next.applied);
  };
  const edit = (field: ThemeField, value: string) =>
    setState((current) => ({ ...current, values: { ...current.values, [field]: value } }));
  const commitOnEnter = (field: ThemeField) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") commit(state.values, field);
  };
  const errorOf = (field: ThemeField) =>
    state.error?.field === field ? state.error.message : undefined;
  const copyAndSay = async (key: string, text: string, done: string) => {
    if (await copy(text, done, t.copyFailed)) setCopied(key);
  };

  const radius = Number(state.values.radius);
  const css = exportCss(state.theme, state.applied);
  const code = publicText(createThemeCode(state.applied));
  const dtcg = {
    light: exportDtcg(state.theme, state.applied, "light"),
    dark: exportDtcg(state.theme, state.applied, "dark"),
  };
  const textField = (field: ThemeField, label: string, help: string) => (
    <Field key={field} error={errorOf(field)}>
      <FieldLabel>{label}</FieldLabel>
      <Input
        name={field}
        value={state.values[field]}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => edit(field, event.currentTarget.value)}
        onBlur={() => commit(state.values, field)}
        onKeyDown={commitOnEnter(field)}
      />
      <FieldDescription>{help}</FieldDescription>
    </Field>
  );

  return (
    <>
      <div className="wui-themes__layout">
        <section className="wui-themes__section" aria-labelledby={`${id}-inputs`}>
          <h2 id={`${id}-inputs`} className="wui-themes__heading">
            {t.inputs}
          </h2>
          <p className="wui-themes__help">{t.inputsHelp}</p>
          {TEXT_FIELDS.map(([field, label, help]) => textField(field, t[label], t[help]))}
          <Field error={errorOf("radius")}>
            <FieldLabel>{t.radius}</FieldLabel>
            <div className="wui-themes__slider">
              <Slider
                name="radius"
                min={0}
                max={4}
                step={0.25}
                value={Number.isFinite(radius) ? Math.min(4, Math.max(0, radius)) : 1}
                formatValueText={(value) => t.radiusValue.replace("{value}", String(value))}
                onValueChange={(value) =>
                  commit({ ...state.values, radius: String(value) }, "radius")
                }
              />
              <span aria-hidden="true" className="wui-themes__value">
                {t.radiusValue.replace("{value}", state.values.radius)}
              </span>
            </div>
            <FieldDescription>{t.radiusHelp}</FieldDescription>
          </Field>
          <Field error={errorOf("density")}>
            <FieldLabel>{t.density}</FieldLabel>
            <RadioGroup
              name="density"
              value={state.values.density}
              onValueChange={(value) => commit({ ...state.values, density: value }, "density")}
            >
              {DENSITIES.map((density) => (
                <RadioGroupItem key={density} value={density} label={t[density]} />
              ))}
            </RadioGroup>
            <FieldDescription>{t.densityHelp}</FieldDescription>
          </Field>
          <Field error={errorOf("depth")}>
            <FieldLabel>{t.depth}</FieldLabel>
            <RadioGroup
              name="depth"
              value={state.values.depth}
              onValueChange={(value) => commit({ ...state.values, depth: value }, "depth")}
            >
              {DEPTHS.map((depth) => (
                <RadioGroupItem key={depth} value={depth} label={t[depth]} />
              ))}
            </RadioGroup>
            <FieldDescription>{t.depthHelp}</FieldDescription>
          </Field>
          <Switch
            name="oled"
            label={t.oled}
            checked={state.values.oled === "true"}
            onChange={(event) =>
              commit({ ...state.values, oled: String(event.target.checked) }, "oled")
            }
          />
          {FONT_FIELDS.map(([field, label, help]) => textField(field, t[label], t[help]))}
          <div className="wui-themes__actions">
            <Button
              variant="outline"
              onClick={() => copyAndSay("link", window.location.href, t.linkCopied)}
            >
              {copied === "link" ? t.linkCopied : t.copyLink}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                commit(DEFAULT_VALUES);
                announce(t.resetDone);
              }}
            >
              {t.reset}
            </Button>
          </div>
        </section>

        <section className="wui-themes__section" aria-labelledby={`${id}-preview`}>
          <h2 id={`${id}-preview`} className="wui-themes__heading">
            {t.preview}
          </h2>
          <p className="wui-themes__help">{t.previewHelp}</p>
          {state.error ? <p className="wui-themes__kept">{t.keptPrevious}</p> : null}
          <ToggleGroup
            type="single"
            label={t.previewScheme}
            value={scheme}
            onValueChange={(value) => {
              if (value === "light" || value === "dark") setScheme(value);
            }}
          >
            <ToggleGroupItem value="light">{t.light}</ToggleGroupItem>
            <ToggleGroupItem value="dark">{t.dark}</ToggleGroupItem>
          </ToggleGroup>
          {/* The generator's stylesheet, scoped to the preview element (see `previewCss`). Its
              values are the generator's output; font lists cannot hold `<`, `{` or `;`. */}
          <style>{previewCss(state.theme)}</style>
          <div
            {...{ [PREVIEW_ATTRIBUTE]: "" }}
            data-scheme={scheme}
            className={scheme === "dark" ? "wui-themes-preview dark" : "wui-themes-preview"}
          >
            <ThemePreview t={t} guideHref={localizePath("/docs/tokens", locale)} />
          </div>
        </section>
      </div>

      <section className="wui-themes__section" aria-labelledby={`${id}-contrast`}>
        <h2 id={`${id}-contrast`} className="wui-themes__heading">
          {t.contrast}
        </h2>
        <ContrastTables pairs={state.theme.pairs} t={t} />
      </section>

      <section className="wui-themes__section" aria-labelledby={`${id}-adjustments`}>
        <h2 id={`${id}-adjustments`} className="wui-themes__heading">
          {t.adjustments}
        </h2>
        <AdjustmentTable adjustments={state.theme.adjustments} t={t} />
      </section>

      <section className="wui-themes__section" aria-labelledby={`${id}-export`}>
        <h2 id={`${id}-export`} className="wui-themes__heading">
          {t.export}
        </h2>
        <Tabs value={exportFormat} onValueChange={setExportFormat}>
          <TabsList aria-label={t.exportFormats}>
            <TabsTrigger value="css">{t.exportCss}</TabsTrigger>
            <TabsTrigger value="dtcg">{t.exportDtcg}</TabsTrigger>
            <TabsTrigger value="code">{t.exportCode}</TabsTrigger>
          </TabsList>
          {(
            [
              ["css", css, t.exportCssHelp, t.copyCss, t.cssCopied],
              ["code", code, t.exportCodeHelp, t.copyCode, t.codeCopied],
            ] as const
          ).map(([format, text, help, label, done]) => (
            <TabsContent key={format} value={format} className="wui-themes__export">
              <div className="wui-themes__export-bar">
                <p className="wui-themes__help">{help}</p>
                <Button variant="outline" onClick={() => copyAndSay(format, text, done)}>
                  {copied === format ? done : label}
                </Button>
              </div>
              <ExportCode id={format} text={text} />
            </TabsContent>
          ))}
          {/* One document per scheme, as toDtcg writes them: the dark one is the full dark set. */}
          <TabsContent value="dtcg" className="wui-themes__export">
            <p className="wui-themes__help wui-themes__export-help">{t.exportDtcgHelp}</p>
            {SCHEMES.map((scheme) => {
              const key = `dtcg-${scheme}`;
              const [label, done] =
                scheme === "light"
                  ? [t.copyDtcgLight, t.dtcgLightCopied]
                  : [t.copyDtcgDark, t.dtcgDarkCopied];
              return (
                <div key={scheme}>
                  <div className="wui-themes__export-bar">
                    <h3 className="wui-themes__subheading">
                      {scheme === "light" ? t.schemeLight : t.schemeDark}
                    </h3>
                    <Button variant="outline" onClick={() => copyAndSay(key, dtcg[scheme], done)}>
                      {copied === key ? done : label}
                    </Button>
                  </div>
                  <ExportCode id={key} text={dtcg[scheme]} />
                </div>
              );
            })}
          </TabsContent>
        </Tabs>
      </section>
    </>
  );
}

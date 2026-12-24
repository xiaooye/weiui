import type { ContrastKind, Scheme, ThemeAdjustment, ThemePair } from "@weiui/tokens";
import { format } from "../../../../i18n/format";
import type { ThemesMessages } from "../../../../i18n/themes";
import { formatRatio, groupPairs, SCHEMES } from "../lib/theme-state";

const KIND_LABEL: Readonly<Record<ContrastKind, keyof ThemesMessages>> = {
  text: "kindText",
  "ui-text": "kindUiText",
  "non-text": "kindNonText",
};
const SCHEME_LABEL: Readonly<Record<Scheme, keyof ThemesMessages>> = {
  light: "schemeLight",
  dark: "schemeDark",
};

/**
 * `theme.pairs` as tables: one per scheme and kind, each row a pair with its measured ratio and the
 * ratio it must reach. The row's `data-*` attributes carry the same values unformatted, for a
 * program reading the page.
 */
export function ContrastTables({ pairs, t }: { pairs: readonly ThemePair[]; t: ThemesMessages }) {
  const groups = groupPairs(pairs);
  const failing = pairs.filter((pair) => pair.ratio < pair.target).length;
  return (
    <>
      <p className="wui-themes__help">{t.contrastHelp}</p>
      <p className="wui-themes__summary" data-pairs={pairs.length} data-failing={failing}>
        {format(t.contrastSummary, { count: pairs.length, failing })}
      </p>
      {SCHEMES.map((scheme) => (
        <div key={scheme} className="wui-themes__scheme">
          <h3 className="wui-themes__subheading">{t[SCHEME_LABEL[scheme]]}</h3>
          {groups
            .filter((group) => group.scheme === scheme)
            .map((group) => (
              <div key={group.kind} className="wui-themes__table-wrap">
                <table
                  className="wui-themes__table"
                  data-scheme={group.scheme}
                  data-kind={group.kind}
                >
                  <caption>
                    {format(t.caption, { kind: t[KIND_LABEL[group.kind]], target: group.target })}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">{t.foreground}</th>
                      <th scope="col">{t.background}</th>
                      <th scope="col">{t.ratio}</th>
                      <th scope="col">{t.required}</th>
                      <th scope="col">{t.result}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.pairs.map((pair) => {
                      const meets = pair.ratio >= pair.target;
                      return (
                        <tr
                          key={`${pair.fg}|${pair.bg}`}
                          data-fg={pair.fg}
                          data-bg={pair.bg}
                          data-ratio={pair.ratio}
                          data-target={pair.target}
                        >
                          <td>
                            <code>{pair.fg}</code>
                          </td>
                          <td>
                            <code>{pair.bg}</code>
                          </td>
                          <td className="wui-themes__number">{formatRatio(pair.ratio)}:1</td>
                          <td className="wui-themes__number">{pair.target}:1</td>
                          <td data-meets={meets}>{meets ? t.pass : t.fail}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
        </div>
      ))}
    </>
  );
}

/** `theme.adjustments`: each color the generator moved, from what to what, and its reason. */
export function AdjustmentTable({
  adjustments,
  t,
}: {
  adjustments: readonly ThemeAdjustment[];
  t: ThemesMessages;
}) {
  return (
    <>
      <p className="wui-themes__help">{t.adjustmentsHelp}</p>
      {adjustments.length === 0 ? (
        <p data-adjustments={0}>{t.adjustmentsNone}</p>
      ) : (
        <div className="wui-themes__table-wrap">
          <table className="wui-themes__table" data-adjustments={adjustments.length}>
            <caption className="wui-sr-only">{t.adjustments}</caption>
            <thead>
              <tr>
                <th scope="col">{t.scheme}</th>
                <th scope="col">{t.token}</th>
                <th scope="col">{t.from}</th>
                <th scope="col">{t.to}</th>
                <th scope="col">{t.reason}</th>
              </tr>
            </thead>
            <tbody>
              {adjustments.map((adjustment) => (
                <tr
                  key={`${adjustment.scheme}|${adjustment.token}`}
                  data-scheme={adjustment.scheme}
                  data-token={adjustment.token}
                >
                  <td>{t[adjustment.scheme]}</td>
                  <td>
                    <code>{adjustment.token}</code>
                  </td>
                  <td>
                    <code>{adjustment.from}</code>
                  </td>
                  <td>
                    <code>{adjustment.to}</code>
                  </td>
                  <td lang="en">{adjustment.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

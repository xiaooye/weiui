import { Check } from "@weiui/icons/react";
import Link from "next/link";
import { type Locale, localizePath } from "../../i18n/config";
import { renderLocale } from "../../i18n/server";
import { libraries, libraryComparison, references } from "../../lib/library-comparison";
import { ScrollTable } from "../mdx/ScrollTable";
import "../../styles/library-comparison.css";

export function LibraryComparison({
  locale = renderLocale().content,
  home = false,
}: {
  locale?: Locale;
  home?: boolean;
}) {
  const t = libraryComparison(locale);
  return (
    <section className={home ? "wei-matrix wei-wrap" : "wei-matrix"} aria-label={t.title}>
      {home && <h2>{t.title}</h2>}
      <ScrollTable className="wei-matrix__table" aria-label={t.title}>
        <thead>
          <tr>
            <th scope="col">{t.label}</th>
            {libraries.map(([name, url], index) => (
              <th key={name} scope="col">
                {index === 0 ? (
                  <Link href={localizePath(url, locale)}>{name}</Link>
                ) : (
                  <a href={url}>{name}</a>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map(([feature, value, shadcn, hero, headless, radix, path]) => (
            <tr key={feature}>
              <th scope="row">{feature}</th>
              <td>
                <Link href={localizePath(path, locale)}>
                  <Check aria-hidden="true" size={16} />
                  {value}
                </Link>
              </td>
              {[shadcn, hero, headless, radix].map((text, index) => (
                <td key={libraries[index + 1]?.[0]}>{text || <span title={t.unknown}>—</span>}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </ScrollTable>
      <div className="wei-matrix__foot">
        <span>{t.note}</span>
        <details>
          <summary>{t.sources}</summary>
          <div>
            {references.map(([name, href]) => (
              <a href={href} key={href}>
                {name}
              </a>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}

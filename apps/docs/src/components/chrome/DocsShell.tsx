import type { Locale } from "../../i18n/config";
import { messagesOf } from "../../i18n/index";
import { Breadcrumbs } from "./Breadcrumbs";
import { DocsPager } from "./DocsPager";
import { EditOnGitHub } from "./EditOnGitHub";
import { Header } from "./Header";
import { MAIN_ID } from "./main-id";
import { Sidebar } from "./Sidebar";
import { TableOfContents } from "./TableOfContents";

/**
 * The frame of a documentation page: header, sidebar, the page in `<main>`, the outline. `footer`
 * is what closes the page inside `<main>`; by default the edit link and the pager. A translated
 * tree passes its own, since only the page knows whether its text is a translation.
 */
export function DocsShell({
  locale,
  children,
  footer,
}: {
  locale: Locale;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const messages = messagesOf(locale);
  return (
    <>
      <Header />
      <div className="wui-docs-shell">
        <Sidebar />
        <main
          id={MAIN_ID}
          tabIndex={-1}
          aria-label={messages.landmarks.main}
          className="wui-docs-prose wui-docs-main"
        >
          <Breadcrumbs />
          {children}
          {footer === undefined ? (
            <>
              <EditOnGitHub />
              <DocsPager />
            </>
          ) : (
            footer
          )}
        </main>
        <TableOfContents />
      </div>
    </>
  );
}

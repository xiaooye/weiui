import { DocsShell } from "../../../components/chrome/DocsShell";

/** The page closes itself (edit link, pager): only it knows whether its text is a translation. */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <DocsShell locale="zh" footer={null}>
      {children}
    </DocsShell>
  );
}

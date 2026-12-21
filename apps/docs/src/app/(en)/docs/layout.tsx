import { DocsShell } from "../../../components/chrome/DocsShell";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return <DocsShell locale="en">{children}</DocsShell>;
}

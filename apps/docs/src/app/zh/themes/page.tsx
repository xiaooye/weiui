import { ThemesPage, themesMetadata } from "../../(en)/themes/components/ThemesPage";

export const metadata = themesMetadata("zh");

export default function Page() {
  return <ThemesPage locale="zh" />;
}

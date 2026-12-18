import { ThemesPage, themesMetadata } from "./components/ThemesPage";

export const metadata = themesMetadata("en");

export default function Page() {
  return <ThemesPage locale="en" />;
}

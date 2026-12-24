import type { Messages } from "../index";
import { composer } from "./zh/composer";
import { home } from "./zh/home";
import { shell } from "./zh/shell";
import { themes } from "./zh/themes";

/**
 * 站点界面文字的简体中文版。键必须与 `en.ts` 逐一对应（类型保证：缺一个或多一个都无法编译）。
 * 用词遵守 `../GLOSSARY.md`：组件名、包名、API 名保留英文。
 */
export const zh: Messages = { ...shell, composer, home, themes };

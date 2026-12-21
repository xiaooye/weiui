// Copies the flat design tokens of @weiui/tokens into data/ so the published server needs no
// other package to answer `get_tokens`. Skips with a note when the tokens are not built.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "..", "tokens", "dist", "tokens.json");
if (!existsSync(source)) {
  console.warn("[@weiui/mcp] tokens are not built: data/tokens.json not written");
} else {
  mkdirSync(join(root, "data"), { recursive: true });
  copyFileSync(source, join(root, "data", "tokens.json"));
}

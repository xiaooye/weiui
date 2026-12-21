// Prints a family's example as a page writes it, from its anatomy and its data in `examples.ts`:
//   tsx packages/elements/scripts/example.ts Tabs      (pnpm --filter @weiui/elements example Tabs)
import { anatomies } from "./anatomy.generated";
import { examples } from "./examples";
import { pageOf, printMarkup } from "./markup";

const name = process.argv[2];
const example = name === undefined ? undefined : examples[name];
if (name === undefined || example === undefined) {
  console.error(`Usage: example <Family>, one of: ${Object.keys(examples).sort().join(", ")}`);
  process.exit(1);
}
console.log(pageOf(printMarkup(anatomies, example)));

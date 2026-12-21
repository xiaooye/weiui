import { fileURLToPath } from "node:url";
import { buildEsm } from "../../../scripts/lib/compile.mjs";

await buildEsm(fileURLToPath(new URL("../", import.meta.url)));

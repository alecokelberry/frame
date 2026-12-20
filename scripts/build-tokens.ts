// Writes tokens/frame.tokens.json from src/index.css. Run with `pnpm tokens`.
import { readFileSync, writeFileSync } from "node:fs";

import { buildDtcg } from "../src/design/dtcg.ts";

const css = readFileSync("src/index.css", "utf8");
writeFileSync("tokens/frame.tokens.json", `${JSON.stringify(buildDtcg(css), null, "\t")}\n`);

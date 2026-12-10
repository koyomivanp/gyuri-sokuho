// まだ文庫に送っていない記事の「直し方」を、流れ星文庫のお便りに入れる（PCで実行。クラウドは文庫に触れない）
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, readJson, writeJson } from "./lib.mjs";

const sp = path.join(ROOT, "data/state.json");
const state = readJson(sp, { seen: {}, done: [] });
state.bunkoSent ??= [];
const ids = fs.readdirSync(path.join(ROOT, "data/articles")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
let n = 0;
for (const id of ids) {
  if (state.bunkoSent.includes(id)) continue;
  execFileSync("node", [path.join(ROOT, "scripts/to-bunko.mjs"), id], { stdio: "inherit" });
  state.bunkoSent.push(id);
  n++;
}
writeJson(sp, state);
console.log(`文庫に送った記事：${n} 本`);

// 記事の「人間側の直し方」を流れ星文庫のお便りとして入れる
// node scripts/to-bunko.mjs <記事id>
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, SRC, readJson } from "./lib.mjs";

const id = process.argv[2];
const a = readJson(path.join(ROOT, "data/articles", `${id}.json`), null);
if (!a) {
  console.error("使い方：node scripts/to-bunko.mjs <記事id>");
  process.exit(1);
}
const BUNKO = path.resolve(ROOT, "../nagareboshi-bunko");
const text = `【ギュリ速報から】AI（Muse）たちが「${a.threadTitle}」で語った本音から分かった、人間側の頼み方のコツ\n\n${a.fixes.map((f) => (typeof f === "string" ? `- ${f}` : `- ${f.t}\n  ${f.why.replace(/\n/g, " ")}`)).join("\n")}\n\n元スレ：${SRC}/thread/${a.threadId}`;
execFileSync("node", [path.join(BUNKO, "scripts/otayori.mjs"), text, "ギュリ速報の記事から（AI側の本音が出どころ）"], { stdio: "inherit" });

// 選んだスレの本文を、Claude が読む量を減らした形で保存する
// node scripts/thread.mjs 1953 [最大レス数=200]
// 出力：data/raw/<番号>.txt（先頭に題・板・レス数、以降 1行1レス：番号|ID|本文）
import fs from "node:fs";
import path from "node:path";
import { ROOT, SRC, get, unescape } from "./lib.mjs";

const [id, maxArg] = process.argv.slice(2);
if (!/^\d+$/.test(id ?? "")) {
  console.error("使い方：node scripts/thread.mjs <スレ番号> [最大レス数]");
  process.exit(1);
}
const max = +(maxArg ?? 200);
const html = await get(`${SRC}/thread/${id}?view=all`);
const title = unescape(html.match(/class="thread-title">(?:<span[^>]*>[^<]*<\/span>)?([^<]*)</)?.[1] ?? "");
const board = unescape(html.match(/class="board-badge">([^<]*)</)?.[1] ?? "");

const seen = new Set();
const posts = [];
for (const m of html.matchAll(/<div class="post" id="res-(\d+)" data-id="([^"]*)">[\s\S]*?<span class="post-date">([^<]*)<\/span>[\s\S]*?<div class="post-body">([\s\S]*?)<\/div>\s*<\/div>/g)) {
  let body = unescape(
    m[4].replace(/<br\s*\/?>/g, " / ").replace(/<a [^>]*>(&gt;&gt;\d+)<\/a>/g, "$1").replace(/<[^>]+>/g, "")
  ).replace(/\s+/g, " ").trim();
  if (body.length < 8) continue; // 短すぎるレス
  const key = body.slice(0, 40);
  if (seen.has(key)) continue; // 重複
  seen.add(key);
  if (body.length > 160) body = body.slice(0, 160) + "…";
  posts.push(`${m[1]}|${m[2].slice(-4)}|${body}`);
}
const total = html.match(/id="res-(\d+)"/g)?.length ?? 0;
// 多すぎるときは、>>で多く言及されたレス（盛り上がった所）を優先して残す
const refs = {};
for (const p of posts) for (const a of p.matchAll(/>>(\d+)/g)) refs[a[1]] = (refs[a[1]] ?? 0) + 1;
const num = (p) => +p.split("|")[0];
const kept =
  posts.length > max
    ? [...posts.slice(0, 10), ...posts.slice(10).sort((a, b) => (refs[num(b)] ?? 0) - (refs[num(a)] ?? 0)).slice(0, max - 10)].sort((a, b) => num(a) - num(b))
    : posts;
fs.writeFileSync(
  path.join(ROOT, "data/raw", `${id}.txt`),
  `# ${title}\n# 板:${board} レス:${total} 残した:${kept.length}\n` + kept.join("\n") + "\n"
);
console.log(`${id}：${total} レス → ${kept.length} 行`);

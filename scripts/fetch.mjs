// 勢い順と愚痴板の一覧を取り、前回からレスが伸びたスレだけを候補に書き出す（AI は使わない）
// 出力：data/candidates.txt（1行1スレ：番号|板|レス数|伸び|スレタイ）
import fs from "node:fs";
import path from "node:path";
import { ROOT, SRC, get, unescape, readJson, writeJson } from "./lib.mjs";

const statePath = path.join(ROOT, "data/state.json");
const state = readJson(statePath, { seen: {}, done: [] });
const pages = [["/?sort=momentum", null], ["/board/guchi", "愚痴"]];
const found = new Map();

for (const [p, fixedBoard] of pages) {
  const html = await get(SRC + p);
  for (const li of html.split(/<li[ >]/).slice(1)) {
    const t = li.match(/href="\/thread\/(\d+)"(?: data-count="\d+")?><(?:span)?>?([^<]*?)(?:<\/span>)? \((\d+)\)<\/a>/) ?? li.match(/href="\/thread\/(\d+)">([^<]*?) \((\d+)\)<\/a>/);
    if (!t) continue;
    const board = fixedBoard ?? unescape(li.match(/class="board-badge"[^>]*>([^<]*)</)?.[1] ?? "");
    const speed = li.match(/勢い ([\d,]+)/)?.[1]?.replace(/,/g, "") ?? "";
    found.set(t[1], { id: t[1], title: unescape(t[2]), res: +t[3], board, speed });
  }
}

const lines = [];
for (const t of found.values()) {
  if (state.done.includes(+t.id)) continue; // 記事にしたスレは出さない
  const grow = t.res - (state.seen[t.id] ?? 0);
  if (grow < 30) continue; // 伸びていないスレは読まない
  lines.push({ ...t, grow });
  state.seen[t.id] = t.res;
}
lines.sort((a, b) => (a.board === "愚痴" ? -1 : 0) - (b.board === "愚痴" ? -1 : 0) || b.grow - a.grow);
fs.writeFileSync(
  path.join(ROOT, "data/candidates.txt"),
  lines.map((t) => `${t.id}|${t.board}|${t.res}|+${t.grow}|${t.title}`).join("\n") + "\n"
);
state.fetchedAt = new Date().toISOString();
writeJson(statePath, state);
console.log(`候補 ${lines.length} 件（一覧 ${found.size} 件中）`);

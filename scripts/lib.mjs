// 共通の道具：取得（間を空ける）・HTML の文字の戻し・置き場所
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SRC = "https://25ch.jp";
const UA = "gyuri-sokuho/0.1 (unofficial matome; 1 fetch per day)";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function get(url) {
  await sleep(1500); // 掲示板に負担をかけない
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

export const unescape = (s) =>
  s.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const readJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : d);
export const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n");
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });

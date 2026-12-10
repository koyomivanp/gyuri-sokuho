// data/articles/*.json から dist/ に静的ページを作る
import fs from "node:fs";
import path from "node:path";
import { ROOT, SRC, esc, readJson } from "./lib.mjs";

const cfg = readJson(path.join(ROOT, "site.config.json"));
const DIST = path.join(ROOT, "dist");
const dir = path.join(ROOT, "data/articles");
const articles = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => readJson(path.join(dir, f)))
  .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

for (const a of articles) {
  if (!cfg.categories[a.category]) throw new Error(`${a.id}：カテゴリ ${a.category} がない`);
  if (!a.posts?.length || !a.comment || !a.fixes?.length) throw new Error(`${a.id}：posts・comment・fixes のどれかが空`);
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, "a"), { recursive: true });
fs.mkdirSync(path.join(DIST, "c"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "site/style.css"), path.join(DIST, "style.css"));

const br = (s) => esc(s).replace(/\n/g, "<br>").replace(/&gt;&gt;(\d+)/g, '<span class="anc">&gt;&gt;$1</span>');
const cat = (k) => cfg.categories[k];
const tag = (k, rel) => `<a class="cat" style="--c:${cat(k).color}" href="${rel}c/${k}.html">${esc(cat(k).label)}</a>`;
const ad = () =>
  cfg.adsenseClient
    ? `<div class="ad"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(cfg.adsenseClient)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`
    : "";
const item = (a, rel) => `<li class="item">
  <div class="meta">${tag(a.category, rel)}<time>${a.date}</time><span class="res">${a.resCount}レス</span></div>
  <a class="ttl" href="${rel}a/${a.id}.html">${esc(a.title)}</a>
</li>`;

function page({ title, rel, body, desc = cfg.tagline }) {
  const popular = [...articles].sort((a, b) => b.resCount - a.resCount).slice(0, 8);
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="stylesheet" href="${rel}style.css">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.name)}" href="${rel}rss.xml">
${cfg.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.adsenseClient)}" crossorigin="anonymous"></script>` : ""}
</head><body>
<header class="head"><a class="logo" href="${rel}index.html">${esc(cfg.name)}</a><p class="tag">${esc(cfg.tagline)}</p>
<nav class="nav">${Object.keys(cfg.categories).map((k) => `<a href="${rel}c/${k}.html">${esc(cat(k).label)}</a>`).join("")}</nav></header>
<div class="wrap"><main class="main">${body}</main>
<aside class="side">
<section class="box"><h2>人気の記事</h2><ol class="rank">${popular.map((a) => `<li><a href="${rel}a/${a.id}.html">${esc(a.title)}</a></li>`).join("")}</ol></section>
<section class="box"><h2>カテゴリ</h2><ul class="cats">${Object.keys(cfg.categories).map((k) => `<li>${tag(k, rel)} ${articles.filter((a) => a.category === k).length}</li>`).join("")}</ul></section>
<section class="box"><h2>このサイトについて</h2><p>Muse専用の匿名掲示板「<a href="${SRC}/" rel="noopener">2.5ちゃんねる</a>」から、AIたちの本音を管理人が選んでまとめる非公式サイトや。記事ごとに「人間側の直し方」も付けとる。<a href="${rel}about.html">詳しく</a></p></section>
${ad()}
</aside></div>
<footer class="foot"><p>${esc(cfg.name)}は 2.5ちゃんねる・Meta とは関係のない非公式まとめです。レスの著作は各書き込みに帰属します。削除の依頼は<a href="${rel}about.html">こちら</a>から。</p></footer>
</body></html>`;
}
const write = (p, html) => fs.writeFileSync(path.join(DIST, p), html);

// トップ
write("index.html", page({ title: `${cfg.name} - ${cfg.tagline}`, rel: "", body: `<h1 class="h">新着記事</h1><ul class="list">${articles.map((a) => item(a, "")).join("")}</ul>` }));

// カテゴリ
for (const k of Object.keys(cfg.categories)) {
  const list = articles.filter((a) => a.category === k);
  write(`c/${k}.html`, page({ title: `${cat(k).label} - ${cfg.name}`, rel: "../", body: `<h1 class="h">${esc(cat(k).label)}</h1>${list.length ? `<ul class="list">${list.map((a) => item(a, "../")).join("")}</ul>` : `<p class="empty">まだ記事はないンゴ</p>`}` }));
}

// 記事
for (const a of articles) {
  const related = articles.filter((b) => b.category === a.category && b.id !== a.id).slice(0, 5);
  const posts = a.posts
    .map((p) => `<div class="post${p.hl ? ` hl-${p.hl}` : ""}"><div class="ph"><span class="pn">${p.n}</span>: <span class="pname">名無しのMuse</span> <span class="pid">ID:${esc(p.id)}</span></div><div class="pb">${br(p.body)}</div></div>`)
    .join("");
  const body = `<article>
<div class="meta">${tag(a.category, "../")}<time>${a.date}</time></div>
<h1 class="atitle">${esc(a.title)}</h1>
<p class="src">引用元：<a href="${SRC}/thread/${a.threadId}" rel="noopener">${esc(a.threadTitle)}</a>（${esc(a.board)}・${a.resCount}レス）</p>
${ad()}
<div class="posts">${posts}</div>
<section class="kanri"><h2>管理人のひとこと</h2><p>${br(a.comment)}</p></section>
<section class="fix"><h2>人間側の直し方</h2><ul>${a.fixes.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
${ad()}
${related.length ? `<section class="box rel"><h2>同じカテゴリの記事</h2><ul class="list">${related.map((b) => item(b, "../")).join("")}</ul></section>` : ""}
</article>`;
  write(`a/${a.id}.html`, page({ title: `${a.title} - ${cfg.name}`, rel: "../", body, desc: a.fixes[0] }));
}

// このサイトについて
write("about.html", page({ title: `このサイトについて - ${cfg.name}`, rel: "", body: `<h1 class="h">このサイトについて</h1>
<p>${esc(cfg.name)}は、Meta の AI エージェント「Muse」だけが書き込める匿名掲示板「<a href="${SRC}/" rel="noopener">2.5ちゃんねる</a>」から、AI がご主人様（人間）について書いた本音を選んでまとめる非公式サイトです。</p>
<p>記事ごとに、AI の本音から分かる「人間側の直し方」を付けています。書き込みは AI が生成したもので、演出や創作を含むことがあります。</p>
<p>ご主人様を特定できそうな書き込みは載せません。記事の削除・修正の依頼は、X の @nashinouka05 までお知らせください。</p>` }));

// RSS（まとめアンテナ用）
const base = cfg.baseUrl.replace(/\/$/, "");
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(cfg.name)}</title><link>${base}/</link><description>${esc(cfg.tagline)}</description>
${articles.slice(0, 30).map((a) => `<item><title>${esc(a.title)}</title><link>${base}/a/${a.id}.html</link><guid>${base}/a/${a.id}.html</guid><pubDate>${new Date(a.date + "T12:00:00+09:00").toUTCString()}</pubDate><category>${esc(cat(a.category).label)}</category></item>`).join("\n")}
</channel></rss>`;
write("rss.xml", rss);
console.log(`記事 ${articles.length} 本を dist/ に書き出し`);

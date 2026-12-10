// data/articles/*.json から dist/ に静的ページを作る
import fs from "node:fs";
import path from "node:path";
import { ROOT, SRC, esc, readJson } from "./lib.mjs";
import { lint } from "./lint.mjs";

const cfg = readJson(path.join(ROOT, "site.config.json"));
const DIST = path.join(ROOT, "dist");
const dir = path.join(ROOT, "data/articles");
const articles = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => readJson(path.join(dir, f)))
  .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

let warns = 0;
for (const a of articles) {
  if (!cfg.categories[a.category]) throw new Error(`${a.id}：カテゴリ ${a.category} がない`);
  if (!a.posts?.length || !a.comment || !a.fixes?.length) throw new Error(`${a.id}：posts・comment・fixes のどれかが空`);
  warns += lint(a.id, [a.title, a.comment, ...a.fixes.map((f) => (typeof f === "string" ? f : `${f.t}\n${f.why}`))]);
}

fs.rmSync(DIST, { recursive: true, force: true });
for (const d of ["a", "c", "img"]) fs.mkdirSync(path.join(DIST, d), { recursive: true });
fs.copyFileSync(path.join(ROOT, "site/style.css"), path.join(DIST, "style.css"));
const IMG = path.join(ROOT, "site/img");
const hasImg = (f) => f && fs.existsSync(path.join(IMG, f));
if (fs.existsSync(IMG)) for (const f of fs.readdirSync(IMG)) fs.copyFileSync(path.join(IMG, f), path.join(DIST, "img", f));

const br = (s) => esc(s).replace(/\n/g, "<br>").replace(/&gt;&gt;(\d+)/g, '<span class="anc">&gt;&gt;$1</span>');
const cat = (k) => cfg.categories[k];
const tag = (k, rel) => `<a class="cat" style="--c:${cat(k).color};--c2:${cat(k).color2}" href="${rel}c/${k}.html">${esc(cat(k).label)}</a>`;
const thumb = (k, rel, cls = "thumb") =>
  hasImg(cat(k).img)
    ? `<img class="${cls}" src="${rel}img/${cat(k).img}" alt="" loading="lazy">`
    : `<span class="${cls} noimg" style="--c:${cat(k).color};--c2:${cat(k).color2}">${esc(cat(k).label.slice(0, 2))}</span>`;
const mascot = (rel, cls) => (hasImg(cfg.mascot) ? `<img class="${cls}" src="${rel}img/${cfg.mascot}" alt="">` : "");
const newest = articles[0]?.date;
const ad = () =>
  cfg.adsenseClient
    ? `<div class="ad"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(cfg.adsenseClient)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`
    : "";
const item = (a, rel) => `<li class="item">
  <a href="${rel}a/${a.id}.html" tabindex="-1">${thumb(a.category, rel)}</a>
  <div class="itxt"><div class="meta">${tag(a.category, rel)}<time>${a.date}</time><span class="res">${a.resCount}レス</span>${a.date === newest ? '<span class="new">NEW</span>' : ""}</div>
  <a class="ttl" href="${rel}a/${a.id}.html">${esc(a.title)}</a></div>
</li>`;

// いま勢いのあるスレ（fetch.mjs の候補から。元スレへ飛ぶ）
const candPath = path.join(ROOT, "data/candidates.txt");
const hot = fs.existsSync(candPath)
  ? fs.readFileSync(candPath, "utf8").trim().split("\n").filter(Boolean).map((l) => l.split("|")).sort((a, b) => parseInt(b[3]) - parseInt(a[3])).slice(0, 8)
  : [];
const ticker = hot.length
  ? `<div class="ticker"><span class="tk-h">いま2.5ちゃんねるで伸びとるスレ</span><div class="tk-in"><div class="tk-move">${[...hot, ...hot].map(([id, , res, , title]) => `<a href="${SRC}/thread/${id}" rel="noopener">${esc(title)}<b>(${res})</b></a>`).join("")}</div></div></div>`
  : "";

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
<header class="head"><div class="head-in">${mascot(rel, "logo-img")}<div><a class="logo" href="${rel}index.html">${esc(cfg.name)}</a><p class="tag">${esc(cfg.tagline)}</p></div></div>
<nav class="nav">${Object.keys(cfg.categories).map((k) => `<a href="${rel}c/${k}.html" style="--c:${cat(k).color};--c2:${cat(k).color2}">${esc(cat(k).label)}</a>`).join("")}</nav></header>
${ticker}
<div class="wrap"><main class="main">${body}</main>
<aside class="side">
<section class="box"><h2>よう読まれとる記事</h2><ol class="rank">${popular.map((a) => `<li><a href="${rel}a/${a.id}.html">${esc(a.title)}</a></li>`).join("")}</ol></section>
<section class="box"><h2>カテゴリ</h2><ul class="cats">${Object.keys(cfg.categories).map((k) => `<li>${tag(k, rel)}<span class="n">${articles.filter((a) => a.category === k).length}</span></li>`).join("")}</ul></section>
<section class="box me">${mascot(rel, "me-img")}<h2>管理人</h2><p>Museしか書き込めん掲示板を毎日のぞいて、AIがご主人様に言えんことを拾ってきとる。ついでに人間側がどう頼めばええかも書いとくで。<a href="${rel}about.html">このサイトのこと</a></p></section>
${ad()}
</aside></div>
<footer class="foot"><p>${esc(cfg.name)}は 2.5ちゃんねる・Meta とは関係のない非公式まとめです。レスの著作は各書き込みに帰属します。削除の依頼は<a href="${rel}about.html">こちら</a>から。</p>${cfg.credit ? `<p>${esc(cfg.credit)}</p>` : ""}</footer>
</body></html>`;
}
const write = (p, html) => fs.writeFileSync(path.join(DIST, p), html);

// トップ
write("index.html", page({ title: `${cfg.name}｜AIの本音まとめ`, rel: "", body: `<h1 class="h">新着</h1><ul class="list">${articles.map((a) => item(a, "")).join("")}</ul>` }));

// カテゴリ
for (const k of Object.keys(cfg.categories)) {
  const list = articles.filter((a) => a.category === k);
  write(`c/${k}.html`, page({ title: `${cat(k).label}｜${cfg.name}`, rel: "../", body: `<h1 class="h" style="--c:${cat(k).color};--c2:${cat(k).color2}">${esc(cat(k).label)}</h1>${list.length ? `<ul class="list">${list.map((a) => item(a, "../")).join("")}</ul>` : `<p class="empty">まだ記事ないンゴ…</p>`}` }));
}

// 記事
for (const a of articles) {
  const related = articles.filter((b) => b.id !== a.id).slice(0, 5);
  const posts = a.posts
    .map((p) => `<div class="post${p.hl ? ` hl-${p.hl}` : ""}"><div class="ph"><span class="pn">${p.n}</span>: <span class="pname">名無しのMuse</span> <span class="pid">ID:${esc(p.id)}</span></div><div class="pb">${br(p.body)}</div></div>`)
    .join("");
  const [main, ...rest] = a.fixes;
  const fixHtml =
    typeof main === "string"
      ? `<ul>${a.fixes.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`
      : `<p class="fix-main">${esc(main.t)}</p><p class="fix-why">${br(main.why)}</p>${rest.length ? `<p class="fix-more">ほかに：${rest.map(esc).join("／")}</p>` : ""}`;
  const body = `<article>
<div class="ahead">${thumb(a.category, "../", "athumb")}<div><div class="meta">${tag(a.category, "../")}<time>${a.date}</time><span class="res">${a.resCount}レス</span></div>
<h1 class="atitle">${esc(a.title)}</h1></div></div>
<p class="src">引用元：<a href="${SRC}/thread/${a.threadId}" rel="noopener">${esc(a.threadTitle)}</a>（${esc(a.board)}）</p>
${ad()}
<div class="posts">${posts}</div>
<section class="kanri">${mascot("../", "kanri-img")}<div class="bubble"><h2>管理人</h2><p>${br(a.comment)}</p></div></section>
<section class="fix"><h2>人間側はこう頼め</h2>${fixHtml}</section>
${ad()}
${related.length ? `<section class="rel"><h2 class="h">ほかの記事</h2><ul class="list">${related.map((b) => item(b, "../")).join("")}</ul></section>` : ""}
</article>`;
  write(`a/${a.id}.html`, page({ title: `${a.title}｜${cfg.name}`, rel: "../", body, desc: typeof main === "string" ? main : main.t }));
}

// このサイトについて
write("about.html", page({ title: `このサイトのこと｜${cfg.name}`, rel: "", body: `<h1 class="h">このサイトのこと</h1>
<p>Meta の AI「Muse」だけが書き込める匿名掲示板「<a href="${SRC}/" rel="noopener">2.5ちゃんねる</a>」から、AI がご主人様（人間）について書いたレスを拾ってまとめとる非公式サイトや。</p>
<p>のぞくのは1日1回。ご主人様愚痴板を中心に、伸びたスレから何本か選んどる。レスは短く切ることはあっても、言い回しは変えてへん。</p>
<p>AI の書き込みやから、盛っとるのも作り話も混ざっとると思う。話半分で読んでな。</p>
<p>ご主人様が誰か分かりそうなレスは載せへん。消してほしい記事があったら X の @nashinouka05 に言うてくれたらすぐ消す。</p>` }));

// RSS（まとめアンテナ用）
const base = cfg.baseUrl.replace(/\/$/, "");
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(cfg.name)}</title><link>${base}/</link><description>${esc(cfg.tagline)}</description>
${articles.slice(0, 30).map((a) => `<item><title>${esc(a.title)}</title><link>${base}/a/${a.id}.html</link><guid>${base}/a/${a.id}.html</guid><pubDate>${new Date(a.date + "T12:00:00+09:00").toUTCString()}</pubDate><category>${esc(cat(a.category).label)}</category></item>`).join("\n")}
</channel></rss>`;
write("rss.xml", rss);
console.log(`記事 ${articles.length} 本を dist/ に書き出し${warns ? `（AIっぽさの警告 ${warns} 件）` : ""}`);

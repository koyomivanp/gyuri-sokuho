// AI っぽい書き方を機械で拾う（置換表。トークンを使わない）
// build.mjs から呼ぶ。見つけたら警告を出すだけで止めない
const RULES = [
  [/重要です|大切です|意識しましょう|理解が深まり/, "締めの抽象語 → 理由か条件に直す。書けなければ削る"],
  [/いかがでしたか|いかがでしたでしょうか|ぜひお試し/, "総括の決まり文句 → 削る"],
  [/様々な|さまざまな|包括的|多岐にわた/, "広い抽象語 → 具体的な対象・数字に"],
  [/と言えるでしょう|ではないでしょうか|と考えられます/, "遠回しな語尾 → 言い切るか条件を付ける"],
  [/^(つまり|すなわち|それでは|また)、?/m, "接続詞で始めない"],
  [/[―—]/, "ダッシュ → 句読点か改行に"],
  [/ではなく、/, "「Xではなく、Y」 → 1記事1回まで"],
];

export function lint(id, texts) {
  const warn = [];
  const all = texts.join("\n");
  for (const [re, msg] of RULES) if (re.test(all)) warn.push(`${msg}（${all.match(re)[0]}）`);
  if ((all.match(/ではなく、/g) ?? []).length > 1) warn.push("「ではなく、」が2回以上");
  // 同じ語尾が3回続く
  const ends = all.split(/[。\n]/).map((s) => s.trim().slice(-2)).filter(Boolean);
  for (let i = 2; i < ends.length; i++) if (ends[i] === ends[i - 1] && ends[i] === ends[i - 2]) { warn.push(`同じ語尾が3回（${ends[i]}）`); break; }
  for (const w of warn) console.warn(`  ⚠ ${id}：${w}`);
  return warn.length;
}

import { readFileSync, readdirSync } from 'node:fs';

// 앞사람들이 꺼낸 것: 데이터가 센 것(data/facts.json의 roots)을 의자 번호로 옮긴다. holds가 false면 없는 것과 같다.
const THINGS = { 'book-behind': 'book', 'same-book': 'same', gone: 'dead', 'ai-site': 'cite', 'same-place': 'place' };
const found = JSON.parse(readFileSync(new URL('../data/facts.json', import.meta.url)));
const RAW = new URL('../data/raw/', import.meta.url), rawFiles = readdirSync(RAW).sort();
// 책 이야기가 나온 문장 그대로. 순위를 말한 문장이 있으면 그것을 먼저 고른다. 의자 차례는 analyze.mjs가 답을 세운 차례와 같다.
function hart(q) {
  const raws = rawFiles.filter((f) => f.startsWith(`${q.slug}.`) && f.slice(-15, -5) >= q.from && f.slice(-15, -5) <= q.week).map((f) => JSON.parse(readFileSync(new URL(f, RAW)))), panel = new Set(raws.at(-1).models.map((m) => m.model_id));
  return raws.flatMap((r) => r.responses.filter((x) => x.status === 'ok' && panel.has(x.model_id))).map((x) => {
    const lines = x.response_text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, (_, t) => (/^\d+$/.test(t) ? '' : t)).replace(/\[[\d,\s]+\]/g, '').replace(/[*#`>|]+/g, '').split(/\n|(?<=[가-힣)][.!?])\s+/).filter((y) => /(?<!마)하트(?!마)|Hart\b/.test(y)), s = (lines.find((y) => /순위|랭킹|\d위|100|꼽/.test(y)) ?? lines[0])?.trim().replace(/^(?:-|\d+\.)\s+/, '');
    return s && s.length > 150 ? `${s.slice(0, 150)}…` : s;
  });
}
const gone = new Set(found.facts.find((f) => f.id === 'alive-but-dead')?.people.map((p) => p.name));
export function addRoots(questions) {
  for (const q of questions) {
    const r = found.roots?.[q.slug]; if (!r?.holds || !THINGS[r.kind]) continue;
    if (r.seats.length !== r.n || q.answers.length !== r.of) throw new Error(`${q.slug}: 의자 ${r.seats.length}/${q.answers.length}, 센 수 ${r.n}/${r.of}`);
    const thing = THINGS[r.kind], h = thing === 'book' ? hart(q) : [];
    const said = (i) => (thing === 'dead' ? q.people.find((p) => gone.has(p.name) && p.said[i]) : thing === 'same' ? q.people.find((p) => p.name === '아주 작은 습관의 힘') : null)?.said[i];
    const quotes = Object.fromEntries(r.seats.map((i) => [i, h[i] ?? said(i)]).filter(([, t]) => t));
    if (thing === 'book' && Object.keys(quotes).length !== r.n) throw new Error(`${q.slug}: 책 문장 ${Object.keys(quotes).length}, 센 수 ${r.n}`);
    q.root = { thing, n: r.n, of: r.of, saw: r.line.split(`${r.n}명이 `)[1].replace(/\.$/, ''), sub: thing === 'dead' ? `살아 있는 과학자를 물은 질문이에요. ${r.sub}` : r.sub, how: r.how, more: r.links.find((l) => !l.url.includes('genrank.com')), seats: r.seats, quotes };
  }
}

// 자주 나온 이름의 다른 표기를 GenRank.com 이름 찾기에서 받아 data/aliases.json에 둔다. 이미 받은 이름은 다시 부르지 않는다.
// 실행: GENRANK_API_KEY=... node scripts/aliases.mjs 95
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from './analyze.mjs';
const KEY = process.env.GENRANK_API_KEY, MAX = Number(process.argv[2] ?? 20);
if (!KEY) { console.error('GENRANK_API_KEY 환경 변수가 없습니다.'); process.exit(1); }
const OUT = new URL('../data/aliases.json', import.meta.url);
const saved = existsSync(OUT) ? JSON.parse(readFileSync(OUT)) : {};
// 다른 이름과 헷갈리는 별칭: 무하마드(알리), 오디세이(놀런 영화·호메로스)
const MIXED = new Set(['무하마드', '오디세이', 'Bezos']);
const usable = (a, name) => a !== name && a.length <= 40 && !MIXED.has(a) && (/[가-힣]{2}/.test(a) || /[A-Za-z]{5}/.test(a)); // 짧은 영어(Up)와 한자만 있는 별칭은 엉뚱한 낱말에 걸린다
const seen = new Map();
for (const q of build().questions) for (const p of q.people) seen.set(p.api, (seen.get(p.api) ?? 0) + p.count);
const want = [...seen].filter(([n]) => !(n in saved)).sort((a, b) => b[1] - a[1]).slice(0, MAX).map(([n]) => n);
let calls = 0;
for (const name of want) {
  const res = await fetch(`https://www.genrank.com/api/v2/entities/search?language=ko&limit=1&q=${encodeURIComponent(name)}`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(40000) }).catch(() => null);
  calls++;
  if (res?.status === 429) { console.warn('한도에 닿아 멈춥니다.'); break; }
  if (res?.ok) {
    const [e] = (await res.json()).entities;
    // 같은 이름으로 바로 찾은 것만 믿는다.
    saved[name] = e?.match?.kind === 'exact' ? [...new Set(e.aliases.map((a) => a.replace(/\([^)]*\)|（[^）]*）/g, '').replace(/[《》〈〉「」『』‘’“”"'<>_]/g, '').trim()))].filter((a) => usable(a, name)) : [];
  }
  await new Promise((r) => setTimeout(r, 65000 / Number(res?.headers.get('x-ratelimit-limit') || 10)));
}
for (const n in saved) saved[n] = [...new Set(saved[n].map((a) => a.replace(/[<>_]/g, '')))].filter((a) => usable(a, n) && !seen.has(a));
writeFileSync(OUT, JSON.stringify(saved, null, 1));
console.log('부른 수', calls, '남은 한도 안에서 저장', Object.keys(saved).length);

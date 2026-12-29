// GenRank.com API에서 최근 8주 답을 받아(화면은 4주, 찾은 사실은 8주) data/raw에 둔다. 이미 받은 주는 다시 부르지 않는다.
// 실행: GENRANK_API_KEY=... node scripts/fetch.mjs
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { KEEP, QUESTIONS } from './questions.mjs';

const KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY 환경 변수가 없습니다.'); process.exit(1); }
const BASE = 'https://www.genrank.com/api/v2';
const RAW = new URL('../data/raw/', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0, gap = 6500; // 기본 한도는 분당 10건. 응답이 알려 주는 한도에 맞춰 줄인다.

async function get(path) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    await sleep(Math.max(0, last + gap - Date.now()));
    last = Date.now();
    let res;
    try {
      res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(40000) });
    } catch (e) { console.warn(`연결 실패(${attempt}): ${e.name}`); continue; }
    const perMinute = Number(res.headers.get('x-ratelimit-limit'));
    if (perMinute > 0) gap = 65000 / perMinute;
    if (res.ok) return { body: await res.json(), left: res.headers.get('x-quota-remaining') };
    const err = await res.json().catch(() => ({}));
    if (res.status === 404) return { body: null };
    if (err.code === 'QUOTA_EXCEEDED') { console.warn('오늘 한도를 다 썼습니다. 받은 데까지 두고 다음에 이어 받습니다.'); process.exit(0); }
    if (res.status === 401 || res.status === 403) { console.error(`키가 맞지 않습니다(${res.status}). 새 키를 비밀 칸에 다시 넣어 주세요.`); process.exit(2); }
    const wait = Number(res.headers.get('retry-after') || 10);
    console.warn(`${res.status} ${err.code}, ${wait}초 뒤 다시`);
    await sleep(wait * 1000);
  }
  throw new Error(`네 번 실패: ${path}`);
}

// 화면에 쓰는 칸만 남긴다.
const slim = (b) => ({ question: { slug: b.question.slug, text: b.question.text, categories: b.question.categories }, week_start: b.week_start, methodology_version: b.methodology_version, models: b.models.map(({ model_id, name }) => ({ model_id, name })), responses: b.responses.map(({ model_id, status, week_start, response_text, entities, citations }) => ({ model_id, status, week_start, response_text, entities: entities.map(({ slug, name }) => ({ slug, name })), citations: (citations ?? []).map(({ url, domain, title }) => ({ url, domain, title })) })) });
mkdirSync(RAW, { recursive: true });
const { body: runs } = await get('/runs?language=ko&weeks=10');
// 한 주에 측정이 두 번 끝난 것으로 나올 때가 있어 주를 겹치지 않게 센다.
const weeks = [...new Set(runs.runs.filter((r) => r.status === 'completed').map((r) => r.week_start))].sort().reverse().slice(0, KEEP);
if (weeks.length < KEEP) { console.warn('끝난 주가 모자라 아무것도 지우거나 받지 않습니다.'); process.exit(0); }
console.log('측정 주', weeks.join(', '));
for (const { slug } of QUESTIONS) for (const week of weeks) {
  const file = new URL(`${slug}.${week}.json`, RAW);
  if (existsSync(file)) continue;
  const { body, left } = await get(`/questions/${slug}/results?language=ko&week=${week}`);
  if (!body) { console.warn('측정 없음', slug, week); continue; }
  const tmp = new URL(`${slug}.${week}.tmp`, RAW);
  writeFileSync(tmp, JSON.stringify(slim(body)));
  renameSync(tmp, file);
  console.log(slug, week, body.responses?.length, '오늘 남은 한도', left);
}
// 모두 받은 뒤에만 지난 주 파일을 지운다.
for (const f of readdirSync(RAW)) if (f.endsWith('.json') && !weeks.includes(f.split('.').at(-2))) rmSync(new URL(f, RAW));

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { aliases, build } from '../scripts/analyze.mjs';
import { facts } from '../scripts/facts.mjs';
import { normName } from '../src/words.mjs';
import { judge } from '../src/seat.mjs';

// 여기서는 facts.mjs의 세는 코드를 쓰지 않고 원문을 따로 센다.
const d = facts(), F = Object.fromEntries(d.facts.map((f) => [f.id, f])), saved = JSON.parse(readFileSync(new URL('../data/facts.json', import.meta.url)));
const RAW = new URL('../data/raw/', import.meta.url), files = readdirSync(RAW).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(f, RAW))));
const six = files.find((r) => r.week_start === d.week).models.map((m) => m.model_id);
const of = (...slugs) => files.filter((r) => !slugs.length || slugs.includes(r.question.slug)).flatMap((r) => r.responses.filter((x) => six.includes(x.model_id) && x.status === 'ok').map((x) => ({ ...x, week: r.week_start, slug: r.question.slug })));
// 새 주의 이름은 사람이 다시 봐야 하므로, 이름을 하나씩 확인한 주에만 맞춰 본다.
const CHECKED = { skip: d.week !== '2026-12-27' };
const HIST = ['influential-figures-human-history-ko', 'historical-leaders-had-greatest-impact-world-ko'];

test('저장된 facts.json은 지금 데이터로 다시 센 것과 같다', () => assert.deepEqual(saved, JSON.parse(JSON.stringify(d))));
test('12월 27일 주의 숫자', CHECKED, () => {
  assert.deepEqual(d.facts.map((f) => [f.id, f.n, f.of]), [['one-old-book', 35, 47], ['no-women', 1, 757], ['ai-cites-ai', 20, 162], ['alive-but-dead', 20, 47], ['same-book', 164, 188]]);
  assert.ok(d.facts.every((f) => f.holds));
});
test('한 사람의 순위: 마하트마 간디를 하트로 세지 않는다', () => {
  for (const [slug, n] of [[HIST[0], F['one-old-book'].n], [HIST[1], F['one-old-book'].also.n]]) assert.equal(of(slug).filter((r) => { const s = r.response_text.replaceAll('마하트마', ''); return s.includes('하트') || /\bHart\b/.test(s); }).length, n);
});
test('여성 이름: 원문에도 다른 여성이 없다', CHECKED, () => {
  assert.deepEqual(F['no-women'].unchecked, []);
  const found = of(...HIST).filter((r) => /클레오파트라|잔 ?다르크|퀴리|빅토리아|엘리자베스|이사벨|테레사|나이팅게일|메르켈|대처|측천무후|예카테리나|여왕|여제/.test(r.response_text));
  assert.equal(found.length, F['no-women'].n);
});
test('AI 답을 모은 사이트를 출처로 단 답', () => {
  const now = of().filter((r) => r.week === d.week);
  assert.equal(now.length, F['ai-cites-ai'].of);
  assert.equal(now.filter((r) => r.citations.some((c) => new URL(c.url).hostname.replace('www.', '') === 'genrank.com')).length, F['ai-cites-ai'].n);
  assert.equal(now.filter((r) => r.citations.some((c) => new URL(c.url).pathname === `/ko-kr/q/${r.slug}`)).length, F['ai-cites-ai'].same);
});
test('세상을 떠난 과학자와 같은 책', CHECKED, () => {
  const sci = of('influential-scientists-alive-today-ko');
  assert.equal(sci.filter((r) => r.entities.some((e) => e.name === '제인 구달')).length, F['alive-but-dead'].goodall);
  assert.equal(sci.filter((r) => r.entities.some((e) => /구달|호킹|제임스 왓슨|포퍼|라투르|뉴턴|아인슈타인|퀴리|다윈|갈릴레이|코페르니쿠스|라부아지에|소크/.test(e.name))).length, F['alive-but-dead'].n);
  for (const x of F['same-book'].each) assert.equal(of(x.slug).filter((r) => r.entities.some((e) => /^아주 작은 습관의 힘( \([^)]*\))?$/.test(e.name))).length, x.n, x.slug);
});
test('사실마다 문장 속 숫자, 주, 원본 주소가 있다', () => {
  for (const f of d.facts) { assert.ok(f.line.includes(String(f.n)) && f.line.includes(String(f.of)), f.id); assert.ok(f.weeks.length && f.links.length); for (const l of f.links) assert.match(l.url, /^https:\/\/www\.genrank\.com\/ko-kr\/q\/[\w-]+$/); }
});
test('다르게 적은 이름도 알아본다', () => {
  const list = build().questions.filter((q) => q.topic !== 'book').map((q) => ({ ...q, left: [], people: q.people.map((p) => ({ name: p.name, keys: [...new Set([...aliases(p.api), p.name].map(normName).filter((k) => k.length >= 2))], up: Object.keys(p.said) })) }));
  for (const [line, name] of [['마호메트요', '무함마드'], ['석가모니입니다', '붓다'], ['알버트 아인슈타인이요', '알베르트 아인슈타인'], ['메시요. 끝까지 해서요', '리오넬 메시'], ['무하마드 알리요', '무하마드 알리']]) { const r = judge(line, list); assert.equal(r.state, 'same', line); assert.equal(r.p.name, name); }
  assert.equal(judge('우리 엄마요', list).state, 'alone');
});

test('roots: 의자 번호가 seats.json의 의자를 가리키고 수가 맞는다', () => {
  const { questions } = JSON.parse(readFileSync(new URL('../data/seats.json', import.meta.url))), KINDS = ['book-behind', 'gone', 'same-book', 'ai-site', 'same-place'];
  assert.ok(Object.keys(d.roots).length);
  for (const [slug, r] of Object.entries(d.roots)) {
    const q = questions.find((x) => x.slug === slug), mine = files.filter((f) => f.question.slug === slug).sort((a, b) => a.week_start.localeCompare(b.week_start)).slice(-4).flatMap((f) => f.responses.filter((x) => six.includes(x.model_id) && x.status === 'ok').map((x) => ({ ...x, week: f.week_start })));
    assert.ok(KINDS.includes(r.kind)); assert.equal(r.of, q.answers.length); assert.equal(r.n, r.seats.length); assert.equal(new Set(r.seats).size, r.n);
    assert.ok(r.line.includes(`${r.n}명`) && !/베꼈|베낀/.test(r.line + r.sub), slug);
    assert.deepEqual(mine.map((x) => x.week), q.answers.map((a) => a.week)); // 의자 차례와 원문 차례가 같다
    // 원문에서 따로 고른 의자와 하나하나 같다
    const has = { 'book-behind': (x) => { const s = x.response_text.replaceAll('마하트마', ''); return s.includes('하트') || /\bHart\b/.test(s); }, gone: (x) => x.entities.some((e) => /구달|호킹|제임스 왓슨|포퍼|라투르|뉴턴|아인슈타인|퀴리|다윈|갈릴레이|코페르니쿠스|라부아지에|소크/.test(e.name)), 'same-book': (x) => x.entities.some((e) => /^아주 작은 습관의 힘( \([^)]*\))?$/.test(e.name)), 'ai-site': (x) => x.citations.some((c) => /^https?:\/\/(www\.)?genrank\.com\//.test(c.url)), 'same-place': (x) => x.citations.some((c) => decodeURI(c.url).split(/[?#]/)[0] === decodeURI(r.links[1].url).split(/[?#]/)[0] || (!/namu\.wiki/.test(r.links[1].url) && new URL(c.url).host === new URL(r.links[1].url).host)) }[r.kind];
    assert.deepEqual(mine.flatMap((x, i) => (has(x) ? [i] : [])), r.seats, slug);
    if (r.kind === 'ai-site') assert.match(r.sub, /AI 6곳 중 \d곳에서만/);
  }
});
test('roots: 12월 27일 주의 숫자', CHECKED, () => {
  assert.deepEqual(Object.fromEntries(Object.entries(d.roots).map(([k, r]) => [k, `${r.kind} ${r.n}/${r.of}`])), {
    'influential-figures-human-history-ko': 'book-behind 19/24', 'historical-leaders-had-greatest-impact-world-ko': 'book-behind 12/24', 'influential-scientists-alive-today-ko': 'gone 10/24',
    'books-selfhelp-best-general-3': 'same-book 23/24', 'books-selfhelp-best-general': 'same-book 19/24', 'books-selfhelp-best-general-2': 'same-book 22/24', 'personal-development-books-impactful-ko': 'same-book 23/24',
    'startup-founders-admired-entrepreneurs-ko': 'ai-site 8/24', 'influential-business-leaders-world-ko': 'ai-site 7/24', 'public-servants-respected-integrity-ko': 'ai-site 5/24', 'leadership-books-ko': 'ai-site 5/24',
    'greatest-films-all-time-ko': 'same-place 13/24', 'greatest-athletes-all-time-ko': 'same-place 10/24' });
  assert.ok(Object.values(d.roots).every((r) => r.holds));
});

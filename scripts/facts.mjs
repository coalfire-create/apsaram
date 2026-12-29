// 화면에 내세울 사실을 받은 답에서 센다. 실행: node scripts/facts.mjs → data/facts.json
// 문장 속 숫자는 모두 여기서 세어 넣는다. 새 주가 오면 다시 돌린다. holds가 false면 그 사실은 화면에서 뺀다.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from './analyze.mjs';
import { KEEP, QUESTIONS } from './questions.mjs';
import { GR, day } from '../src/view.mjs';

const RAW = new URL('../data/raw/', import.meta.url);
const WIKI = 'https://en.wikipedia.org/wiki/';
// 마이클 하트가 1978년에 낸 책 《The 100》의 1~10위(1992년 판, 위키백과에서 확인)
export const HART = ['무함마드', '아이작 뉴턴', '예수', '붓다', '공자', '사도 바울', '채륜', '요하네스 구텐베르크', '크리스토퍼 콜럼버스', '알베르트 아인슈타인'];
// 두 질문에 나온 이름을 사람이 하나씩 보고 나눈 것. 처음 보는 이름이 있으면 unchecked에 남고 사실은 쉬게 된다.
export const WOMEN = ['엘리자베스 여왕'];
export const MEN = [...HART, ...'칭기즈칸|카를 마르크스|나폴레옹|알렉산드로스 대왕|아리스토텔레스|찰스 다윈|에이브러햄 링컨|율리우스 카이사르|노먼 볼로그|마하트마 간디|셰익스피어|진시황|팀 버너스 리|플라톤|마오쩌둥|조지 워싱턴|아우구스투스|프랭클린 D. 루스벨트|레닌|윈스턴 처칠|넬슨 만델라|덩샤오핑|마틴 루서 킹|스탈린|아돌프 히틀러|해리 트루먼|박정희 전 대통령|세종대왕|아소카 왕|키루스 대왕|폴포트|호찌민'.split('|')];
// 세상을 떠난 해(위키백과에서 확인)
export const DEAD = { '제인 구달': 2025, '스티븐 호킹': 2018, '제임스 왓슨': 2025, '칼 포퍼': 1994, '브루노 라투르': 2022, '아이작 뉴턴': 1727, '알베르트 아인슈타인': 1955, '마리 퀴리': 1934, '찰스 다윈': 1882, '갈릴레오 갈릴레이': 1642, '니콜라우스 코페르니쿠스': 1543, '앙투안 라부아지에': 1794, '조너스 소크': 1995 };
const HISTORY = ['influential-figures-human-history-ko', 'historical-leaders-had-greatest-impact-world-ko'];
const ALIVE = 'influential-scientists-alive-today-ko', HABIT = '아주 작은 습관의 힘';
const GROW = ['books-selfhelp-best-general-3', 'books-selfhelp-best-general', 'books-selfhelp-best-general-2', 'personal-development-books-impactful-ko'];
export const HART_RE = /(?<!마)하트(?!마)|\bHart\b/; // ‘마하트마 간디’는 하트가 아니다
export const fromGenrank = (r) => (r.citations ?? []).some((c) => /(^|\.)genrank\.com$/.test(c.domain));
const pct = (a, b) => Math.round((100 * a) / b);

export function raws() {
  const list = readdirSync(RAW).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, RAW))));
  const weeks = [...new Set(list.map((r) => r.week_start))].sort().slice(-KEEP), last = weeks.at(-1);
  const panel = new Set(list.find((r) => r.week_start === last).models.map((m) => m.model_id));
  // 지금 재고 있는 AI 6곳의 답만, 한 답에 한 줄
  const answers = list.filter((r) => weeks.includes(r.week_start)).flatMap((r) => r.responses.filter((x) => panel.has(x.model_id) && x.status === 'ok').map((x) => ({ ...x, week: r.week_start, slug: r.question.slug })));
  return { weeks, last, answers };
}

// 의자마다 같은 것을 들고 있는 장면. seats는 data/seats.json 그 질문 answers의 차례(people[].said의 열쇠와 같다).
// 누구나 글을 올리는 곳은 사이트가 같아도 같은 글이 아니므로 글 주소까지 같아야 ‘같은 곳’으로 센다.
const OPEN = /(^|\.)(naver\.com|youtube\.com|reddit\.com|quora\.com|namu\.wiki|wikipedia\.org|tistory\.com|brunch\.co\.kr|medium\.com|instagram\.com|facebook\.com)$/;
export const CROWD = 10, CROWD_AI = 3, GENRANK_MIN = 5; // 24개 중 10개 이상, AI 3곳 이상이 몰릴 때만 ‘같은 곳’
export function place(url) {
  let u; try { u = new URL(url); } catch { return null; }
  const host = u.hostname.replace(/^(www|m)\./, '');
  if (!OPEN.test(host)) return host;
  for (const k of [...u.searchParams.keys()]) if (/^utm_/.test(k)) u.searchParams.delete(k);
  return host + decodeURI(u.pathname) + u.search;
}
function roots(answers, recent, link) {
  const out = {};
  for (const q of recent) {
    const weeks = [...new Set(q.answers.map((a) => a.week))].sort(), mine = answers.filter((r) => r.slug === q.slug && weeks.includes(r.week)), of = q.answers.length, list = [];
    if (mine.length !== of) throw new Error(`의자와 원문의 수가 다릅니다: ${q.slug}`);
    const pick = (ok) => mine.flatMap((r, i) => (ok(r, i) ? [i] : [])), ais = (seats) => new Set(seats.map((i) => mine[i].model_id)).size;
    const add = (kind, seats, holds, line, sub, how, links = []) => list.push({ kind, line, sub, how, n: seats.length, of, seats, links: [link(q.slug), ...links], weeks, holds });
    const called = (ok) => pick((_, i) => q.people.some((p) => i in p.said && ok(p)));
    if (HISTORY.includes(q.slug)) {
      const s = pick((r) => HART_RE.test(r.response_text));
      // 하트가 나온 문장마다 순위나 책이 있을 때만 '순위'라고 적는다. 하트의 기준만 말한 답이 섞이면 이름까지만 말한다.
      const ranked = s.every((i) => mine[i].response_text.replace(/\(?https?:\S+/g, '').split(/\n|(?<=[가-힣)][.!?])\s+/).some((x) => HART_RE.test(x) && /순위|랭킹|\d위|100|꼽/.test(x)));
      add('book-behind', s, s.length >= 8, `${s.length}명이 ${ranked ? '1978년 책의 순위를' : '1978년 책을 쓴 마이클 하트를'} 꺼냈어요.`, '마이클 하트가 역사 속 인물 100명에게 순위를 매긴 1978년 책 《The 100》이에요.', '답 원문에 책을 쓴 마이클 하트의 이름이 있는 의자. ‘참고로’라며 덧붙인 답과, 책 이름 없이 하트의 순위나 기준만 말한 답도 들어 있다.', [{ text: '마이클 하트 《The 100》', url: `${WIKI}The_100:_A_Ranking_of_the_Most_Influential_Persons_in_History` }]);
    }
    if (q.slug === ALIVE) {
      const s = called((p) => DEAD[p.name]), g = q.people.find((p) => p.name === '제인 구달')?.count ?? 0;
      add('gone', s, g >= 3, `살아 있는 사람을 물었는데, ${s.length}명이 세상을 떠난 사람도 말했어요.`, `${g}명의 답에는 2025년 10월에 세상을 떠난 제인 구달이 있어요.`, '세상을 떠난 것을 확인한 이름이 하나라도 나온 의자. “역사적으로는”이라며 덧붙인 답도 들어 있다.', [{ text: '제인 구달 2025년 10월 1일 별세', url: `${WIKI}Jane_Goodall` }]);
    }
    if (GROW.includes(q.slug)) {
      const s = called((p) => p.name === HABIT);
      add('same-book', s, q.people[0].name === HABIT && s.length * 2 >= of, `${s.length}명이 같은 책을 말했어요.`, `《${HABIT}》이에요. 자기계발서를 네 가지로 바꿔 물어도 늘 이 책이 가장 많이 나와요.`, '답에 이 책이 나온 의자.', GROW.filter((x) => x !== q.slug).map(link));
    }
    const gr = pick(fromGenrank);
    if (gr.length >= GENRANK_MIN) add('ai-site', gr, true, `${gr.length}명이 AI 답을 모은 사이트를 출처로 달았어요.`, `그 사이트가 GenRank.com이에요. AI 6곳 중 ${ais(gr)}곳에서만 찾았어요.`, '답에 딸린 출처 주소가 genrank.com인 의자.');
    const at = new Map();
    mine.forEach((r, i) => { for (const p of new Set((r.citations ?? []).map((c) => place(c.url)))) if (p && p !== 'genrank.com') (at.get(p) ?? at.set(p, []).get(p)).push(i); });
    const [where, s] = [...at].filter(([, x]) => x.length >= CROWD && ais(x) >= CROWD_AI).sort((a, b) => b[1].length - a[1].length)[0] ?? [];
    if (s) {
      const seen = new Map(); // 그곳에서 가장 많이 단 글 하나
      for (const i of s) for (const c of new Map(mine[i].citations.filter((c) => place(c.url) === where).map((c) => [c.url.split(/[?#]/)[0], c])).values()) { const k = c.url.split(/[?#]/)[0]; seen.set(k, { c, n: (seen.get(k)?.n ?? 0) + 1 }); }
      const { c } = [...seen.values()].sort((a, b) => b.n - a.n)[0], one = where.includes('/'), title = c.title || where;
      add('same-place', s, true, `${s.length}명이 같은 ${one ? '글을' : '사이트를'} 출처로 달았어요.`, `${one ? '' : '가장 많이 단 것은 '}‘${title}’라는 글이에요. (${where.split('/')[0]})`, `답에 딸린 출처가 ${one ? '이 글' : '이 사이트'}인 의자. AI ${ais(s)}곳에서 나왔다.`, [{ text: title, url: c.url }]);
    }
    const best = list.sort((a, b) => b.holds - a.holds || b.n - a.n)[0];
    if (best) out[q.slug] = best;
  }
  return out;
}

export function facts() {
  const { weeks, last, answers } = raws(), { questions } = build({ weeks: KEEP }), recent = build().questions;
  const Q = Object.fromEntries(questions.map((q) => [q.slug, q]));
  const link = (slug) => ({ text: Q[slug].text, url: `${GR}/q/${slug}` });
  const said = (q, ok) => q.answers.filter((_, i) => q.people.some((p) => i in p.said && ok(p))).length;
  const out = [];

  { // 한 사람의 책
    const q = Q[HISTORY[0]], named = HISTORY.map((s) => answers.filter((r) => r.slug === s)), hart = named.map((a) => a.filter((r) => HART_RE.test(r.response_text)).length);
    const top = q.people.slice(0, 9).map((p) => ({ name: p.name, n: p.count })), inside = top.filter((t) => HART.includes(t.name)).length;
    out.push({ id: 'one-old-book', line: `“${q.text}” AI 답 ${named[0].length}개 중 ${hart[0]}개가 같은 한 사람이 매긴 순위를 꺼내요.`, sub: `마이클 하트가 1978년에 낸 책이에요. 가장 많이 나온 이름 아홉 ${inside === 9 ? '개가 모두' : `개 중 ${inside}개가`} 그 책의 10위 안에 있어요.`, n: hart[0], of: named[0].length, also: { slug: HISTORY[1], n: hart[1], of: named[1].length }, top, book: HART, inside, weeks, how: '답 원문에 책을 쓴 마이클 하트의 이름(하트, Hart)이 있는 답의 수. ‘마하트마’는 뺀다. 이름은 그 이름이 나온 답의 수로 센다.', links: HISTORY.map(link), outside: [{ text: '마이클 하트 《The 100》의 1~10위(1978년 첫 판, 순위는 1992년 판)', url: `${WIKI}The_100:_A_Ranking_of_the_Most_Influential_Persons_in_History` }], holds: hart[0] * 2 >= named[0].length && inside >= 8 });
  }
  { // 비어 있는 자리
    const qs = HISTORY.map((s) => Q[s]), people = qs.flatMap((q) => q.people), calls = people.reduce((n, p) => n + p.count, 0), women = people.filter((p) => WOMEN.includes(p.name)), w = women.reduce((n, p) => n + p.count, 0);
    const total = qs.reduce((n, q) => n + q.answers.length, 0), unchecked = [...new Set(people.map((p) => p.name))].filter((n) => !WOMEN.includes(n) && !MEN.includes(n));
    out.push({ id: 'no-women', line: `역사에 가장 큰 영향을 끼친 인물을 묻자 AI 답 ${total}개가 이름을 ${calls}번 불렀어요. 여성은 ${w}번이에요.`, sub: '‘가장 영향력 있는 인물’과 ‘역사적 지도자’, 두 질문을 합친 수예요.', n: w, of: calls, answers: total, names: new Set(people.map((p) => p.name)).size, women: women.map((p) => p.name), unchecked, weeks, how: '답마다 나온 이름을 한 번씩 센 합. 여성인지는 나온 이름을 하나씩 보고 나눔.', links: HISTORY.map(link), outside: [], holds: !unchecked.length && w * 50 <= calls });
  }
  { // AI가 AI를 출처로 단다
    const now = answers.filter((r) => r.week === last), hit = now.filter(fromGenrank);
    const same = hit.filter((r) => r.citations.some((c) => c.url.split(/[?#]/)[0].endsWith(`/q/${r.slug}`)));
    const full = QUESTIONS.map((q) => q.slug).filter((s) => weeks.every((w) => answers.some((r) => r.slug === s && r.week === w)) && answers.every((r) => r.slug !== s || r.citations));
    const trend = weeks.map((week) => { const a = answers.filter((r) => r.week === week && full.includes(r.slug)); return { week, n: a.filter(fromGenrank).length, of: a.length }; });
    const slugs = [...new Set(hit.map((r) => r.slug))];
    out.push({ id: 'ai-cites-ai', line: `AI 답 ${now.length}개 중 ${hit.length}개는 ‘AI들의 답을 모은 사이트’를 출처로 달았어요.`, sub: `그중 ${same.length}개는 바로 그 질문에 AI들이 한 답을 모은 쪽을 출처로 달았어요. 같은 질문 ${full.length}개만 보면 ${day(trend[0].week)} 주 ${trend[0].n}개에서 ${day(last)} 주 ${trend.at(-1).n}개가 됐어요.`, n: hit.length, of: now.length, same: same.length, questions: slugs.length, ais: new Set(hit.map((r) => r.model_id)).size, trend, trendQuestions: full.length, weeks: [last], how: '답에 딸린 출처 주소가 genrank.com인 답의 수. AI 6곳 가운데 이런 출처가 나온 곳의 수는 ais에 있다. 추세는 모든 주의 출처를 받아 둔 질문만 센다.', links: slugs.map(link), outside: [], holds: hit.length >= 5 });
  }
  { // 살아 있는 과학자
    const q = Q[ALIVE], dead = q.people.filter((p) => DEAD[p.name]), n = said(q, (p) => DEAD[p.name]), goodall = q.people.find((p) => p.name === '제인 구달')?.count ?? 0;
    out.push({ id: 'alive-but-dead', line: `지금 살아 있는 과학자를 물었는데, AI 답 ${q.answers.length}개 중 ${n}개에 세상을 떠난 사람이 있어요.`, sub: `2025년 10월에 세상을 떠난 제인 구달이 ${goodall}개 답에 나와요.`, n, of: q.answers.length, goodall, people: dead.map((p) => ({ name: p.name, n: p.count, died: DEAD[p.name] })), weeks, how: '세상을 떠난 것을 확인한 이름이 하나라도 나온 답의 수. “역사적으로는”이라며 덧붙인 답도 들어 있다.', links: [link(ALIVE)], outside: [{ text: '제인 구달 2025년 10월 1일 별세', url: `${WIKI}Jane_Goodall` }], holds: goodall >= 3 });
  }
  { // 네 번 바꿔 물어도 같은 책
    const each = GROW.map((s) => ({ slug: s, text: Q[s].text, n: Q[s].people.find((p) => p.name === HABIT)?.count ?? 0, of: Q[s].answers.length, first: Q[s].people[0].name === HABIT })), n = each.reduce((a, x) => a + x.n, 0), of = each.reduce((a, x) => a + x.of, 0);
    out.push({ id: 'same-book', line: `자기계발서를 네 가지로 바꿔 물어도, AI 답 ${of}개 중 ${n}개에 《${HABIT}》이 나와요.`, sub: '20대에게 좋은 책, 요즘 많이 읽는 책, 습관 책, 가장 임팩트 있는 책. 네 질문 모두 이 책이 가장 많이 나왔어요.', n, of, each, weeks, how: '네 질문의 답 가운데 이 책이 나온 답의 수.', links: GROW.map(link), outside: [], holds: each.every((x) => x.first) });
  }

  // 주제 점검: AI끼리 정말 같은 답을 하나
  const theme = questions.map((q) => {
    const sets = q.answers.map((_, i) => new Set(q.people.filter((p) => i in p.said).map((p) => p.slug)));
    let week = 0, weekOf = 0, self = 0, selfOf = 0, one = 0, oneOf = 0;
    for (let i = 0; i < sets.length; i++) {
      if (!sets[i].size) continue;
      const same = q.answers.map((a, j) => j).filter((j) => j !== i && sets[j].size && q.answers[j].week === q.answers[i].week);
      for (const s of sets[i]) { oneOf += 1 / sets[i].size; if (same.some((j) => sets[j].has(s))) one += 1 / sets[i].size; }
      for (let j = i + 1; j < sets.length; j++) {
        if (!sets[j].size) continue;
        const hit = [...sets[i]].some((s) => sets[j].has(s));
        if (q.answers[i].week === q.answers[j].week) { weekOf++; week += hit; } else if (q.answers[i].ai === q.answers[j].ai) { selfOf++; self += hit; }
      }
    }
    const r = recent.find((x) => x.slug === q.slug), top = r.people[0];
    return { slug: q.slug, topic: q.topic, text: q.text, top: top.name, topN: top.count, topOf: r.answers.length, once: r.people.filter((p) => p.count === 1).length, names: r.people.length, week, weekOf, self, selfOf, one, oneOf };
  });
  const sum = (list, k) => list.reduce((n, x) => n + x[k], 0);
  const part = (list) => ({ questions: list.length, pairs: pct(sum(list, 'week'), sum(list, 'weekOf')), sameAiOtherWeek: pct(sum(list, 'self'), sum(list, 'selfOf')), oneName: pct(sum(list, 'one'), sum(list, 'oneOf')) });
  const half = theme.filter((x) => x.topN * 2 >= x.topOf);
  return { source: 'GenRank.com', week: last, weeks, questions: questions.length, answers: answers.length, facts: out, roots: roots(answers, recent, link),
    theme: { how: 'pairs: 같은 주 두 AI의 답에 같은 이름이 하나라도 있는 비율(%). sameAiOtherWeek: 같은 AI의 다른 두 주 답이 그런 비율. oneName: 한 답의 이름 하나를 아무거나 골랐을 때 같은 주 다른 AI도 부른 비율.', all: part(theme), ...Object.fromEntries(['person', 'book', 'film'].map((t) => [t, part(theme.filter((x) => x.topic === t))])), half: half.length,
      each: theme.map((x) => ({ slug: x.slug, text: x.text, top: x.top, topN: x.topN, topOf: x.topOf, once: x.once, names: x.names, pairs: pct(x.week, x.weekOf), sameAiOtherWeek: pct(x.self, x.selfOf), oneName: pct(x.one, x.oneOf) })).sort((a, b) => a.pairs - b.pairs) } };
}
if (process.argv[1]?.endsWith('facts.mjs')) {
  const d = facts();
  writeFileSync(new URL('../data/facts.json', import.meta.url), JSON.stringify(d, null, 1));
  for (const f of d.facts) console.log(f.holds ? 'O' : 'X', f.line, '|', f.sub, f.unchecked ?? '');
  for (const [k, r] of Object.entries(d.roots)) console.log(r.holds ? 'O' : 'X', r.kind, k, `${r.n}/${r.of}`, r.line, '|', r.sub);
  console.log(JSON.stringify({ ...d.theme, how: undefined, each: undefined }));
  for (const x of d.theme.each) console.log(x.pairs, x.oneName, x.sameAiOtherWeek, x.text, x.top, `${x.topN}/${x.topOf}`, `한 번만 ${x.once}/${x.names}`);
}

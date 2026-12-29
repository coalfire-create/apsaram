import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { QUESTIONS, TOPICS, WEEKS } from './questions.mjs';
import { CREDIT, KO, NOT_PERSON, NOT_PERSON_RE, NOT_WORK } from './names.mjs';
import { tokens, normName } from '../src/words.mjs';

const RAW = new URL('../data/raw/', import.meta.url);
const AI = { 'google-ai-overview': '구글 AI 개요', 'naver-ai-mode': '네이버 AI탭', 'naver-ai-overview': '네이버 AI 브리핑' };
const aiName = (id) => AI[id.split('/')[1]] ?? (id.startsWith('openai/') ? 'ChatGPT' : id.startsWith('anthropic/') ? 'Claude' : id.startsWith('google/') ? 'Gemini' : id);
const TITLE = /\s*(전 대통령|대통령|장군|열사|의사|선생|박사|의장|선대회장|회장|독립운동가)$/;

// GenRank.com 이름 찾기(/entities/search)가 준 다른 이름. scripts/aliases.mjs가 받는다.
const ALIAS = new URL('../data/aliases.json', import.meta.url);
const MORE = existsSync(ALIAS) ? JSON.parse(readFileSync(ALIAS)) : {};
const show = (n) => KO[n]?.show ?? n;
export function aliases(name) {
  const base = name.replace(/\([^)]*\)/g, '').replace(/[《》〈〉「」『』]/g, '').trim();
  return [...new Set([base, base.replace(TITLE, ''), ...(KO[name]?.also ?? []), ...(MORE[name] ?? []), KO[name]?.show].filter((s) => s && s.length >= 2))];
}
const clean = (s) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, (_, t) => (/^\d+$/.test(t) ? '' : t)).replace(/\[[\d,\s]+\]/g, '').replace(/https?:\S+/g, '').replace(/[*#`>]+/g, '').replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').replace(/\s*\|\s*/g, ' · ').replace(/^[\s·]+|[\s·]+$/g, '').replace(/\s+/g, ' ').trim();

const tidyName = (s) => s.replace(/[《》〈〉「」『』]/g, '').trim();
// 괄호 속 설명만 다른 이름(아몬드, 아몬드 (소설))은 가장 자주 나온 표기 하나로 모은다.
function mainNames(raws) {
  const groups = new Map();
  for (const e of raws.flatMap((r) => r.responses.flatMap((x) => x.entities))) {
    const name = KO[tidyName(e.name)]?.same ?? tidyName(e.name), key = normName(name) || name, g = groups.get(key) ?? groups.set(key, new Map()).get(key);
    g.set(name, (g.get(name) ?? 0) + 1);
  }
  return new Map([...groups.values()].flatMap((g) => { const best = [...g].sort((a, b) => !!KO[b[0]] - !!KO[a[0]] || b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))[0][0]; return [...g.keys()].map((n) => [n, best]); }));
}
const outsider = (topic, name) => (topic === 'person' ? NOT_PERSON.has(name) || (name.length > 3 && NOT_PERSON_RE.test(name)) : NOT_WORK.has(name));

const flat = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
// 답 원문을 문장으로 나눠, 이름이 나온 문장과 바로 이어지는 설명을 그 이름의 몫으로 둔다.
export function passages(text, ents) {
  const got = new Map(ents.map((e) => [e.slug, []]));
  let owner = [], carry = 0;
  for (const line of text.split('\n')) {
    if (/^\s*\[\d+\]/.test(line) || /^[\s|:-]*$/.test(line)) continue;
    if (/^\s*#{1,4}\s/.test(line)) { owner = []; }
    for (const s of clean(line).split(/(?<=[가-힣)'"’”][.!?])\s+/)) {
      if (s.length < 2 || /genrank|젠랭크/i.test(s)) continue;
      const here = ents.filter((e) => e.names.some((n) => (n.length > 3 ? flat(s).includes(flat(n)) : s.toLowerCase().includes(n.toLowerCase()))));
      if (here.length) { owner = here; carry = 0; } else if (++carry > 4) owner = [];
      if (s.length > 5) for (const e of owner) got.get(e.slug).push({ s, n: owner.length });
    }
  }
  return got;
}

// weeks: 셀 최근 주의 수, until: 이 주까지만 센다
export function build({ weeks = WEEKS, until = '9999' } = {}) {
  const cache = readdirSync(RAW).filter((f) => f.endsWith('.json')).sort().map((f) => ({ f, raw: JSON.parse(readFileSync(new URL(f, RAW))) }));
  const mains = Object.fromEntries(TOPICS.map((t) => { const raws = cache.filter((c) => QUESTIONS.some((q) => q.topic === t.key && c.f.startsWith(q.slug + '.'))).map((c) => c.raw); return [t.key, { main: mainNames(raws), slugs: new Map(raws.flatMap((r) => r.responses.flatMap((x) => x.entities.map((e) => [tidyName(e.name), e.slug])))) }]; }));
  const out = [], waiting = [];
  for (const { topic, slug } of QUESTIONS) {
    const raws = cache.filter((c) => c.f.startsWith(slug + '.') && c.raw.week_start <= until).map((c) => c.raw).slice(-weeks); // 새 주를 받는 중이어도 최근 4주만 센다
    if (raws.length < weeks) { waiting.push(slug); continue; }
    const latest = raws.at(-1), panel = new Set(latest.models.map((m) => m.model_id));
    const left = new Set(), uses = new Map(), answers = [], people = new Map(), { main, slugs } = mains[topic];
    for (const raw of raws) for (const r of raw.responses) {
      for (const e of r.entities) e.name = tidyName(e.name);
      if (!panel.has(r.model_id) || r.status !== 'ok') continue;
      const company = (e) => outsider(topic, e.name);
      for (const e of r.entities) if (company(e)) left.add(e.name);
      const ents = r.entities.filter((e) => !company(e))
        .map((e) => { const name = main.get(KO[e.name]?.same ?? e.name) ?? e.name; return { ...e, name, slug: slugs.get(name) ?? e.slug, names: [...new Set([...aliases(e.name), ...aliases(name)])] }; });
      const id = answers.length, ps = passages(r.response_text, ents);
      answers.push({ ai: aiName(r.model_id), week: r.week_start, first: ents[0] ? show(ents[0].name) : '' });
      const allNames = new Set(ents.flatMap((e) => e.names.flatMap((n) => tokens(n).map((t) => t.stem))));
      for (const w of new Set([...ps.values()].flat().flatMap((x) => tokens(x.s)).filter((t) => !t.skip && !allNames.has(t.stem)).map((t) => t.stem))) (uses.get(w) ?? uses.set(w, new Set()).get(w)).add(id);
      for (const e of ents) {
        const p = people.get(e.slug) ?? people.set(e.slug, { slug: e.slug, name: KO[e.name]?.show ?? e.name.replace(/\s*\([^)]*\)$/, ''), api: e.name, said: {}, words: {} }).get(e.slug);
        if (p.said[id] !== undefined) continue;
        const mine = ps.get(e.slug);
        const pick = [...mine].sort((a, b) => a.n - b.n || Math.abs(a.s.length - 70) - Math.abs(b.s.length - 70))[0];
        p.said[id] = pick ? pick.s.slice(0, 160) : '';
        const nameStems = new Set(e.names.flatMap((n) => tokens(n).map((t) => t.stem)));
        for (const w of new Set((mine.some((x) => x.n === 1) ? mine.filter((x) => x.n === 1) : mine).flatMap((x) => tokens(x.s)).filter((t) => !t.skip && !nameStems.has(t.stem)).map((t) => t.stem))) p.words[w] = (p.words[w] ?? 0) + 1;
      }
    }
    const others = new Set([...people.values()].flatMap((p) => aliases(p.api).flatMap((n) => tokens(n).map((t) => t.stem))).concat(topic === 'person' ? ['장군', '선생', '의사', '열사', '회장', '대통령', '존경', '위인'] : []));
    const keepWord = (w) => !CREDIT.has(w) && !(topic !== 'book' && others.has(w));
    const list = [...people.values()].map((p) => {
      const count = Object.keys(p.said).length, min = count >= 8 ? 3 : 2;
      return { ...p, count, words: Object.fromEntries(Object.entries(p.words).filter(([w, c]) => c >= min && keepWord(w)).sort((a, b) => b[1] - a[1]).slice(0, 40)) };
    }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko'));
    // 누구 이야기였든 그 말을 쓴 답의 수. AI가 안 부른 이름(엄마)의 이유를 셀 때 쓴다.
    const words = Object.fromEntries([...uses].map(([w, ids]) => [w, ids.size]).filter(([w, c]) => c >= 2 && keepWord(w)).sort((a, b) => b[1] - a[1]).slice(0, 150));
    out.push({ topic, slug, text: latest.question.text, category: latest.question.categories[0], week: latest.week_start, from: raws[0].week_start, answers: answers.map(({ ai, week, first }) => ({ ai, week, first })), people: list, words, left: [...left] });
  }
  if (waiting.length) console.warn(`답을 아직 못 받아 뺀 질문 ${waiting.length}개: ${waiting.join(', ')}`);
  return { topics: TOPICS, questions: out, waiting };
}
if (process.argv[1]?.endsWith('analyze.mjs')) {
  const d = build();
  writeFileSync(new URL('../data/seats.json', import.meta.url), JSON.stringify(d));
  for (const q of d.questions) {
    console.log(`\n## ${q.text} [${q.answers.length}답, ${q.people.length}이름, 한 번만 ${q.people.filter((p) => p.count === 1).length}]`);
    console.log(q.people.slice(0, 14).map((p) => `${p.name} ${p.count}`).join(', '));
    const p = q.people[0]; console.log('  말:', Object.entries(p.words).slice(0, 14).map((x) => x.join(' ')).join(', ')); console.log('  예:', Object.values(p.said).slice(-2).join(' / '));
  }
}

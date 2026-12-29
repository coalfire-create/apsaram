import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { build } from '../scripts/analyze.mjs';
const d = build(), RAW = new URL('../data/raw/', import.meta.url);

test('질문마다 의자는 AI 6곳 × 4주를 넘지 않는다', () => {
  assert.ok(d.questions.length >= 10);
  for (const q of d.questions) { assert.ok(q.answers.length <= 24 && q.answers.length >= 18, q.slug); assert.equal(new Set(q.answers.map((a) => a.ai + a.week)).size, q.answers.length); }
});
test('이름을 센 수가 API 응답을 그대로 센 수와 같다', () => {
  const q = d.questions.find((x) => x.slug === 'historical-best-general'), raws = readdirSync(RAW).filter((f) => f.startsWith(q.slug)).sort().slice(-4).map((f) => JSON.parse(readFileSync(new URL(f, RAW))));
  const panel = new Set(raws.sort((a, b) => a.week_start.localeCompare(b.week_start)).at(-1).models.map((m) => m.model_id));
  for (const name of ['이순신', '세종대왕', '안중근']) {
    const raw = raws.flatMap((r) => r.responses).filter((r) => r.status === 'ok' && panel.has(r.model_id) && r.entities.some((e) => e.name === name)).length;
    assert.equal(q.people.find((p) => p.name === name).count, raw, name);
  }
});
test('말풍선 문장은 AI 답 원문에 있는 말이다', () => {
  const flat = (s) => s.replace(/[^가-힣a-zA-Z0-9]/g, '');
  for (const q of d.questions) {
    const text = flat(readdirSync(RAW).filter((f) => f.startsWith(q.slug + '.')).map((f) => JSON.parse(readFileSync(new URL(f, RAW))).responses.map((r) => r.response_text.replace(/\[([^\]]*)\]\([^)]*\)/g, (_, t) => (/^\d+$/.test(t) ? '' : t)).replace(/\[[\d,\s]+\]/g, '').replace(/^\s*\d+[.)]\s+/gm, '')).join(' ')).join(' '));
    for (const p of q.people) for (const s of Object.values(p.said)) assert.ok(text.includes(flat(s)), `${q.slug} ${p.name}: ${s}`);
  }
});
test('안 나온 이름의 이유는 답 전체에서 센다', () => {
  const q = d.questions.find((x) => x.slug === 'historical-best-general');
  assert.ok(!q.people.some((p) => /엄마|어머니/.test(p.name)));
  for (const x of d.questions) for (const [w, c] of Object.entries(x.words)) { assert.ok(c <= x.answers.length, w); for (const p of x.people) if (p.words[w] && x.topic !== 'book') assert.ok(p.words[w] <= c, `${x.slug} ${p.name} ${w}`); }
});

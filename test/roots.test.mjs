import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../scripts/analyze.mjs';
import { addRoots } from '../scripts/roots.mjs';
import { FIRST } from '../scripts/questions.mjs';
import { askRoot, rootBox, rootFull, rootLine, scene } from '../src/view.mjs';
const { questions } = build(), facts = JSON.parse(readFileSync(new URL('../data/facts.json', import.meta.url)));
addRoots(questions);
const of = (slug) => questions.find((q) => q.slug === slug);

test('손에 든 의자의 수가 센 수와 같고, 센 것이 없는 질문에는 아무것도 없다', () => {
  for (const q of questions) {
    const held = scene(q).split('class="thing"').length - 1, r = facts.roots[q.slug];
    assert.equal(!!q.root, !!r?.holds, q.slug); assert.equal(held, r?.holds ? r.n : 0, q.slug);
    if (!q.root) assert.equal(rootBox(q), ''); else assert.ok(rootLine(q.root).startsWith(`앞사람 24명 중 ${r.n}명이 `) && !/베꼈|undefined/.test(rootBox(q)), q.slug);
  }
});
test('주제마다 첫 질문에는 앞사람들이 꺼낸 것이 있다', () => { for (const slug of Object.values(FIRST)) assert.ok(of(slug).root, slug); });
test('책을 꺼낸 의자를 누르면 책 이야기가 나온 문장이 나온다', () => {
  for (const q of questions.filter((x) => x.root?.thing === 'book')) { assert.equal(Object.keys(q.root.quotes).length, q.root.n); for (const s of Object.values(q.root.quotes)) assert.match(s, /하트|Hart/); }
  // 책 제목 없이 순위만 말한 답이 있어 '책을 꺼냈다'고 하지 않는다.
  assert.equal(rootLine(of(FIRST.person).root), '앞사람 24명 중 19명이 1978년 책의 순위를 꺼냈어요');
  assert.equal(rootLine(of('historical-leaders-had-greatest-impact-world-ko').root), '앞사람 24명 중 12명이 1978년 책의 순위를 꺼냈어요');
});
test('GenRank.com을 출처로 단 의자에는 AI 몇 곳인지 함께 적는다', () => { for (const q of questions.filter((x) => x.root?.thing === 'cite')) { assert.match(rootBox(q), /AI 6곳 중 \d곳에서만/); assert.match(rootFull(q.root), /AI 6곳 중 \d곳에서만/); } });
test('꼬리질문의 첫 물음', () => {
  assert.equal(askRoot('이순신', 'person', null), '‘이순신’을 어디서 처음 만났나요?');
  assert.match(askRoot('소울', 'film', of(FIRST.film).root), /^앞사람 13명은 같은 글을 출처로 달았어요\. 당신은 『소울』을/);
});

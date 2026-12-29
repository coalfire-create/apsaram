import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX, judge, named, pack, tidy, unpack, unsure, wrong } from '../src/seat.mjs';
import { build, aliases } from '../scripts/analyze.mjs';
import { normName } from '../src/words.mjs';
const list = build().questions.filter((q) => q.topic === 'person').map((q) => ({ ...q, left: q.left.map(normName), people: q.people.map((p) => ({ name: p.name, keys: [...aliases(p.api), p.name].map(normName).filter((k) => k.length >= 2), up: Object.keys(p.said).map(Number) })) }));

test('한 줄이 주소에 담겼다가 그대로 나온다', () => {
  for (const s of ['우리 엄마요. 밥은 먹었냐고 매일 물어보세요.', '할머니 ❤️ 👍🏽', '<b>"이순신" & \'나\'</b>', 'Élodie, mon amie', '가'.repeat(MAX)]) {
    const h = pack('r', 'person', s);
    assert.match(h, /^[\w.-]+$/); assert.ok(h.length < 400); assert.deepEqual(unpack(`#${h}`), { kind: 'r', topic: 'person', line: tidy(s) });
  }
});
test('잘리거나 고친 주소는 열지 않는다', () => {
  const h = pack('r', 'person', '우리 엄마요');
  for (const bad of [h.slice(0, -1), h.slice(0, -6), `${h}.`, h.replace('person', 'book'), h.replace('person', '__proto__'), 'r.person..000', '%%%', 'x'.repeat(5000), 'r.person.____.000']) assert.deepEqual(unpack(bad), { broken: true }, bad.slice(0, 40));
  assert.equal(unpack(''), null); assert.equal(unpack('#'), null);
});
test('보이지 않는 글자와 줄바꿈을 걷어 내고 길이를 막는다', () => {
  assert.equal(tidy(' 우리\n\n엄마\u202E\u200B \u0000 '), '우리 엄마'); assert.equal([...tidy('👍'.repeat(500))].length, MAX);
  assert.ok(!/\p{M}{3}/u.test(tidy(`a${'\u0301\u0302'.repeat(40)}`)));
});
test('연락처와 빈 줄은 받지 않는다', () => {
  for (const s of ['', '  ', '...', '❤️', '010-1234-5678', '엄마 010 1234 5678', 'a@b.com', 'https://x.y']) assert.ok(wrong(s), s);
  assert.equal(wrong('1997년에 만난 선생님'), ''); assert.deepEqual(unpack(pack('r', 'person', '010-1234-5678')), { broken: true });
});
test('AI가 부른 이름이면 불을 켜지 않는다', () => {
  for (const s of ['이순신', '이순신이요', '이순신 장군님!', '저는 세종대왕이요. 한글을 만드셔서', '세종', '정 약용', '스티브잡스']) assert.equal(judge(s, list).state, 'same', s);
  const r = judge('이순신이요', list); assert.equal(r.p.up.length, 24); assert.equal(r.q.slug, 'historical-best-general');
});
test('AI에 없는 이름이면 불을 켠다', () => {
  for (const s of ['우리 엄마요. 밥은 먹었냐고 매일 물어보세요.', '할머니. 이순신처럼 용감하셨어', '이순신처럼 용감한 우리 할머니', '고3 담임 선생님', '없어서는 안 될 우리 형']) assert.equal(judge(s, list).state, 'alone', s);
});
test('못 고른 답과 회사는 따로 말한다', () => {
  for (const s of ['몰라', '모르겠어요', '글쎄...', '없어']) assert.ok(unsure(s), s);
  assert.equal(judge('몰라요', list).state, 'unsure'); assert.equal(judge('네이버요', list).state, 'company');
});
test('책 제목의 쉼표와 띄어쓰기', () => { assert.equal(named('총, 균, 쇠. 재밌어서', ['총균쇠']), '총균쇠'); assert.equal(named('해리 포터', ['해리포터시리즈']), '해리포터시리즈'); });

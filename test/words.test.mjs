import test from 'node:test';
import assert from 'node:assert/strict';
import { finish, isNoun, stem, tokens, findCommon, normName, joinSpeech } from '../src/words.mjs';
import { eul, follow, ira } from '../src/view.mjs';

test('조사와 어미를 떼어 같은 말로 본다', () => {
  assert.equal(stem('책임감을'), '책임감'); assert.equal(stem('창제하고'), '창제'); assert.equal(stem('임진왜란'), '임진왜란');
  assert.equal(stem('지킨'), stem('지켜낸'));
});
test('붙여 쓴 말도 찾고, 없는 말은 안 찾는다', () => {
  assert.equal(findCommon('애민정신', { 애민: 7 }), '애민'); assert.equal(findCommon('어머니', { 애민: 7 }), null);
});
test('빈말은 세지 않는다', () => { assert.deepEqual(tokens('그리고 가장 대표적인 인물').filter((t) => !t.skip), []); });
test('이름 모양이 달라도 같은 열쇠', () => { assert.equal(normName('총, 균, 쇠'), normName('총균쇠')); });
test('조사 고르기', () => { assert.equal(eul('기생충'), '기생충을'); assert.equal(eul('사피엔스'), '사피엔스를'); assert.equal(ira('이순신'), '이순신이라고'); });
test('음성 인식 조각이 겹쳐 와도 한 번만 적는다', () => {
  assert.equal(joinSpeech(['저는', '저는 이순신', '저는 이순신을 존경합니다', ' 책임감 때문입니다']), '저는 이순신을 존경합니다 책임감 때문입니다');
  assert.equal(joinSpeech(['책임감', '책임감 ', '']), '책임감');
});
test('꼬리질문은 겹친 말에서 나온다', () => { assert.match(follow('책임감', 8), /책임감.*8개/); assert.doesNotMatch(follow(undefined), /undefined/); });

test('겪은 일의 움직임말에는 겹침 표시를 붙이지 않는다', () => {
  for (const line of ['매일 밤 곁을 지켰습니다', '메뉴판을 만들었습니다', '만화를 읽고 배웠습니다']) for (const t of tokens(line)) if (/지켰|만들|읽고|배웠/.test(t.raw)) assert.equal(isNoun(t.stem), false, t.raw);
  for (const w of ['책임감', '리더십', '바다', '의지', '독서', '언어', '아이디어']) assert.ok(isNoun(w), w);
});
test('끊긴 말을 문장으로 끝맺고, 뜻을 모르면 더 적어 달라고 한다', () => {
  const t = (s, k) => finish(s, k).text;
  assert.equal(t('만화를 읽고', 0), '만화를 읽고 처음 만났습니다.');
  assert.equal(t('만화를 읽고.', 0), '만화를 읽고 처음 만났습니다.');
  assert.equal(t('초등학교 도서관에서', 0), '초등학교 도서관에서 처음 만났습니다.');
  assert.equal(t('학교 도서관', 0), '처음 만난 건 학교 도서관입니다.');
  assert.equal(t('할머니와 시장에 갔어요', 1), '할머니와 시장에 갔어요.');
  assert.equal(t('책임감', 2), '지금 달라진 것은 책임감입니다.');
  assert.deepEqual(finish('동생과 싸우고', 1), { text: '동생과 싸우고…', open: true });
  assert.equal(finish('만화를', 0).open, true);
  assert.equal(finish('독서', 2).open, false);
  assert.deepEqual(finish(' ', 0), { text: '', open: false });
});

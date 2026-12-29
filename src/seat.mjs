// 스물다섯 번째 의자: 한 줄을 주소(# 뒤)에 담고, 꺼내고, AI 답에 있던 이름인지 본다.
import { normName, stem } from './words.mjs';

export const MAX = 60;
const TOPICS = ['person', 'book', 'film'];

// 보이지 않는 글자, 줄바꿈, 겹겹이 쌓은 부호를 걷어 내고 한 줄로 만든다.
export function tidy(line) {
  const s = String(line ?? '').normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').replace(/\p{C}/gu, '').replace(/\p{M}{3,}/gu, '').replace(/ +/g, ' ').trim();
  return [...s].slice(0, MAX).join('').trim();
}
// 적을 수 없는 까닭. 괜찮으면 ''.
export function wrong(line) {
  const s = tidy(line);
  if (!/[\p{L}\p{N}]/u.test(s)) return '한 줄만 적어 주세요.';
  if (/\d(?:[\s.-]?\d){7,}/.test(s) || /\S+@\S+/.test(s) || /https?:|www\./i.test(s)) return '전화번호나 주소는 빼 주세요.';
  return '';
}

const sum = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); };
// kind: r 돌아온 답, m 내가 앉아 본 답
export function pack(kind, topic, line) {
  const s = tidy(line), b = btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${kind}.${topic}.${b}.${sum(topic + s)}`;
}
// 비었으면 null, 잘리거나 고친 주소면 { broken: true }
export function unpack(hash) {
  const h = String(hash ?? '').replace(/^#/, '');
  if (!h) return null;
  const m = h.length <= 500 && /^([rm])\.([a-z]+)\.([\w-]+)\.([0-9a-z]{3})$/.exec(h);
  if (!m || !TOPICS.includes(m[2])) return { broken: true };
  try {
    const line = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[3].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
    if (sum(m[2] + line) !== m[4] || tidy(line) !== line || wrong(line)) return { broken: true };
    return { kind: m[1], topic: m[2], line };
  } catch { return { broken: true }; }
}

export const unsure = (line) => /^(아직 |잘 |음+ ?)?(몰라|모르겠|모름|글쎄|없어|없음|없는데|패스)[가-힣ㄱ-ㅎㅏ-ㅣ~.!? ]{0,5}$/.test(tidy(line));
const TAIL = /^(님|씨|장군|대왕|선생|열사|의사|회장|대통령)*(이요|요|이야|야|이지|이에요|예요|입니다|이다|다|은|는|이|가|을|를|도|의)?$/;

// 한 줄의 첫 마디에서 AI가 부른 이름을 찾는다. '이순신처럼 용감한 할머니'는 이순신이 아니다.
export function named(line, keys) {
  // 줄 맨 앞의 이름. 제목 속 쉼표와 띄어쓰기(총, 균, 쇠)는 건너뛰고 본다.
  const low = line.toLowerCase(), title = keys.filter((k) => { const m = new RegExp(`^[^가-힣a-z0-9]*${[...k].join('[^가-힣a-z0-9]*')}([가-힣a-z0-9]*)`).exec(low); return m && TAIL.test(m[1]); }).sort((a, b) => b.length - a.length)[0];
  if (title) return title;
  const head = line.split(/[.,!?…~\n]/)[0], raw = head.match(/[가-힣A-Za-z0-9]+/g) ?? [], has = new Set(keys);
  for (let i = 0; i < raw.length; i++) for (let n = Math.min(6, raw.length - i); n > 0; n--) {
    const s = normName(raw.slice(i, i + n).join('')), st = normName(raw.slice(i, i + n - 1).join('') + stem(raw[i + n - 1]));
    if (has.has(s)) return s;
    for (let cut = s.length - 1; cut >= 2; cut--) if (has.has(s.slice(0, cut)) && TAIL.test(s.slice(cut))) return s.slice(0, cut);
    if (st.length >= 4 || (st.length >= 2 && n === raw.length)) { const k = keys.find((x) => x.startsWith(st)); if (k) return k; }
  }
  return null;
}
// 그 주제의 질문 가운데 그 이름이 가장 많이 나온 질문. 어디에도 없으면 첫 질문과 견준다.
export function judge(line, list) {
  if (unsure(line)) return { state: 'unsure', q: list[0] };
  let best = null;
  for (const q of list) for (const p of q.people) {
    if (best && p.up.length / q.answers.length <= best.p.up.length / best.q.answers.length) continue;
    if (named(line, p.keys)) best = { q, p };
  }
  if (best) return { state: 'same', ...best };
  if (list.some((q) => named(line, q.left))) return { state: 'company', q: list[0] };
  return { state: 'alone', q: list[0] };
}

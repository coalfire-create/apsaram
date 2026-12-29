// 빌드(첫 HTML)와 브라우저가 같이 쓰는 그림과 글.
export const GR = 'https://www.genrank.com/ko-kr';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const day = (w) => { const [, m, d] = w.split('-'); return `${+m}월 ${+d}일`; };
export const AIS = ['ChatGPT', '네이버 AI 브리핑', 'Claude', 'Gemini', '구글 AI 개요', '네이버 AI탭'];
const HAIR = ['M17 15c0-9 4-12 11-12s11 3 11 12c-2-5-5-7-11-7s-9 2-11 7z', 'M16 24c-2-15 3-21 12-21s14 6 12 21l-3 1c1-9-1-15-9-15s-10 6-9 15z', 'M17 16c-1-10 4-13 12-13 7 0 10 4 10 13-1-4-3-6-6-7-6 3-12 2-16 7z'];

// 손에 든 것. 모양만 봐도 무엇인지 읽히게 한다. 두 손까지 함께 그린다.
const HANDS = '<path fill="#e9c3a0" d="M12 45h5v7h-5zM39 45h5v7h-5z"/>';
const cover = (c, d, t, size) => `<path fill="#fffefa" d="M16 31h27v31H16z"/><path fill="${c}" d="M14 29h27v31H14z"/><path fill="${d}" d="M14 29h4v31h-4z"/><text x="29.500" y="44" text-anchor="middle" font-size="${size}" font-weight="700" fill="#fffefa">${t}</text><path stroke="#fffefa" stroke-width="1.400" d="M22 49h15M24 53h11"/>`;
const THING = {
  book: cover('#d23a1e', '#97230f', '1978', 9),
  same: cover('#2b7a5b', '#17523b', '습관', 9.5),
  dead: `<path stroke="#4f7f4a" stroke-width="2.400" fill="none" d="M28 42v22M28 56l-6-4M28 60l6-5"/>${Array.from({ length: 14 }, (_, i) => `<ellipse cx="28" cy="31.500" rx="2.700" ry="7.500" fill="${i % 2 ? '#fffefa' : '#e9e8dc'}" transform="rotate(${(i * 360) / 14} 28 39)"/>`).join('')}<circle cx="28" cy="39" r="3.800" fill="#e3c65a"/>`,
  place: '<path fill="#fffefa" d="M14 28h28v34H14z"/><path fill="#c8912b" d="M17 31h22v4H17zM17 38h10v9H17z"/><path stroke="#1d2421" stroke-width="1.300" d="M30 39h9M30 43h9M30 47h9M17 51h22M17 55h22M17 59h14"/>',
  cite: '<path fill="#fffefa" d="M15 29h20l6 6v27H15z"/><path fill="#c9c5b4" d="M35 29v6h6z"/><text x="28" y="44" text-anchor="middle" font-size="8" font-weight="700" fill="#1d2421">AI 답</text><path stroke="#1d2421" stroke-width="1.300" d="M19 49h18M19 53h18M19 57h11"/>',
};
export const thing = (kind) => (THING[kind] ? `<g class="thing">${THING[kind]}${kind === 'dead' ? '<path fill="#e9c3a0" d="M24 54h8v6h-8z"/>' : HANDS}</g>` : '');
export const object = (kind) => `<svg viewBox="10 26 36 40" aria-hidden="true" class="object">${THING[kind] ?? ''}</svg>`;

export function figure(kind, seed = 0, held = '') {
  const me = kind === 'me';
  return `<svg viewBox="0 0 56 84" aria-hidden="true" class="fig"><g class="chair"><path d="M13 38h30v22H13z"/><path d="M11 60h34v5H11zM13 65h3v17h-3zM40 65h3v17h-3z"/></g><g class="legs-sit"><path d="M18 58h8v22h-8zM30 58h8v22h-8z"/><path class="shoe" d="M16 79h10v3H16zM30 79h10v3H30z"/></g><g class="legs-up"><path d="M19 44h8v36h-8zM29 44h8v36h-8z"/><path class="shoe" d="M17 79h10v3H17zM29 79h10v3H29z"/></g><g class="body"><path class="suit" d="M14 60V38c0-6 4-9 9-10h10c5 1 9 4 9 10v22z"/><path class="shirt" d="M23 28h10l-5 13z"/>${me ? '<path class="btn" d="M27 44h2v2h-2zM27 50h2v2h-2z"/>' : '<path class="tie" d="M27 31h2l1.500 8-2.500 3-2.500-3z"/>'}<path class="tag" d="M32 43h8v6h-8z"/><circle class="skin" cx="28" cy="17" r="10"/><path class="hair" d="${HAIR[seed % 3]}"/><path class="face" d="M24 18v1.500M32 18v1.500"/><path class="mouth" d="${me ? 'M25 21.500q3 3 6 0' : 'M26 22.500h4'}"/><ellipse class="open" cx="28" cy="22.500" rx="2.200" ry="2.600"/>${thing(held)}</g></svg>`;
}

// 비워 둔 사람 자리: 등받이에 노란 가디건이 걸린 의자
export const chair = () => `<svg viewBox="0 0 56 84" aria-hidden="true" class="fig"><g class="chair"><path d="M13 34h30v26H13z"/><path d="M11 60h34v5H11zM13 65h3v17h-3zM40 65h3v17h-3z"/></g><path class="coat" d="M12 36c2-4 8-6 12-6l4 5 4-5c4 0 10 2 12 6l3 17-6 1-1-6v11H16V48l-1 6-6-1z"/><path class="fold" d="M28 35v24M16 48v-6M40 48v-6"/><path class="btn" d="M25 41h2v2h-2zM25 47h2v2h-2zM25 53h2v2h-2z"/></svg>`;

// 의자 24개. 새 주가 맨 앞줄. 누르면 그 AI가 한 말이 나온다.
export function scene(q, p) {
  const weeks = [...new Set(q.answers.map((a) => a.week))].sort().reverse(), held = new Set(q.root?.seats ?? []);
  return weeks.map((w, r) => `<div class="row">${AIS.map((ai, c) => {
    const i = q.answers.findIndex((a) => a.week === w && a.ai === ai);
    if (i < 0) return '<span class="seat none" aria-hidden="true"></span>';
    return `<button class="seat${p && p.said[i] !== undefined ? ' up' : ''}" data-i="${i}" tabindex="-1" style="--d:${(r * 6 + c) * 28}ms" aria-label="${ai}, ${day(w)} 주 답 보기">${figure('ai', r * 2 + c * 5, held.has(i) ? q.root.thing : '')}</button>`;
  }).join('')}</div>`).join('').replace('tabindex="-1"', 'tabindex="0"');
}

/* 앞사람들이 꺼낸 것. 수는 모두 data/facts.json의 roots에서 온다. */
export const rootLine = (r) => `앞사람 ${r.of}명 중 ${r.n}명이 ${r.saw}`;
// 몇 곳에서만 나온 일이면 그 말도 늘 함께 적는다.
export const rootFull = (r) => `${rootLine(r)}.${/AI 6곳 중 \d곳에서만/.test(r.sub) ? ` ${r.sub.match(/AI 6곳 중 \d곳에서만/)[0]} 찾았어요.` : ''}`;
export function rootBig(r) {
  return `<strong class="big">앞사람 ${r.of}명 중 <em>${r.n}명</em>이<br>${r.saw}</strong>`;
}
export function rootBox(q) {
  const r = q.root; if (!r) return '';
  return `<div class="rootbox">${object(r.thing)}<div><h2>앞사람들이 꺼낸 것</h2><p class="saw">${esc(rootLine(r))}.</p><p>${esc(r.sub)}</p></div></div><details><summary>어떻게 셌나요?</summary><p>${esc(r.how)}</p>${r.more ? `<p>더 읽기: <a href="${esc(r.more.url)}">${esc(r.more.text)}</a></p>` : ''}</details><p class="src">${source(q)}</p>`;
}

export const ends = (n) => { const c = n.replace(/\s*\([^)]*\)$/, '').at(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : false; };
export const eul = (n) => `${n}${ends(n) ? '을' : '를'}`;
export const ira = (n) => `${n}${ends(n) ? '이라고' : '라고'}`;

export function verdict(q, name, p) {
  const n = q.answers.length, c = p?.count ?? 0;
  if (!c) return `<b>AI 답 ${n}개에 없어요</b> <span>‘${esc(name)}’, 아무도 안 일어났어요</span>`;
  return `<b>AI 답 ${n}개 중 ${c}개</b> <span>${c === n ? '모두 ' : ''}‘${esc(name)}’${ends(name) ? '을' : '를'} 말했어요</span>`;
}
export function source(q, p) {
  return `${day(q.from)}~${day(q.week)} 주 · 출처: <a href="${GR}/q/${q.slug}">GenRank.com 질문</a>${p ? ` · <a href="${GR}/e/${encodeURIComponent(p.slug)}">${esc(p.name)}</a>` : ''}`;
}
export function heard(p, q) {
  const w = Object.entries(p?.words ?? {}).slice(0, 6);
  if (!w.length) return '';
  return `<p class="lead">AI가 이미 말한 이유</p><ul class="words">${w.map(([k, c]) => `<li>${esc(k)} <b>${c}</b></li>`).join('')}</ul><p class="src">숫자는 답 개수 · 출처: <a href="${GR}/q/${q.slug}">GenRank.com</a> ${day(q.week)} 주</p>`;
}
// 면접관의 꼬리질문. 첫 물음은 앞사람들이 꺼낸 것에서, 둘째는 가장 많이 겹친 말에서 나온다.
export function askRoot(name, topic, r, before) {
  const you = `${topic === 'person' ? `‘${name}’` : `『${name}』`}${ends(name) ? '을' : '를'} 어디서 처음 만났나요?`;
  return r ? `${before ? '아까 ' : ''}앞사람 ${r.n}명은 ${r.saw}. 당신은 ${you}` : you;
}
export function follow(word, count) {
  return word ? `‘${word}’, AI 답 ${count}개에도 나왔어요. 그 말 말고, 직접 겪은 일은요?` : 'AI는 안 한 이유네요. 언제 그렇게 느꼈나요?';
}

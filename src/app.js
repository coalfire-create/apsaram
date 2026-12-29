import { stem, tokens, findCommon, finish, isNoun, normName, joinSpeech } from './words.mjs';
import { scene, verdict, source, heard, follow, askRoot, rootBig, rootBox, rootLine, esc, day, ends, GR } from './view.mjs';

const $ = (id) => document.getElementById(id);
const BASE = document.documentElement.dataset.base;
const boot = JSON.parse($('boot').textContent);
const TOPIC = Object.fromEntries(boot.topics.map((t) => [t.key, t]));
const PARTS = ['p1', 'p2', 'p3'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let topic = boot.topic, qs = null, q = null, p = null, name = boot.name, turn = 0, met = null; // met: 이번에 듣고 온, 앞사람들이 꺼낸 것

/* 이 기기에만 적어 둔다: { date, last: {주제: 이름}, ans: {주제: {이름: 답}} } */
let mem = {};
try { mem = JSON.parse(localStorage.getItem('apsaram') || '{}') ?? {}; } catch { /* 저장이 막힌 브라우저 */ }
mem.last ??= {}; mem.ans ??= {};
const save = () => { try { localStorage.setItem('apsaram', JSON.stringify(mem)); } catch { $('priv').textContent = '이 브라우저는 저장이 막혀 있어요. 답은 그림으로 저장해 주세요.'; } };
const saved = (t, n = mem.last[t]) => mem.ans[t]?.[n];

/* 답 불러오기 */
const cache = {};
async function load(t) {
  if (cache[t]) return cache[t];
  const slow = setTimeout(() => say('연결이 느려요. 답을 가져오는 중이에요.'), 3000);
  try {
    const r = await fetch(`${BASE}data/${t}.json?v=${boot.week}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(r.status);
    return (cache[t] = await r.json());
  } finally { clearTimeout(slow); }
}
function say(text, retry) {
  const m = $('msg'); m.hidden = !text; m.textContent = text;
  if (retry) { const b = document.createElement('button'); b.textContent = '다시 하기'; b.className = 'pick'; b.onclick = retry; m.append(' ', b); }
}

/* 이름 → 가장 많이 나온 질문 */
function find(list, n) {
  const k = normName(n);
  if (!k) return null;
  return list.people.find((x) => x.keys.includes(k)) ?? (k.length >= 2 ? list.people.find((x) => x.keys.some((y) => y.startsWith(k))) : null) ?? (k.length >= 3 ? list.people.find((x) => x.keys.some((y) => y.length >= 3 && (y.includes(k) || k.includes(y)))) : null) ?? null;
}
async function pick(t, n, slug) {
  const my = ++turn; hush();
  let list;
  try { list = await load(t); } catch {
    if (my === turn) say('답을 못 가져왔어요. 연결을 확인해 주세요.', () => pick(t, n, slug));
    return;
  }
  if (my !== turn) return; // 그사이 다른 것을 눌렀다
  say(''); topic = t; qs = list;
  // 이름이 없으면 질문만 바꾸고 모두 앉혀 둔다.
  const hits = n ? qs.map((x) => ({ q: x, p: find(x, n) })).sort((a, b) => (b.p?.count ?? 0) / b.q.answers.length - (a.p?.count ?? 0) / a.q.answers.length) : [];
  const hit = hits.find((h) => h.q.slug === slug) ?? (hits[0]?.p ? hits[0] : { q: qs.find((x) => x.slug === (slug ?? boot.first[t])) ?? qs[0], p: null });
  if (met && met.topic !== t) met = null;
  q = hit.q; p = hit.p; name = p?.name ?? n;
  document.querySelectorAll('[data-topic]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.topic === t));
  $('you').href = `${BASE}to/${t}/#me`; $('nameLabel').textContent = TOPIC[t].ask; $('name').value = name;
  draw(hits); restore();
}
const isCompany = () => !p && qs.some((x) => x.left.includes(normName(name)));
function draw(hits) {
  const company = name && isCompany();
  $('say').hidden = !name;
  $('verdict').innerHTML = !name ? '' : company ? `<b>사람만 세요</b> <span>‘${esc(name)}’${ends(name) ? '은' : '는'} 회사나 단체예요</span>` : `${verdict(q, name, p)}<p class="src">${source(q, p)}</p>`;
  const others = hits.filter((h) => h.p && h.q !== q).slice(0, 2);
  $('also').innerHTML = !name ? (met?.slug === q.slug || (boot.home && q.slug === boot.q) ? '' : '<a href="#hall">이 질문도 앞사람 답 듣기</a>') : `${p ? '<a href="#hall">일어난 의자 보기</a>' : ''}${others.map((h) => `<button data-q="${h.q.slug}">이 이름이 나온 다른 질문: ${esc(h.q.text)}</button>`).join('')}<a href="${BASE}q/${q.slug}/">AI가 말한 다른 이름</a>`;
  if ($('qtext')) $('qtext').textContent = q.text;
  // 앉은 채로 한 번 그린 뒤 일어서게 한다.
  $('hall').classList.remove('dark'); $('seats').innerHTML = scene(q, p);
  const ups = [...$('seats').querySelectorAll('.up')];
  ups.forEach((s) => s.classList.remove('up')); void $('seats').offsetWidth; ups.forEach((s) => s.classList.add('up'));
  $('bubble').innerHTML = p ? verdict(q, name, p) : ''; $('again').hidden = true; button('듣기');
  $('src').innerHTML = source(q, p); $('root').hidden = !q.root || (boot.home && met?.slug !== q.slug); /* 첫 화면에서는 듣고 난 뒤에 */ $('rootIn').innerHTML = rootBox(q);
  $('heard').innerHTML = heard(p, q); $('whyName').textContent = name;
  $('names').innerHTML = [...new Set(qs.flatMap((x) => x.people.slice(0, 25).map((y) => y.name)))].map((n) => `<option value="${esc(n)}">`).join('');
}
$('ask').onsubmit = (e) => { e.preventDefault(); const n = $('name').value.trim(); if (!n) { say('이름을 하나 적어 주세요.'); $('name').focus(); return; } $('name').blur(); pick(topic, n); };
// WebKit은 자동완성 목록이 있으면 Enter로 폼을 보내지 않는다. 한글 조합을 끝내는 Enter(229)는 넘기지 않는다.
$('name').onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); if (!e.repeat) $('ask').requestSubmit(); } };
document.querySelectorAll('[data-topic]').forEach((b) => { b.onclick = () => pick(b.dataset.topic, mem.last[b.dataset.topic] ?? ''); });
$('also').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) pick(topic, name, b.dataset.q); };

/* 의자: 누르면 그 AI가 한 말. 화살표로 옮겨 다닌다. */
const seatOf = (i) => document.querySelector(`#seats [data-i="${i}"]`);
const quote = (i) => {
  const a = q.answers[i], who = p?.said[i] !== undefined ? p : q.people.find((x) => x.name === a.first && x.said[i] !== undefined);
  // 불이 꺼진 뒤에는 책을 꺼낸 그 문장을, 아니면 이름의 이유를 보여 준다.
  const t = ($('hall').classList.contains('dark') && q.root?.quotes?.[i]) || who?.said[i];
  $('bubble').innerHTML = `<p>${t ? `“${esc(t)}”` : a.first ? `“${esc(a.first)}.”` : '이름을 말하지 않았어요.'}</p><small>${esc(a.ai)}의 답 · ${day(a.week)} 주 · 출처: <a href="${GR}/q/${q.slug}">GenRank.com</a></small>`;
};
const mark = (cls, el) => { document.querySelectorAll(`.seat.${cls}`).forEach((x) => x.classList.remove(cls)); el?.classList.add(cls); };
$('seats').onclick = async (e) => {
  const s = e.target.closest('[data-i]'); if (!s) return;
  const i = s.dataset.i; if (!q) await pick(topic, name, boot.q); if (!q) return;
  if (playing) hush(); mark('on', seatOf(i)); quote(i);
};
$('seats').onkeydown = (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return;
  const all = [...$('seats').querySelectorAll('[data-i]')], next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
  e.preventDefault(); all.forEach((x) => { x.tabIndex = -1; }); next.tabIndex = 0; next.focus();
};

/* 앞사람 답 듣기: 맨 앞줄 여섯이 차례로 말하고 나머지가 따라 일어선다. 불이 꺼지면 저마다 본 것을 꺼낸다. */
const TTS = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
let playing = 0, state = '';
function button(s) { state = s; $('listen').textContent = { 듣기: '앞사람 답 듣기', 멈춤: '그만 듣기', 다음: '내 차례' }[s]; }
function hush() { playing++; TTS?.cancel(); mark('call'); if (state === '멈춤') button('듣기'); }
function speak(text, pitch, rate) {
  if (!TTS) return wait(520);
  return Promise.race([new Promise((done) => {
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.pitch = pitch; u.rate = rate;
    const v = TTS.getVoices().find((x) => x.lang.replace('_', '-').startsWith('ko')); if (v) u.voice = v;
    u.onend = u.onerror = done; TTS.speak(u);
  }), wait(3500)]); // 소리가 막힌 기기에서도 멈추지 않는다
}
async function listen() {
  if (!q) await pick(topic, name, boot.q); if (!q) return;
  hush(); const my = playing, all = q.answers.map((_, i) => i), said = (i) => (p ? p.said[i] !== undefined : !!q.answers[i].first), gone = () => my !== playing;
  button('멈춤'); $('again').hidden = true; $('hall').classList.remove('dark');
  $('hall').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  all.forEach((i) => { const s = seatOf(i); s?.style.setProperty('--d', '0ms'); s?.classList.remove('up', 'on', 'has'); });
  const front = [...$('seats').querySelectorAll('.row:first-child [data-i]')].map((s) => +s.dataset.i);
  for (const [k, i] of front.entries()) {
    const word = p && said(i) ? name : q.answers[i].first; if (!word) continue;
    if (said(i)) seatOf(i).classList.add('up'); mark('call', seatOf(i));
    $('bubble').innerHTML = `<strong>“${esc(word)}.”</strong>`;
    await Promise.all([speak(word, 0.75 + (k % 3) * 0.3, 1.25), wait(420)]); if (gone()) return;
  }
  mark('call');
  for (const i of [...$('seats').querySelectorAll('[data-i]')].map((s) => +s.dataset.i)) if (said(i) && !seatOf(i).classList.contains('up')) { seatOf(i).classList.add('up'); if (!calm) await wait(55); if (gone()) return; }
  if (q.root) {
    met = { ...q.root, topic, slug: q.slug }; $('bubble').innerHTML = '<strong>그런데 그 말, 어디서 들었을까요?</strong>';
    await wait(1500); if (gone()) return;
    $('hall').classList.add('dark'); all.forEach((i) => seatOf(i).classList.toggle('up', q.root.seats.includes(i)));
    await wait(700); if (gone()) return;
    for (const s of $('seats').querySelectorAll('[data-i]')) if (q.root.seats.includes(+s.dataset.i)) { s.classList.add('has'); if (!calm) await wait(90); if (gone()) return; }
    await wait(350); if (gone()) return;
    $('bubble').innerHTML = `${rootBig(q.root)}<small>${esc(q.root.sub)}<br>${source(q)}</small>`;
    if (name) $('f1').textContent = askRoot(name, topic, met); $('again').hidden = $('root').hidden = false; button('다음');
    await speak(`${rootLine(q.root)}.`, 0.9, 1);
    return;
  }
  $('bubble').innerHTML = '<strong>“다음 분.”</strong>'; $('again').hidden = false; button('다음');
  await speak(`다음 분. ${TOPIC[topic].ask}`, 0.8, 1);
}
$('listen').onclick = () => {
  if (state === '멈춤') { hush(); $('seats').innerHTML = scene(q, p); $('hall').classList.remove('dark'); $('bubble').innerHTML = p ? verdict(q, name, p) : ''; return; }
  if (state !== '다음') { listen(); return; }
  hush(); $('turn').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); $(name ? 'why' : 'name').focus({ preventScroll: true });
};
$('again').onclick = listen;
button('듣기');
addEventListener('pagehide', () => TTS?.cancel());

/* 내 차례: 겹친 말을 찾고, 그 말로 꼬리질문을 한다 */
function check() {
  const text = $('why').value, on = !!text.trim();
  $('paper').hidden = $('score').hidden = $('follow').hidden = !on; $('heard').hidden = on;
  if (!on || !q || !name) return;
  const words = p && Object.keys(p.words).length ? p.words : q.words, mine = new Set(), same = new Map(), me = new Set(tokens(name).map((t) => t.stem));
  let html = '', at = 0;
  const list = tokens(text);
  for (let i = 0; i < list.length; i++) {
    const t = list[i], next = list[i + 1];
    // 띄어 쓴 말(빈부 격차)도 붙여 쓴 말(빈부격차)과 같게 본다.
    const joined = next && /^\s+$/.test(text.slice(t.at + t.raw.length, next.at)) ? stem(t.raw + next.raw) : null;
    const pair = joined && words[joined] ? joined : null;
    if (!pair && (t.skip || me.has(t.stem))) continue;
    if (!isNoun(pair ?? t.stem)) continue;
    const k = pair ?? findCommon(t.stem, words), end = pair ? next.at + next.raw.length : t.at + t.raw.length;
    mine.add(pair ?? t.stem); if (pair) i++;
    if (!k) continue;
    same.set(pair ?? t.stem, k);
    html += `${esc(text.slice(at, t.at))}<mark>${esc(text.slice(t.at, end))}</mark><sup>${words[k]}</sup>`; at = end;
  }
  $('paper').innerHTML = html + esc(text.slice(at)); $('paper').hidden = !same.size;
  $('score').innerHTML = `${text.trim().length < 6 ? '조금만 더 말해 주세요.' : same.size ? `낱말 ${mine.size}개 중 ${same.size}개가 겹쳤어요.` : '겹친 말이 없어요.'}${same.size ? `<small>줄 옆 숫자는 그 말이 나온 AI 답의 수예요. ${source(q)}</small>` : ''}`;
  $('follow').hidden = text.trim().length < 6;
  const top = [...same.values()].sort((a, b) => words[b] - words[a])[0];
  $('f1').textContent = askRoot(name, topic, q.root ?? met, !q.root); $('f2').textContent = follow(top, words[top]);
}
function answer() {
  const parts = PARTS.map((i, k) => finish($(i).value, k).text).filter(Boolean);
  const intro = { person: `제가 존경하는 인물은 ${name}입니다.`, book: `기억에 남는 책은 『${name}』입니다.`, film: `인상 깊은 영화는 『${name}』입니다.` }[topic];
  return parts.length ? [intro, ...parts].join(' ') : '';
}
const root = () => $('p1').value.trim();
function compose() {
  const steps = document.querySelectorAll('.step');
  PARTS.forEach((i, k) => { if (k) steps[k].hidden = !$(PARTS[k - 1]).value.trim() && !$(i).value.trim(); });
  const a = answer(); $('made').hidden = !a; if (!a) return;
  const cut = PARTS.find((i, k) => finish($(i).value, k).open);
  $('madeHead').textContent = cut ? '한마디만 더 이어 주세요' : '이제 내 답이에요'; $('cut').hidden = !cut; $('cut').textContent = cut ? `“${$(cut).value.trim()}” 다음에 어떻게 됐는지까지 적으면 답이 끝나요.` : ''; $('card').hidden = !!cut;
  $('later').textContent = `새 주의 AI 답이 들어오면 ‘${name}’${ends(name) ? '이' : '가'} 몇 번 나왔는지, 무엇이 바뀌었는지 첫 화면 맨 위에 보여 드려요. 지금은 ${day(q.week)} 주예요.`;
  const sec = Math.round(a.replace(/[^가-힣A-Za-z0-9]/g, '').length / 5.5);
  $('one').hidden = !!cut || !$('p3').value.trim(); $('self').href = `${BASE}to/${topic}/#me`; $('madeText').textContent = a; $('mineRoot').textContent = root(); $('madeSec').textContent = `읽으면 약 ${sec}초${sec > 40 ? ' · 조금 길어요' : ''}`;
}
function restore() {
  const k = saved(topic, name);
  PARTS.forEach((i, n) => { $(i).value = k?.parts?.[n] ?? ''; }); $('why').value = k?.why ?? '';
  check(); compose();
}
function keep() {
  if (!q) return;
  const parts = PARTS.map((i) => $(i).value), why = $('why').value, box = (mem.ans[topic] ??= {});
  if (why.trim() || parts.some((x) => x.trim())) { box[name] = { q: q.slug, parts, why, count: p?.count ?? 0, week: q.week }; mem.last[topic] = name; }
  else { delete box[name]; if (mem.last[topic] === name) delete mem.last[topic]; }
  save(); $('wipe').hidden = false;
}
$('why').oninput = () => { check(); keep(); };
PARTS.forEach((i) => { $(i).oninput = () => { compose(); keep(); }; $(i).onkeydown = (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const n = $(PARTS[PARTS.indexOf(i) + 1]); if (n && $(i).value.trim()) n.focus(); else $(i).blur(); }; });
// 보기는 지어내지 않는다. 이 이름을 말한 AI 답 가운데 흔한 말이 가장 많은 것을 그대로 넣어 본다.
$('sample').onclick = () => {
  const same = (x) => Object.keys(p.words).filter((w) => x.includes(w)).length, t = p && Object.values(p.said).filter((x) => x.length > 20).sort((a, b) => same(b) - same(a))[0];
  if (!t) { $('score').hidden = false; $('score').textContent = 'AI가 말한 이유가 없어요. 내 말로 적어 주세요.'; return; }
  $('why').value = t; check();
};
$('wipe').onclick = () => { mem = { last: {}, ans: {} }; try { localStorage.removeItem('apsaram'); } catch { /* 이미 없음 */ } $('date').value = ''; left(); $('back').hidden = $('wipe').hidden = true; restore(); };

/* 다시 왔을 때: 남은 날, 아직 없는 답, 이번 주 바뀐 수 */
async function back() {
  const has = boot.topics.filter((t) => saved(t.key)), left = boot.topics.filter((t) => !saved(t.key)), today = new Date(); today.setHours(0, 0, 0, 0);
  const days = mem.date ? Math.round((new Date(`${mem.date}T00:00:00`) - today) / 864e5) : -1, out = [];
  $('wipe').hidden = !has.length && !mem.date; $('date').value = mem.date ?? '';
  if (days >= 0) out.push(days ? `면접까지 ${days}일.` : '오늘이 면접이에요.');
  if (!has.length) { $('back').hidden = !out.length; $('back').textContent = out[0] ?? ''; return; }
  out.push(left.length ? `${left.map((t) => t.noun).join(', ')} 답이 아직 없어요.` : '세 답 모두 준비됐어요. 소리 내어 한 번 더.');
  const news = [], paint = () => { $('back').hidden = false; $('back').innerHTML = `${news.length ? `<b>이번 주에 바뀐 것</b>${news.map((x) => `<span>${x}</span>`).join('')}` : ''}<span>${esc(out.join(' '))}</span>`; }; paint();
  for (const t of has) {
    const k = saved(t.key), n = mem.last[t.key];
    try {
      const x = (await load(t.key)).find((y) => y.slug === k.q); if (!x) continue;
      const now = find(x, n)?.count ?? 0, old = x.answers.map((a) => a.week < x.week);
      if (k.week < x.week && now !== k.count) news.push(`‘${esc(n)}’, AI 답 ${k.count}개에서 ${now}개로. ${source(x)}`);
      const fresh = x.people.filter((y) => !Object.keys(y.said).some((i) => old[i])).slice(0, 2).map((y) => y.name);
      if (fresh.length) news.push(`“${esc(x.text)}”에 처음 나온 이름: ${esc(fresh.join(', '))}. ${source(x)}`);
      paint();
    } catch { /* 새 수는 다음에 */ }
  }
}

/* 말로 하기: 브라우저가 지원할 때만 */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const b = $('mic'); b.hidden = $('micNote').hidden = false;
  let rec = null, tick = null, left = 0, base = '';
  const stop = () => { clearInterval(tick); left = 0; b.setAttribute('aria-pressed', 'false'); b.textContent = '30초 말하기'; rec = null; };
  const start = () => {
    rec = new SR(); rec.lang = 'ko-KR'; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e) => { $('why').value = [base, joinSpeech([...e.results].map((r) => r[0].transcript))].filter(Boolean).join(' ').slice(0, 600); check(); keep(); };
    rec.onerror = (e) => { if (e.error === 'no-speech' || e.error === 'aborted') return; left = 0; $('score').hidden = false; $('score').textContent = /not-allowed|service/.test(e.error) ? '마이크가 꺼져 있어요. 아래에 적어 주세요.' : '소리를 못 들었어요. 아래에 적어 주세요.'; };
    rec.onend = () => { if (left > 0) { base = $('why').value.trim(); try { start(); return; } catch { /* 아래에서 멈춘다 */ } } stop(); }; // 숨 쉬는 사이 끊기면 이어 듣는다
    rec.start();
  };
  b.onclick = () => {
    if (rec) { left = 0; rec.stop(); return; }
    hush(); base = $('why').value.trim(); left = 30;
    try { start(); } catch { stop(); return; }
    b.setAttribute('aria-pressed', 'true'); b.textContent = '듣는 중 30';
    tick = setInterval(() => { left--; if (left > 0) b.textContent = `듣는 중 ${left}`; else rec?.stop(); }, 1000);
  };
}

/* 그림, 보내기, 알림 */
function card() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
  const F = '"IBM Plex Sans KR","Apple SD Gothic Neo",sans-serif';
  g.fillStyle = '#e6ece2'; g.fillRect(0, 0, 1080, 1350); g.fillStyle = '#5d8472'; g.fillRect(0, 1040, 1080, 14); g.fillStyle = '#8fb3a2'; g.fillRect(0, 1054, 1080, 296);
  g.fillStyle = '#fffefa'; g.fillRect(70, 80, 940, 900);
  g.fillStyle = '#1d2421'; g.font = `700 58px ${F}`; g.fillText(TOPIC[topic].ask, 120, 190);
  let size = 48, lines;
  const fit = () => { g.font = `500 ${size}px ${F}`; lines = ['']; for (const w of answer().split(' ')) { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width > 840) lines.push(w); else lines[lines.length - 1] = t; } return lines.length * size * 1.55 < 660; };
  while (!fit() && size > 24) size -= 2;
  lines.forEach((l, i) => g.fillText(l, 120, 290 + i * size * 1.55));
  g.font = `700 44px ${F}`; g.fillText(root() ? `처음 만난 이야기: ${root()}` : `AI 답 ${q.answers.length}개 중 ${p?.count ?? 0}개도 ‘${name}’`, 70, 1150, 940);
  g.font = `500 32px ${F}`; g.fillText(`AI 답 ${q.answers.length}개 중 ${p?.count ?? 0}개도 ‘${name}’ · ${day(q.week)} 주 · 출처: GenRank.com`, 70, 1210, 940); g.fillText('앞사람도 그 말 했어요', 70, 1280);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}
const down = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('card').onclick = async () => { await Promise.race([document.fonts.ready, wait(1500)]); down(await card(), '면접답.png'); };
/* 한 사람에게만 물어보기: 받는 사람은 to/ 쪽에서 한 줄을 적고, 답은 seat/ 쪽 빈 의자에 앉는다 */
$('send').onclick = async () => {
  const url = `${location.origin}${BASE}to/${topic}/`, text = `하나만 물어볼게. ${TOPIC[topic].ask} 한 줄만 적어 줘.`;
  try { if (navigator.share) { await navigator.share({ text, url }); $('sendMsg').textContent = '답이 오면 그 주소를 눌러 주세요.'; } else { await navigator.clipboard.writeText(`${text} ${url}`); $('sendMsg').textContent = '주소를 복사했어요. 한 사람에게 붙여 넣어 주세요.'; } } catch (e) { if (e.name !== 'AbortError') $('sendMsg').textContent = `이 주소를 보내 주세요: ${url}`; }
};
const left = () => { const d = mem.date ? Math.round((new Date(`${mem.date}T00:00:00`) - new Date().setHours(0, 0, 0, 0)) / 864e5) : -1; $('left').textContent = d > 0 ? `면접까지 ${d}일. 다시 오면 맨 위에 알려 드려요.` : d === 0 ? '오늘이 면접이에요. 소리 내어 한 번 더.' : ''; };
$('date').onchange = () => { mem.date = $('date').value; save(); left(); $('dateMsg').hidden = true; $('wipe').hidden = false; };
$('ics').onclick = () => {
  const d = $('date').value; $('dateMsg').hidden = !!d; if (!d) { $('date').focus(); return; }
  const eve = new Date(`${d}T00:00:00`); eve.setDate(eve.getDate() - 1);
  const s = `${eve.getFullYear()}${String(eve.getMonth() + 1).padStart(2, '0')}${String(eve.getDate()).padStart(2, '0')}`;
  const safe = (x) => x.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  down(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//apsaram//KO', 'BEGIN:VEVENT', `UID:${Date.now()}@apsaram`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Asia/Seoul:${s}T200000`, `DTEND;TZID=Asia/Seoul:${s}T201500`, 'SUMMARY:내일 면접, 소리 내어 한 번', `DESCRIPTION:${safe(`${answer()}\n${location.origin}${BASE}`)}`, `URL:${location.origin}${BASE}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:내일 면접', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }), '면접전날.ics');
};

left(); back(); pick(topic, boot.home ? mem.last[topic] ?? '' : name, boot.home && mem.last[topic] ? undefined : boot.q);

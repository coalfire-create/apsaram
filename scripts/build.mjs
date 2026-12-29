// 실행: BASE=/ SITE=https://example.com node scripts/build.mjs  → dist/
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { build, aliases } from './analyze.mjs';
import { LEFT_KO } from './names.mjs';
import { isNoun, normName } from '../src/words.mjs';
import { addRoots } from './roots.mjs';
import { FIRST } from './questions.mjs';
import { MAX } from '../src/seat.mjs';
import { GR, chair, day, esc, eul, figure, heard, object, rootBox, rootFull, rootLine, scene, source, verdict, ends } from '../src/view.mjs';

const BASE = process.env.BASE ?? '/', SITE = (process.env.SITE ?? 'http://localhost:4173').replace(/\/$/, '');
const out = new URL('../dist/', import.meta.url);
rmSync(out, { recursive: true, force: true });
const put = (path, body) => { const f = new URL(path, out); mkdirSync(new URL('.', f), { recursive: true }); writeFileSync(f, body); };
const { topics, questions } = build();
const week = questions.map((q) => q.week).sort().at(-1);
const T = Object.fromEntries(topics.map((t) => [t.key, t]));
addRoots(questions);

// 질문별 흔한 말, 이름 열쇠, 개별 쪽 여부
const pages = new Map();
const nouns = (words) => Object.fromEntries(Object.entries(words).filter(([w]) => isNoun(w)));
for (const q of questions) {
  q.words = nouns(q.words); for (const p of q.people) p.words = nouns(p.words);
  q.left = q.left.flatMap((n) => [n, LEFT_KO[n]]).filter(Boolean).map(normName);
  for (const p of q.people) {
    p.keys = [...new Set([...aliases(p.api), p.name].map(normName).filter((k) => k.length >= 2))];
    p.page = p.count >= 2;
    if (p.page) { const old = pages.get(p.slug); if (!old || p.count / q.answers.length > old.p.count / old.q.answers.length) pages.set(p.slug, { q, p }); }
  }
}
for (const t of topics) put(`data/${t.key}.json`, JSON.stringify(questions.filter((q) => q.topic === t.key).map((q) => ({ ...q, people: q.people.map(({ api, ...p }) => p) }))));
// 스물다섯 번째 의자 쪽은 이름과 자리만 있으면 된다.
for (const t of topics) put(`data/seat-${t.key}.json`, JSON.stringify(questions.filter((q) => q.topic === t.key).map((q) => ({ slug: q.slug, text: q.text, week: q.week, left: q.left, answers: q.answers.map(({ ai, week }) => ({ ai, week })), people: q.people.map((p) => ({ name: p.name, keys: p.keys, up: Object.keys(p.said).map(Number) })) }))));

put('data/roots.json', JSON.stringify({ source: 'GenRank.com', week, roots: Object.fromEntries(questions.filter((q) => q.root).map((q) => [q.slug, { line: rootLine(q.root), ...q.root, link: `${GR}/q/${q.slug}` }])) }));

/* 공유 그림 */
const FONT = new URL('../assets/IBMPlexSansKR-Bold.ttf', import.meta.url).pathname;
if (!existsSync(FONT)) throw new Error('assets/IBMPlexSansKR-Bold.ttf 없음');
const FIG = `.chair{fill:#6b4a34}.suit,.legs-sit,.legs-up{fill:#20262a}.shoe{fill:#0d1012}.shirt,.tag{fill:#fff}.tie{fill:#39454d}.skin{fill:#e9c3a0}.hair{fill:#17191b}.face,.mouth{stroke:#17191b;stroke-width:1.6;fill:none}.open{display:none}`;
function og(path, big, small, up, total, root) {
  const night = !!root, held = new Set(root?.seats);
  const cells = Array.from({ length: Math.min(total, 24) }, (_, i) => {
    const on = root ? held.has(i) : i < up, x = 52 + (i % 12) * 92, y = 352 + Math.floor(i / 12) * 126;
    const f = figure('ai', i * 5, on && root ? root.thing : '').replace(/<svg[^>]*>|<\/svg>/g, '').replace(on ? /<g class="legs-sit">.*?<\/g>/ : /<g class="legs-up">.*?<\/g>/, '').replace('<g class="body">', `<g class="body" transform="translate(0 ${on ? -15 : 0})">`);
    return `<g transform="translate(${x} ${y}) scale(1.38)" opacity="${on ? 1 : 0.4}">${f}</g>`;
  }).join('');
  const size = Math.min(92, Math.floor(1080 / Math.max(1, [...big].reduce((n, c) => n + (/[가-힣]/.test(c) ? 0.92 : 0.56), 0))));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><style>${FIG}${night ? '.suit,.legs-sit,.legs-up{fill:#33423b}.chair{fill:#3b2d24}.skin{fill:#a98c74}.shirt,.tag{fill:#8d958f}' : ''}text{font-family:"IBM Plex Sans KR";font-weight:700}.t{fill:${night ? '#fffefa' : '#1d2421'}}</style><path fill="${night ? '#16211d' : '#e6ece2'}" d="M0 0h1200v630H0z"/><path fill="${night ? '#2c3934' : '#5d8472'}" d="M0 310h1200v10H0z"/><path fill="${night ? '#16211d' : '#8fb3a2'}" d="M0 320h1200v310H0z"/><text class="t" x="60" y="150" font-size="${size}">${esc(big)}</text><text class="t" x="60" y="232" font-size="${Math.min(44, Math.floor(1600 / small.length))}">${esc(small)}</text><text class="t" x="60" y="286" font-size="26">출처: GenRank.com · ${day(week)} 주까지 4주</text>${cells}</svg>`;
  put(path, new Resvg(svg, { font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: 'IBM Plex Sans KR' } }).render().asPng());
}

const shell = ({ path, title, desc, image, body, script = '', ld, hide = false }) => `<!doctype html><html lang="ko" data-base="${BASE}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${hide ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${BASE}${path}">`}<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}${BASE}${image}"><meta property="og:url" content="${SITE}${BASE}${path}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#e6ece2"><link rel="icon" href="${BASE}icon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@500;600;700&display=swap" media="print" onload="this.media='all'"><link rel="stylesheet" href="${BASE}style.css">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head><body>${body}<footer><div class="wrap"><nav><a href="${BASE}">내 답 세어 보기</a><a href="${BASE}q/">질문 ${questions.length}개</a><a href="${BASE}found/">찾은 것</a></nav><p>실제 지원자가 아니라 AI의 답이에요. 많이 나왔다고 좋거나 나쁜 답은 아니에요.</p><p>인물 질문에 섞인 회사 이름은 빼고, 다르게 적은 같은 이름은 합쳤어요.</p><p>출처: <a href="${GR}">GenRank.com</a> · ${day(week)} 주 측정</p></div></footer>${script}</body></html>`;

// 숫자가 있는 줄마다 그 질문의 원본과 측정 주를 붙인다. 질문은 세지 않은 차례(questions.mjs) 그대로 둔다.
const origin = (q) => `<small>${day(q.from)}~${day(q.week)} 주 · <a href="${GR}/q/${q.slug}">GenRank.com 원본</a></small>`;
const door = (q) => `<li><a href="${BASE}q/${q.slug}/">${q.root ? object(q.root.thing) : `<span class="object">${chair()}</span>`}<span><b>${esc(q.text)}</b>${q.root ? rootFull(q.root) : `앞사람 ${q.answers.length}명이 이름 ${q.people.length}개를 말했어요. 그중 ${q.people.filter((p) => p.count === 1).length}개는 한 번뿐이에요.`}</span></a>${origin(q)}</li>`;
// 다른 대기실: 꺼낸 것이 저마다 다른 질문을 하나씩
const rooms = (q) => { const seen = new Set([q.root?.thing]), list = questions.filter((x) => x.root && !seen.has(x.root.thing) && seen.add(x.root.thing)); return list.length ? `<section class="room"><div class="wrap"><h2>다른 대기실</h2><ul class="rooms">${list.map(door).join('')}</ul></div></section>` : ''; };

// 이름(p)이 없으면 질문의 대기실, 있으면 그 이름을 말한 의자가 이미 일어나 있다.
function app(q, p, path, tail = '') {
  const t = T[q.topic], name = p?.name ?? '', n = q.answers.length, home = path === '', saw = q.root ? rootFull(q.root) : '';
  const boot = { home, topics, topic: q.topic, q: q.slug, name, week, first: FIRST };
  const title = home ? '앞사람도 그 말 했어요 | 내 면접 답, AI는 몇 번 말했을까' : p ? `${t.ask} ‘${name}’, AI 답 ${n}개 중 ${p.count}개 | 앞사람도 그 말 했어요` : `${q.text} | 앞사람도 그 말 했어요`;
  const top = p ? Object.entries(p.words).slice(0, 3).map(([w]) => w).join(', ') : '', [a] = q.people;
  const desc = home ? `면접 앞사람 24명은 모두 AI예요. ${saw} 이제 내 차례, 겪은 일로 답을 만들어요.` : p ? `“${q.text}”에 AI 6곳이 4주 동안 한 답 ${n}개 중 ${p.count}개가 ${eul(name)} 말했어요.${top ? ` 이유로는 ${top} 이야기가 나왔어요.` : ''}` : `${saw || `AI 답 ${n}개 중 ${a.count}개가 ${eul(a.name)} 말했어요.`} 면접에서 ‘${t.ask}’ 준비할 때 먼저 들어 보세요. 출처: GenRank.com`;
  const body = `<main><div class="wrap"><p class="back" id="back" hidden></p><header class="sign">${p ? `<p>앞사람도 그 말 했어요</p><h1>${esc(name)}</h1><p id="qtext">${esc(q.text)}</p>` : `<p>앞사람도 그 말 했어요</p>${home ? '<p class="use">면접에서 말할 인물, 책, 영화.<br>AI가 먼저 한 말인지 들어 보세요.</p>' : ''}<h1 id="qtext">${esc(q.text)}</h1>`}</header></div>
<section class="hall" id="hall" aria-label="면접 대기실"><div class="wrap"><p class="cap">앞사람 ${n}명은 모두 AI예요 <small>AI 6곳에 4주 물은 답</small></p><div id="seats">${scene(q, p)}</div></div><div class="mine"><div class="bubble" id="bubble" aria-live="polite">${p ? verdict(q, name, p) : ''}</div><div class="next"><a class="you" id="you" href="${BASE}to/${q.topic}/#me" aria-label="빈 의자에 바로 앉아 보기">${chair()}<span>앉아 보기</span></a><button class="listen" id="listen">앞사람 답 듣기</button><button class="text" id="again" hidden>다시</button></div></div></section>
<div class="wrap"><p class="src" id="src">${source(q, p)}</p><p class="msg" id="msg" role="status" hidden></p></div>
<section class="room" id="root"${q.root ? '' : ' hidden'}><div class="wrap" id="rootIn">${rootBox(q)}</div></section>
<section class="room" id="turn"><div class="wrap"><h2>내 차례예요</h2>
<div class="tabs" role="group" aria-label="면접 질문">${topics.map((x) => `<button data-topic="${x.key}" aria-pressed="${x.key === q.topic}">${x.noun}</button>`).join('')}</div>
<form class="ask" id="ask"><label for="name" id="nameLabel">${t.ask}</label><input id="name" list="names" autocomplete="off" enterkeyhint="go" maxlength="40" placeholder="내가 말할 이름" value="${esc(name)}"><datalist id="names"></datalist><button>확인</button></form>
<div class="verdict" id="verdict" aria-live="polite">${p ? `${verdict(q, name, p)}<p class="src">${source(q, p)}</p>` : ''}</div><div class="also" id="also"></div>
<div id="say"${p ? '' : ' hidden'}><label class="q" for="why">왜 <span id="whyName">${esc(name)}</span>인가요?</label><div class="acts first"><button class="go" id="mic" aria-pressed="false" hidden>30초 말하기</button><button id="sample">AI 답 넣어 보기</button></div><textarea id="why" maxlength="600" placeholder="여기에 적어도 돼요"></textarea><div class="paper" id="paper" hidden></div><p class="score" id="score" aria-live="polite" hidden></p><div id="heard">${heard(p, q)}</div>
<div id="follow" hidden><div class="step"><label class="q" for="p1" id="f1"></label><input class="line" id="p1" maxlength="120" placeholder="언제, 어디서, 누구와"></div><div class="step" hidden><label class="q" for="p2" id="f2"></label><input class="line" id="p2" maxlength="120"></div><div class="step" hidden><label class="q" for="p3">지금은 무엇이 달라졌나요?</label><input class="line" id="p3" maxlength="120"></div></div>
<div id="made" hidden><h2 id="madeHead">이제 내 답이에요</h2><div class="paper" id="madeText"></div><p class="score" id="cut" hidden></p><div class="roots">${chair()}<p>나는 이렇게 처음 만났어요<b id="mineRoot"></b></p></div><p class="src" id="madeSec"></p><div class="acts"><button id="card">그림으로 저장</button></div><div class="later"><h2>면접 전에 다시 오세요</h2><p id="later"></p><label class="q" for="date">면접이 언제예요?</label><div class="when"><input class="line" type="date" id="date"><button id="ics">전날 밤 알림</button></div><p id="left" aria-live="polite"></p><p class="src" id="dateMsg" hidden>면접 날을 먼저 골라 주세요.</p></div><div class="one" id="one" hidden>${chair()}<p>AI 24개 옆, <b>사람 자리</b>가 비어 있어요.</p><button class="listen" id="send">이 질문, 한 사람에게만 물어보기</button><p class="src" id="sendMsg" aria-live="polite">받는 사람은 한 줄만 적어요. 답은 빈 의자에 앉아요.</p><a class="self" id="self" href="${BASE}to/${q.topic}/#me">내가 먼저 앉아 보기</a></div></div></div>
<p class="src" id="priv">적은 답은 이 기기에만 저장돼요. <button class="text" id="wipe" hidden>모두 지우기</button><span id="micNote" hidden><br>말하기는 브라우저 회사의 음성 인식을 거쳐요.</span></p></div></section>${tail}${p ? '' : rooms(q)}</main>`;
  const image = home ? 'og/home.png' : p ? `og/${encodeURIComponent(p.slug)}.png` : `og/q-${q.slug}.png`;
  if (p) og(`og/${p.slug}.png`, name, `AI 답 ${n}개 중 ${p.count}개가 먼저 말했어요`, p.count, n);
  else og(home ? 'og/home.png' : `og/q-${q.slug}.png`, home ? '앞사람도 그 말 했어요' : q.text, q.root ? rootFull(q.root).replace(/\.$/, '') : `AI 답 ${n}개 중 ${a.count}개가 ‘${a.name}’`, a.count, n, q.root);
  put(home ? 'index.html' : p ? `a/${p.slug}/index.html` : `${path}index.html`, shell({ path, title, desc, image, body, script: `<script type="application/json" id="boot">${JSON.stringify(boot).replace(/</g, '\\u003c')}</script><script type="module" src="${BASE}app.js"></script>`, ld: home ? { '@context': 'https://schema.org', '@type': 'WebApplication', name: '앞사람도 그 말 했어요', applicationCategory: 'EducationalApplication', operatingSystem: 'Web', inLanguage: 'ko', description: desc, url: `${SITE}${BASE}`, offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } } : undefined }));
}

app(questions.find((q) => q.slug === FIRST.person) ?? questions[0], null, '');
for (const [slug, { q, p }] of pages) app(q, p, `a/${encodeURIComponent(slug)}/`);

const nameLink = (p) => (p.page ? `<a href="${BASE}a/${encodeURIComponent(p.slug)}/">${esc(p.name)}</a>` : `<a href="${GR}/e/${encodeURIComponent(p.slug)}">${esc(p.name)}</a>`);
for (const q of questions) {
  const now = q.answers.map((x, i) => (x.week === q.week ? i : -1)), fresh = q.people.filter((p) => Object.keys(p.said).every((i) => now.includes(+i)));
  const names = (list) => `<p class="names">${list.map(nameLink).join(' ')}</p>`;
  app(q, null, `q/${q.slug}/`, `<section class="room"><div class="wrap"><h2>앞사람들이 말한 이름</h2><p>많이 나온 이름을 가나다 차례로 적었어요.</p>${names(q.people.slice(0, 20).sort((a, b) => a.name.localeCompare(b.name, 'ko')))}${fresh.length ? `<h2 class="sub">${day(q.week)} 주에 처음 나온 이름</h2>${names(fresh.slice(0, 12))}` : ''}<p class="src">${source(q)}</p></div></section>`);
}
og('og/questions.png', '면접에서 묻는 세 가지', '인물, 책, 영화', 24, 24);
put('q/index.html', shell({ path: 'q/', title: '인물, 책, 영화 질문별로 보기 | 앞사람도 그 말 했어요', desc: `면접에서 자주 묻는 인물, 책, 영화. GenRank.com 질문 ${questions.length}개의 대기실에서 AI가 먼저 한 답을 들어 보세요.`, image: 'og/questions.png', body: `<main><div class="wrap"><header class="sign"><h1>면접관이 묻는<br>세 가지</h1></header></div>${topics.map((t) => `<section class="room"><div class="wrap"><h2>${t.ask}</h2><ul class="rooms">${questions.filter((q) => q.topic === t.key).map(door).join('')}</ul></div></section>`).join('')}</main>` }));

/* 스물다섯 번째 의자: 받는 사람 쪽(to/)과 답이 앉는 쪽(seat/). 답은 주소의 # 뒤에만 있다. */
function ogSeat(path, big, small, lit) {
  const crowd = Array.from({ length: 24 }, (_, i) => `<g transform="translate(${46 + (i % 12) * 52} ${330 + Math.floor(i / 12) * 100}) scale(.86)" opacity="${lit ? 0.3 : 0.75}">${figure('ai', i * 5).replace(/<svg[^>]*>|<\/svg>/g, '').replace(/<g class="legs-up">.*?<\/g>/, '')}</g>`).join('');
  put(path, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf8c" stop-opacity=".75"/><stop offset="1" stop-color="#ffdf8c" stop-opacity=".12"/></linearGradient></defs><style>${FIG}.coat{fill:#f6b81a}.fold{stroke:#c48d00;stroke-width:1;fill:none}.btn{fill:#8a6200}text{font-family:"IBM Plex Sans KR";font-weight:700;fill:#fffefa}</style><path fill="#16211d" d="M0 0h1200v630H0z"/><path fill="#0f1714" d="M0 540h1200v90H0z"/><path fill="url(#g)" d="M925 0h70l165 585H760z"/><ellipse cx="960" cy="585" rx="200" ry="26" fill="#ffdf8c" opacity=".5"/><g transform="translate(850 262) scale(3.9)">${chair().replace(/<svg[^>]*>|<\/svg>/g, '')}</g>${crowd}<text x="60" y="140" font-size="76">${esc(big)}</text><text x="60" y="215" font-size="40">${esc(small)}</text></svg>`, { font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: 'IBM Plex Sans KR' } }).render().asPng());
}
for (const t of topics) {
  ogSeat(`og/to-${t.key}.png`, t.ask, '한 줄만 적어 주세요', true);
  put(`to/${t.key}/index.html`, shell({ path: `to/${t.key}/`, hide: true, title: `${t.ask} 한 줄만 적어 주세요`, desc: '빈 의자 하나가 기다리고 있어요. 적은 말은 물어본 사람에게만 가요.', image: `og/to-${t.key}.png`, body: `<main class="to"><div class="wrap"><header class="sign"><h1>${t.ask}</h1><p id="lead">한 줄만 적어 주세요</p></header>${chair()}<form id="form" data-topic="${t.key}"><label for="line" class="q">떠오르는 대로, 이유도 짧게</label><textarea id="line" rows="2" maxlength="${MAX}" enterkeyhint="send" placeholder="${{ person: '그 사람, 그리고 짧은 이유', book: '책 이름, 그리고 짧은 이유', film: '영화 이름, 그리고 짧은 이유' }[t.key]}"></textarea><p class="msg" id="msg" role="status" hidden></p><button class="listen" id="done">돌려보내기</button></form><div id="copy" hidden><label for="url" class="q">이 주소를 물어본 사람에게 보내 주세요</label><input class="line" id="url" readonly></div><p class="src" id="priv">이름이나 전화번호는 적지 마세요. 적은 말은 보내는 주소에만 담기고, 저희에게는 오지 않아요.</p></div></main>`, script: `<script type="module" src="${BASE}to.js"></script>` }));
}
ogSeat('og/seat.png', '스물다섯 번째 의자', 'AI 24개 옆, 사람 자리 하나', true);
put('seat/index.html', shell({ path: 'seat/', title: '스물다섯 번째 의자 | 앞사람도 그 말 했어요', desc: 'AI 답 24개 옆에 사람 자리가 하나 있어요. 한 사람의 답이 AI 24개에 없으면 그 의자에만 불이 켜져요.', image: 'og/seat.png', body: `<main class="stage" id="stage" data-state="wait"><p class="who" id="who">스물다섯 번째 의자</p><div class="crowd" id="crowd" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<span class="seat">${figure('ai', i * 5)}</span>`).join('')}</div><div class="spot" aria-hidden="true"><i class="lamp"></i><i class="cone"></i><i class="pool"></i><span class="seat one" id="one">${chair()}</span></div><div class="told"><p class="line-said" id="said"></p><h1 id="result" aria-live="polite"></h1><p class="from" id="from"></p><div class="acts" id="acts"><button id="again" hidden>다시 보기</button></div></div></main>`, script: `<script type="application/json" id="boot">${JSON.stringify({ topics, week }).replace(/</g, '\\u003c')}</script><script type="module" src="${BASE}seat.js"></script>` }));

/* 찾은 것: 모든 수는 여기서 센다 */
const total = questions.reduce((n, q) => n + q.answers.length, 0);
const names = questions.reduce((n, q) => n + q.people.length, 0), once = questions.reduce((n, q) => n + q.people.filter((p) => p.count === 1).length, 0);
const full = questions.flatMap((q) => q.people.filter((p) => p.count === q.answers.length).map((p) => ({ q, p })));
const why = [...pages.values()].filter((x) => x.p.count >= 12).map((x) => ({ ...x, w: Object.entries(x.p.words)[0] })).filter((x) => x.w).sort((a, b) => b.w[1] / b.p.count - a.w[1] / a.p.count).slice(0, 8).sort((a, b) => a.p.name.localeCompare(b.p.name, 'ko'));
const facts = { week, total, names, once, full: full.map((x) => `${x.p.name} ${x.p.count}/${x.q.answers.length}`), why: why.map((x) => `${x.p.name}: ${x.w[0]} ${x.w[1]}/${x.p.count}`) };
put('data/facts.json', JSON.stringify(facts, null, 1));
og('og/found.png', `이름 ${names}개 중 ${once}개는 한 번뿐`, `AI 답 ${total}개를 모아 세었어요`, 24, 24);
put('found/index.html', shell({ path: 'found/', title: `AI 답 ${total}개를 세어 찾은 것 | 앞사람도 그 말 했어요`, desc: `인물, 책, 영화 질문 ${questions.length}개의 AI 답 ${total}개를 세었습니다. 빠짐없이 나온 이름은 ${full.length}개, 한 번만 나온 이름은 ${once}개입니다.`, image: 'og/found.png', body: `<main><div class="wrap"><header class="sign"><h1>AI 답 ${total}개를<br>세어 봤어요</h1></header></div>${questions.some((q) => q.root) ? `<section class="room"><div class="wrap"><h2>앞사람들이 꺼낸 것</h2><ul class="rooms">${questions.filter((q) => q.root).map(door).join('')}</ul><p class="src">세는 법은 질문마다 있어요</p></div></section>` : ''}<section class="room"><div class="wrap"><h2>모두가 같은 이름을 말한 질문</h2><ul class="told-list">${questions.map((q) => [q, full.filter((x) => x.q === q).map((x) => x.p).sort((a, b) => a.name.localeCompare(b.name, 'ko'))]).filter(([, l]) => l.length).map(([q, l]) => `<li><p>“${esc(q.text)}”<br>앞사람 ${q.answers.length}명의 답에 모두 ${l.map(nameLink).join(', ')}${ends(l.at(-1).name) ? '이' : '가'} 있어요.</p>${origin(q)}</li>`).join('')}</ul></div></section><section class="room"><div class="wrap"><h2>이름 ${names}개 중 ${once}개는 딱 한 번</h2><p>4주 동안 한 번만 나온 이름의 수예요. 질문마다 따로 세어 더했어요. <a href="${BASE}q/">질문 ${questions.length}개와 저마다의 원본 보기</a></p><p class="src">${day(week)} 주까지 4주 · 출처: <a href="${GR}">GenRank.com</a></p></div></section><section class="room"><div class="wrap"><h2>이유도 되풀이돼요</h2><p>많이 겹친 여덟을 골라 가나다 차례로 적었어요.</p><ul class="told-list">${why.map(({ q, p, w }) => `<li><p>${nameLink(p)}${ends(p.name) ? '을' : '를'} 말한 답 ${p.count}개 중 ${w[1]}개에 ‘${esc(w[0])}’${ends(w[0]) ? '이' : '가'} 함께 나와요.</p>${origin(q)}</li>`).join('')}</ul></div></section></main>` }));

for (const f of ['style.css', 'app.js', 'words.mjs', 'view.mjs', 'seat.mjs', 'seat.js', 'to.js']) cpSync(new URL(`../src/${f}`, import.meta.url), new URL(f, out));
put('icon.svg', figure('me', 1).replace('viewBox="0 0 56 84"', 'xmlns="http://www.w3.org/2000/svg" viewBox="8 0 40 44"').replace(/<g class="(chair|legs-sit|legs-up)">.*?<\/g>/g, '').replace('<g class="body">', '<style>.suit{fill:#f6b81a}.shirt,.tag{fill:#fff}.skin{fill:#e9c3a0}.hair{fill:#17191b}.face,.mouth{stroke:#17191b;stroke-width:1.6}.open{display:none}</style><g class="body">'));
const urls = ['', 'q/', 'found/', 'seat/', ...questions.map((q) => `q/${q.slug}/`), ...[...pages.keys()].map((s) => `a/${encodeURIComponent(s)}/`)];
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${BASE}${u}</loc><lastmod>${week}</lastmod></url>`).join('')}</urlset>`);
put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}${BASE}sitemap.xml\n`);
put('.nojekyll', '');
console.log(JSON.stringify(facts, null, 1), '쪽', urls.length);

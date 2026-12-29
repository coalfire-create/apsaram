import { judge, unpack } from './seat.mjs';
import { GR, chair, day, ends, esc, figure } from './view.mjs';
const $ = (id) => document.getElementById(id), BASE = document.documentElement.dataset.base;
const boot = JSON.parse($('boot').textContent), stage = $('stage');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
let run = 0;

async function load(topic) {
  const r = await fetch(`${BASE}data/seat-${topic}.json?v=${boot.week}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
const acts = (html) => { $('acts').innerHTML = html; };
async function play() {
  const my = ++run, got = unpack(location.hash), me = got?.kind === 'm';
  stage.dataset.state = 'wait'; $('one').innerHTML = chair(); $('result').textContent = $('from').textContent = $('said').textContent = ''; acts('');
  if (got?.broken) {
    stage.dataset.state = 'gone'; $('who').textContent = '스물다섯 번째 의자';
    $('result').textContent = '주소가 잘렸어요'; $('from').textContent = '보낸 사람에게 주소를 한 번 더 받아 주세요.'; acts(`<a class="lit" href="${BASE}seat/">빈 의자 보기</a>`); return;
  }
  if (!got) { // 아직 아무도 안 앉았다
    $('who').textContent = '스물다섯 번째 의자'; $('result').textContent = '앞사람 24명은 모두 AI예요. 이 자리만 비어 있어요.';
    acts(boot.topics.map((t, i) => `<a${i ? '' : ' class="lit"'} href="${BASE}to/${t.key}/#me">${esc(t.ask)}</a>`).join('')); return;
  }
  const { topic, line } = got, t = boot.topics.find((x) => x.key === topic);
  const from = me ? '내가 앉아 본 자리예요' : '한 사람이 보낸 답이에요';
  $('who').innerHTML = `${from}<br>${esc(t.ask)}`; { const [, a, b] = /^(.{1,24}?[.!?…,]) (.+)$/u.exec(line) ?? [, line, '']; $('said').innerHTML = `“${esc(a)}${b ? ` <span>${esc(b)}”</span>` : '”'}`; $('said').classList.toggle('long', !b && line.length > 24); }
  let list; const slow = setTimeout(() => { if (my === run) $('result').textContent = 'AI 답을 가져오는 중이에요'; }, 2500);
  try { [list] = await Promise.all([load(topic), wait(1100)]); } catch {
    if (my !== run) return;
    $('result').textContent = 'AI 답을 못 가져왔어요'; acts('<button class="lit" id="retry">다시 하기</button>'); $('retry').onclick = play; return;
  } finally { clearTimeout(slow); }
  if (my !== run) return;
  const { state, q, p } = judge(line, list), n = q.answers.length;
  $('crowd').innerHTML = q.answers.map((_, i) => `<span class="seat" style="--d:${i * 26}ms">${figure('ai', i * 5)}</span>`).join('');
  $('one').innerHTML = figure('me', 1); void stage.offsetWidth; stage.dataset.state = 'look';
  const seats = [...$('crowd').children], src = `“${esc(q.text)}”에 AI 6곳이 4주 동안 한 답 ${n}개<br>출처: <a href="${GR}/q/${q.slug}">GenRank.com</a> · ${day(q.week)} 주`;
  $('result').textContent = '';
  if (state === 'same') {
    for (const i of p.up) seats[i].classList.add('up');
    await wait(1300); if (my !== run) return;
    stage.dataset.state = 'same'; $('result').textContent = `AI 답 ${n}개 중 ${p.up.length}개도 ‘${p.name}’${ends(p.name) ? '이에요' : '예요'}`;
  } else if (state === 'alone') {
    await wait(1300); if (my !== run) return;
    stage.dataset.state = 'dark'; await wait(1250); if (my !== run) return;
    stage.dataset.state = 'lit'; await wait(500); if (my !== run) return;
    $('result').textContent = `AI 답 ${n}개에 없는 답이에요`;
  } else {
    await wait(900); if (my !== run) return;
    stage.dataset.state = 'same'; $('result').textContent = state === 'unsure' ? '아직 못 골랐대요. 천천히요.' : '회사나 단체예요. 사람은 누구예요?';
  }
  $('from').innerHTML = src;
  acts(`<a class="lit" href="${BASE}">내 면접 답 만들기</a><button id="again">다시 보기</button>`);
  $('again').onclick = play;
}
addEventListener('hashchange', play);
play();

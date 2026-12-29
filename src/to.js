import { MAX, pack, tidy, wrong } from './seat.mjs';
const $ = (id) => document.getElementById(id), BASE = document.documentElement.dataset.base;
const topic = $('form').dataset.topic, me = location.hash === '#me';
if (me) { $('done').textContent = '앉아 보기'; $('lead').textContent = '내가 먼저 앉아 보기'; $('priv').textContent = '적은 말은 이 화면의 주소에만 담기고, 저희에게는 오지 않아요.'; }
const say = (t) => { $('msg').hidden = !t; $('msg').textContent = t; };
$('line').oninput = () => { say(''); $('copy').hidden = true; };
$('line').onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); } };
$('form').onsubmit = async (e) => {
  e.preventDefault();
  const line = tidy($('line').value), no = wrong(line);
  if (no) { say(no); $('line').focus(); return; }
  const url = `${location.origin}${BASE}seat/#${pack(me ? 'm' : 'r', topic, line)}`;
  if (me) { location.href = url; return; }
  const show = () => { $('copy').hidden = false; $('url').value = url; };
  try {
    if (navigator.share) { await navigator.share({ text: '내 답이야. 눌러서 앉혀 줘.', url }); say('보냈어요. 이제 닫아도 돼요.'); }
    else { await navigator.clipboard.writeText(url); show(); say('주소를 복사했어요. 물어본 사람에게 붙여 넣어 주세요.'); }
  } catch (err) { if (err.name !== 'AbortError') { show(); $('url').select(); } }
};
$('url').onfocus = () => $('url').select();
$('line').maxLength = MAX;

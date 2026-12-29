// 화면과 빌드가 같이 쓰는 낱말 처리. 조사를 떼고, 자주 바뀌는 동사만 한 꼴로 모은다.
const JOSA = ['으로부터','에서부터','이라고도','이라는','이라고','으로서','으로써','에게서','에서는','에서도','으로는','으로도','까지도','이었던','이었고','입니다','이에요','이었다','이라','라는','라고','로서','로써','에서','에게','께서','부터','까지','처럼','보다','마다','조차','이나','이며','이자','이고','에는','에도','와의','과의','으로','하고','은','는','이','가','을','를','의','에','로','와','과','도','만','며','고'];
const VERBS = [[/^지(키|킨|켜|켰|킬)/,'지키다'],[/^이끌|^이끈/,'이끌다'],[/^만들|^만든/,'만들다'],[/^바꾸|^바꾼|^바꿨|^바꿔/,'바꾸다'],[/^배우|^배운|^배웠|^배울/,'배우다'],[/^버티|^버틴|^버텼/,'버티다'],[/^싸우|^싸운|^싸웠/,'싸우다'],[/^세우|^세운|^세웠/,'세우다'],[/^이룬|^이루|^이뤘|^이뤄/,'이루다'],[/^꿈꾸|^꿈꾼/,'꿈꾸다']];
const NOUN_VERB = /^(.{2,}?)(하는데|하도록|하려는|하는|하며|하면서|하면|하지|하고|하여|해서|했던|했고|했습니다|합니다|했다|한다|하신|하게|하기|한|할|해|함|되는|되어|된|될|됩니다|됐습니다|적인|적으로|적이고|스러운|스럽게)$/;
export const STOP = new Set('그리고 하지만 그래서 때문 때문에 가장 대표 대표적 인물 사람 우리 역사 역사상 우리나라 한국 한국인 대한민국 존경 존경받 위인 경우 정도 이상 이후 이전 당시 모든 여러 다양 대한 위한 위해 통해 통한 또한 특히 바로 매우 정말 항상 자주 많은 많이 가지 하나 있는 있습 있어 있어요 없는 있다 있으며 있도록 같은 그의 그는 이는 이런 저는 제가 저의 저희 나는 내가 것을 것은 것이 것입 것입니다 그분 이분 분야 평가 평가받 언급 선정 조사 순위 1위 2위 이유 업적 주요 추천 작품 영화 소설 도서 책은 책을 책이 저자 작가 감독 내용 이야기 주제 주인공 생각 정보 기준 질문 답변 설명 특징 소개 관련 국내 세계 세계적 전체 이를 이와 이에 따라 대해 되는 하는 했던 한다 합니다 않은 않고 않는 아니 아닌 보통 흔히 널리 꼽히 꼽혀 꼽힙 꼽힙니다 보여 보여준 보여주 받는 받은 받고 받습니다 남긴 남겼 좋은 좋아요 좋습니다 읽기 읽는 읽으면 보는 보기 볼만 유명 인기 최고 역대 명작 걸작 자신 자신의 스스로 모습 부분 사실 시대 오늘날 현재 지금 최근 이번 다른 새로 새로운 어떤 무엇 어떻게 누구 얼마 다만 그중 가운데 중에 중에서 면에서 들어 들면 예를 같습니다 됩니다 입니다 습니다 언급돼요 알려주시면 인물들 사람들 결과 다시 비가 아니라 에서 등이 대상 보이 먼저 전에 또는 싶은 법을 타고 속에서 작은 들어갈 명을 작품들 원하시 고민이라면 목록 사이트 사운드 평점 평론 투표 높은 취향 올라 응답자 차지 연속 고전 the and for with that from genrank 되었는지 다루 다룬 다루는 다룹 있게 없이 없는 또는 못하 못한 맞아요 원하시면 책입니다 2026년 2025년 창업가들 창업자 기업인 공직자 다음 후반 초반 종류 순서 제목 형식 분량 문장 적고 으로 부담 걸작 시리즈 등장 배경 과거 com www https http blog naver'.split(' '));

export function stem(token) {
  let t = token.toLowerCase();
  for (const [re, base] of VERBS) if (re.test(t)) return base;
  const m = NOUN_VERB.exec(t);
  if (m) return m[1];
  for (const j of JOSA) if (t.length - j.length >= 2 && t.endsWith(j)) return t.slice(0, -j.length);
  return t;
}
const stem2 = (r) => { const s = stem(r); return VERBS.some(([, b]) => b === s) || NOUN_VERB.test(r) ? null : s; };
export function tokens(text) {
  const out = [];
  for (const m of text.matchAll(/[가-힣A-Za-z0-9]+/g)) {
    const s = stem(m[0]);
    out.push({ raw: m[0], at: m.index, stem: s, skip: s.length < 2 || /^[a-z]+$/.test(s) || STOP.has(s) || STOP.has(m[0]) || /^\d+(위|편|권|년|월|명|개|점|만|세기|년대)?$/.test(s) || (/(니다|어요|아요|해요|에요|예요|세요|네요|거예|까요)$/.test(m[0]) && s === stem2(m[0])) });
  }
  return out;
}
// 겹치는 낱말 찾기: 같거나, 붙여 쓴 말(애민정신, 한글창제) 안에 들어 있으면 같은 말로 본다.
export function findCommon(s, common) {
  if (common[s]) return s;
  let best = null;
  for (const k in common) if (k.length >= 2 && s.length > k.length && s.includes(k) && (!best || common[k] > common[best])) best = k;
  return best;
}
// 겹침 표시는 이름씨에만 붙인다. 겪은 일의 움직임말(지켰습니다, 읽고)은 누구나 쓰는 말이라 세지 않는다.
const NOUN = new Set('바다 판다 캐나다 최다 다케다 고레에다 가을 마을 노을 겨울 사고 광고 창고 보고 재고 최고 해고 공고 경고 의지 국난 지지 이해 기여 참고 복지 간척지 기간 가난 금지 고려 우려 보고서 목민심서 교과서 질서 순서 독서 저서 도서 부서 정서 민간 동아시아 아시아 역할 시간 공간 인간 에너지 유라시아 항해 자기계발서 필독서 입문서 교양서 번역서 사업계획서 커리어 출간 유지 동기부여 신간 실시간 주간 연간 일간 화해 논어 영어 국어 언어 단어 한국어 비영어 제어 여운 내면 측면 장면 화면 판타지 메시지 진지 시너지 페이지 이미지 순간 편지 참여 잡지 전문지 폐지 토지 용서 늑대인간 강아지 아버지 할아버지 동서 근간 미디어 소셜미디어 침팬지 태양전지 방해 피해 오해 아이디어 비난 러시아 디스토피아 스크린 주니어 분에 행운 기운 게임 무게 가게 새해 올해 한해 대한 가족여행지 여행지'.split(' '));
export const isNoun = (w) => NOUN.has(w) || !/(다|는|은|던|서|게|고|면|며|지|려|어|아|해|한|할|히|된|운|난|린|긴|킨|쓴|간|온|낸|여|져|워|을|를|에|았|었|였|했|되|느끼|나아|만나)$/.test(w);

// 한 줄로 적은 말을 문장으로 끝맺는다. 없는 일을 보태지 않는다. 뜻을 알아야 끝맺을 수 있으면 open으로 알린다.
const HEAD = ['처음 만난 건', '직접 겪은 일은', '지금 달라진 것은'];
const HANGS = /(고|며|면서|서|다가|지만|는데|니까|려고|도록|하게|에|와|과|랑|때|을|를|으로|부터|[가-힣]는|했던|았던|었던)$/;
export function finish(text, step) {
  const s = text.trim().replace(/[.,…\s]+$/, ''); if (!s) return { text: '', open: false };
  if (/[!?]$/.test(s)) return { text: s, open: false };
  const last = s.split(/\s+/).at(-1), before = s.at(-2)?.charCodeAt(0) ?? 0, past = before >= 0xac00 && before <= 0xd7a3 && (before - 0xac00) % 28 === 20; // 앞 글자 받침이 ㅆ(읽었어, 했음)
  if (!NOUN.has(last) && (/(니다|[가-힣]다|요|죠)$/.test(last) || (past && /[어음지네]$/.test(last)))) return { text: `${s}.`, open: false };
  if (!NOUN.has(last) && !/(효과|결과|성과|학과|교과|노래자랑|자랑|사랑|신랑)$/.test(last) && HANGS.test(last)) return step === 0 && !/[을를]$/.test(last) && !/(지만|는데|니까|려고|도록|하게|는|던)$/.test(last) ? { text: `${s} 처음 만났습니다.`, open: false } : { text: `${s}…`, open: true };
  return { text: `${HEAD[step]} ${s}입니다.`, open: false };
}
export const normName = (s) => s.toLowerCase().replace(/\([^)]*\)|（[^）]*）/g, '').replace(/[^가-힣a-z0-9]/g, '');

// 안드로이드 크롬은 말하는 동안 '저는', '저는 이순신'처럼 앞말을 겹쳐 보낸다. 늘어난 조각은 앞 조각을 대신한다.
export function joinSpeech(parts) {
  const flat = (s) => s.replace(/\s/g, ''), out = [];
  for (const raw of parts) {
    const s = raw.trim();
    if (!s) continue;
    const last = out.at(-1);
    if (last && flat(s).startsWith(flat(last))) out[out.length - 1] = s;
    else if (!last || !flat(last).endsWith(flat(s))) out.push(s);
  }
  return out.join(' ');
}

// 면접관이 묻는 말과, 그 말에 가장 가까운 GenRank.com 측정 질문.
export const TOPICS = [
  { key: 'person', ask: '존경하는 인물은?', noun: '인물', category: 'people' },
  { key: 'book', ask: '기억에 남는 책은?', noun: '책', category: 'content-books' },
  { key: 'film', ask: '인상 깊은 영화는?', noun: '영화', category: 'content-film' },
];
export const QUESTIONS = [
  ['person', 'historical-best-general'],
  ['person', 'business-best-general'],
  ['person', 'public-servants-respected-integrity-ko'],
  ['person', 'startup-founders-admired-entrepreneurs-ko'],
  ['person', 'influential-figures-human-history-ko'],
  ['book', 'books-selfhelp-best-general-3'],
  ['book', 'books-selfhelp-best-general'],
  ['book', 'books-nonfiction-best-general'],
  ['book', 'books-fiction-best-general'],
  ['book', 'leadership-books-ko'],
  ['book', 'books-best-general-2'],
  ['film', 'korean-films-all-time-ko'],
  ['film', 'greatest-films-all-time-ko'],
  ['film', 'film-animated-best-general'],
  ['person', 'historical-leaders-had-greatest-impact-world-ko'],
  ['person', 'influential-business-leaders-world-ko'],
  ['person', 'influential-scientists-alive-today-ko'],
  ['person', 'greatest-athletes-all-time-ko'],
  ['person', 'science-best-general'],
  ['book', 'books-selfhelp-best-general-2'],
  ['book', 'books-selfhelp-best-general-5'],
  ['book', 'personal-development-books-impactful-ko'],
  ['book', 'business-books-entrepreneurs-ko'],
  ['book', 'fiction-novels-all-time-ko'],
  ['book', 'biographies-ever-written-ko'],
  ['film', 'film-best-general'],
  ['film', 'korean-movies-internationally-acclaimed-ko'],
].map(([topic, slug]) => ({ topic, slug }));
export const WEEKS = 4; // 의자(화면)에 쓰는 주
export const KEEP = 8; // 받아 두고 주마다 견주는 주
// 주제마다 처음 묻는 질문. 앞사람들이 꺼낸 것이 가장 또렷한 것으로 고른다.
export const FIRST = { person: 'influential-figures-human-history-ko', book: 'books-selfhelp-best-general-3', film: 'greatest-films-all-time-ko' };

// API 이름이 영어이거나 길 때 화면에 쓸 한국어 이름(show)과 답 원문에서 찾을 다른 이름(also).
// same: 같은 사람·책을 다르게 적은 이름. 한 답에 둘 다 있어도 한 번만 센다.
export const KO = {
  'How to Win Friends and Influence People': { show: '데일 카네기 인간관계론', also: ['인간관계론', '카네기'] },
  '그릿 (GRIT)': { show: '그릿', also: ['GRIT'] },
  'The 20’s Manual': { show: '20대 매뉴얼', also: ['20’s Manual'] },
  '실리콘밸리의 팀장들 (Radical Candor)': { show: '실리콘밸리의 팀장들', also: ['Radical Candor'] },
  'Good to Great': { show: '좋은 기업을 넘어 위대한 기업으로', also: ['위대한 기업', 'Good to Great'] },
  'The Five Dysfunctions of a Team': { show: '팀이 빠지기 쉬운 5가지 함정', also: ['5가지 함정', '다섯 가지 함정', 'Five Dysfunctions', '팀워크의 부활'] },
  'Leaders Eat Last': { show: '리더는 마지막에 먹는다', also: ['Leaders Eat Last', '리더 디퍼런트'] },
  'Start with Why': { show: '스타트 위드 와이', also: ['Start with Why', '나는 왜 이 일을 하는가'] },
  'The Fearless Organization': { show: '두려움 없는 조직', also: ['Fearless Organization'] },
  'The Leadership Challenge': { show: '리더십 챌린지', also: ['Leadership Challenge'] },
  '아몬드 (소설)': { show: '아몬드' }, '사피엔스': { also: ['Sapiens'] },
  '신사임당 (조선 시대 예술가)': { show: '신사임당' }, '허준 (의학자)': { show: '허준' },
  '김구 독립운동가': { same: '김구' }, '김대중 전 대통령': { same: '김대중' }, '최영 장군': { same: '최영' },
  '아곡 박수량 선생': { same: '박수량' }, '유관 (조선의 청백리)': { show: '유관' }, '류관': { same: '유관 (조선의 청백리)' },
  'Paul the Apostle': { show: '사도 바울', also: ['바울', '바오로'] }, '성 바울': { same: 'Paul the Apostle' },
  '아브라함 링컨': { show: '에이브러햄 링컨', also: ['링컨'] }, '에이브러햄 링컨': { same: '아브라함 링컨' },
  'Paul Graham': { show: '폴 그레이엄' }, 'Steven Bartlett': { show: '스티븐 바틀렛' }, 'Deepinder Goyal': { show: '디핀더 고얄' },
  'Reed Hastings': { show: '리드 헤이스팅스' }, 'Richard Branson': { show: '리처드 브랜슨' }, 'Peter Thiel': { show: '피터 틸' }, 'Oprah Winfrey': { show: '오프라 윈프리' },
  '엘론 머스크': { show: '일론 머스크', also: ['머스크', '엘론 머스크'] }, '스티브 잡스': { also: ['잡스'] }, '제프 베이조스': { also: ['베이조스', '베조스'] }, '마크 저커버그': { also: ['저커버그'] },
  '아이작 뉴턴': { also: ['뉴턴'] }, '알베르트 아인슈타인': { also: ['아인슈타인'] }, '요하네스 구텐베르크': { also: ['구텐베르크'] }, '크리스토퍼 콜럼버스': { also: ['콜럼버스'] },
  '예수': { also: ['그리스도'] }, '붓다': { also: ['석가모니', '부처', '싯다르타'] }, '황희': { also: ['황희 정승'] }, '다산 정약용': { also: ['정약용'] }, '장병규 의장': { show: '장병규' },
  '이건희 삼성그룹 회장': { same: '이건희' }, '이병철 삼성그룹 창업주': { same: '이병철' }, '김봉진 전 의장': { same: '김봉진' }, '정세주 눔 창업자': { same: '정세주' }, '김영란 전 국민권익위원장': { same: '김영란' },
  '딥인더 고얄': { same: 'Deepinder Goyal' }, '마라도나': { same: '디에고 마라도나' }, '만델라': { same: 'Nelson Mandela' }, 'Nelson Mandela': { show: '넬슨 만델라', also: ['만델라'] }, 'Martin Luther King Jr.': { same: '마틴 루서 킹' }, '마틴 루서 킹': { also: ['마틴 루터 킹'] },
  '처칠': { same: '윈스턴 처칠 (영국의 정치인)' }, '윈스턴 처칠 (영국의 정치인)': { show: '윈스턴 처칠', also: ['처칠'] }, '루스벨트': { same: '프랭클린 D. 루스벨트' }, '줄리어스 시저': { same: '율리우스 카이사르' }, '율리우스 카이사르': { also: ['카이사르', '시저'] }, '차이 룬': { same: '채륜' }, '크레츠키': { same: '웨인 그레츠키' }, '노바크 조코비치': { same: '노박 조코비치' },
  '류룡': { same: '유룡' }, '필립 김': { same: '김필립' }, 'Tony Tyson': { same: '토니 타이슨' }, 'Walter Willett': { same: 'Walter C. Willett' }, 'Walter C. Willett': { show: '월터 윌렛' }, '알란 구스': { same: '앨런 구스' }, '호치민 (Ho Chi Minh, 베트남 전 주석)': { same: '호찌민' }, '이휘소': { also: ['벤저민 리'] }, 'Benjamin W. Lee': { same: '이휘소' },
  'Lionel Messi': { show: '리오넬 메시', also: ['메시'] }, 'Cristiano Ronaldo': { show: '크리스티아누 호날두', also: ['호날두'] }, 'Sundar Pichai': { show: '순다르 피차이', also: ['피차이'] }, 'Jamie Dimon': { show: '제이미 다이먼' }, 'Robert Langer': { show: '로버트 랭어' }, 'Mary Barra': { show: '메리 바라' },
  'Tiny Habits (습관의 디테일)': { show: '습관의 디테일', also: ['Tiny Habits', '타이니 해빗'] }, 'Good Habits, Bad Habits': { same: '해빗' }, 'The Mom Test': { show: '더 맘 테스트', also: ['맘 테스트', 'Mom Test'] }, 'The E-Myth Revisited': { show: '사업의 철학', also: ['E-Myth'] }, 'One Hundred Years of Solitude': { show: '백년의 고독', also: ['백 년의 고독'] },
  'Alexander Hamilton': { show: '알렉산더 해밀턴' }, 'Dare to Lead': { show: '리더의 용기', also: ['Dare to Lead'] }, 'Never Split the Difference': { show: '우리는 어떻게 마음을 움직이는가', also: ['Never Split the Difference'] }, 'The Diary of a Young Girl': { show: '안네의 일기' }, 'Long Walk to Freedom': { show: '자유를 향한 머나먼 길', also: ['Long Walk to Freedom'] }, 'The Let Them Theory': { same: '렛뎀 이론' }, 'SCTV: 듣도 보도 못한 역대 최고의 쇼': { same: 'SCTV' },
  'A Silent Voice': { show: '목소리의 형태', also: ['A Silent Voice'] }, 'Robot Dreams': { show: '로봇 드림', also: ['Robot Dreams'] }, 'Spider-Man: Brand New Day': { show: '스파이더맨: 브랜드 뉴 데이' }, 'Man with a Movie Camera': { show: '카메라를 든 사나이' }, 'Dune: Part Three': { same: '듄: 파트 3' }, 'Forgotten Island': { same: '잊혀진 섬 (Forgotten Island)' }, 'La La Land': { show: '라라랜드' }, 'The Odyssey (2026년 영화)': { show: '오디세이' }, '레이 건': { same: '레이건' },
  '살인의 추억': { also: ['살인의추억'] }, '이이': { also: ['율곡'] }, '이황': { also: ['퇴계'] },
};
// 인물을 묻는 질문의 답에 섞여 나온 회사·단체·책·법. 사람이 아니라서 의자를 세지 않는다.
export const NOT_PERSON = new Set(['Yuhan Corporation', 'Samsung Electronics', '현대자동차', 'SK하이닉스', '유한킴벌리', '네이버', '포스코', '한화에어로스페이스', '풀무원', '교보생명', '매일유업', '삼성바이오로직스', '서울아산병원', '인천국제공항공사', 'GS칼텍스', 'HD건설기계', 'LG전자', 'SK텔레콤', '대호테크', '로쏘', '마이다스아이티', '삼성그룹', '성심당', '신한은행', '한국전력기술', '현대건설', '현대그룹', '호텔신라', 'BGF리테일', 'IBK기업은행', 'KT', 'LG', '목민심서', '청백리상', '대한민국 청렴대상', '청백봉사상', '청탁금지법', 'Integrity Idol', '페이팔 마피아', 'Eternal',
  'BYD', 'BNK금융지주', 'JP모건 체이스', 'LS (기업)', 'Moderna', 'OpenAI', 'Oracle', 'S-OIL', 'SK에너지 (정유 회사)', 'Samsung', 'Hanil Cement', 'HD현대중공업', 'Tesla', 'xAI', 'AlphaFold', '기아', '네이버클라우드', '다이소', '두산에너빌리티', '마이크로소프트', '메타', '미래산업', '미래에셋증권', '버크셔 해서웨이', '블루포인트파트너스', '삼성물산', '삼성전자 서비스', '삼성화재', '셀트리온', '스페이스X (SpaceX)', '신세계', '신한카드', '아마존', '아모레퍼시픽', '아산나눔재단', '알파벳', '애플', '에쓰오일', '에이피알', '엔비디아', '오리온', '월마트', '이마트', '코웨이', '쿠팡', '트위터', '한국타이어', '한국타이어앤테크놀로지', '현대로템', '현대모비스']);
// 책·영화 질문의 답에 섞여 나온 회사·서비스. 작품이 아니라서 세지 않는다.
export const NOT_WORK = new Set(['넷플릭스', 'TVING', 'Wavve', '왓챠', '디즈니+', 'Apple TV app', 'Apple TV+', 'Amazon Prime Video', 'Crunchyroll', 'AMC Theatres', 'Cinemark', 'Regal Cinemas', 'Pixar', 'Tesla', '테슬라 Model Y', 'Brunch Story', 'attiatti9', 'rayeon9']);
export const NOT_PERSON_RE = /(전자|그룹|은행|생명|화학|건설|기업|공사|병원|텔레콤|리테일|에너지솔루션|Corporation|Inc\.?|상|법)$/;
// 책과 영화 답에 붙는 저자·감독 이름. 이유가 아니므로 겹친 말로 세지 않는다.
export const CREDIT = new Set('제임스 클리어 앤절라 앤젤라 더크워스 기시미 이치로 이치 고가 후미타케 자청 세이노 머피 데이비드 김익 김익한 유발 하라리 마이클 샌델 재레드 다이아몬드 채사장 칼 세이건 한강 김애란 김애 조남주 양귀자 박완서 스티븐 코비 맥스웰 스콧 김호연 이미예 손원평 히가시노 게이고 게이 생텍쥐페리 봉준호 박찬욱 김기영 김한민 하트 데일 카네기 짐 콜린스 패트릭 렌시오니 사이먼 시넥 이병헌 장준환 이창동 나홍진 미야자키 하야오 픽사 디즈니 프랜시스 포드 코폴라 오슨 웰스 히치콕 스필버그 놀란 저자 교보문고 교보문 예스24 알라딘 100선 240명 집계 종합 스테디셀러 베스트셀러 한국갤럽 갤럽'.split(' '));

// 뺀 회사의 한국어 이름. 찾는 사람이 있으면 왜 없는지 알려 준다.
export const LEFT_KO = { 'Samsung Electronics': '삼성전자', 'Yuhan Corporation': '유한양행' };

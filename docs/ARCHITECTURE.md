# 구조 — 화면·프로그램·언어·데이터가 어떻게 짜여 있나

- 코드를 고치기 전에, 특히 **새 화면·새 프로그램·새 언어·새 표**를 더하기 전에 본다.
- 2026-12-04 에 `CLAUDE.md` 에서 그대로 옮겨 왔다 — `CLAUDE.md` 가 매 세션 통째로 읽혀서 긴 절을 떼어 냈다(`DESIGN.md`·`SEO.md`·`OPERATIONS.md` 와 같은 방식). 어기면 안 되는 몇 줄은 `CLAUDE.md` 의 "꼭 지킬 것" 에 요약이 남아 있다.
- 코드 쓰는 규칙은 [`CODE_STYLE.md`](CODE_STYLE.md), 무엇을 싣고 안 싣나는 [`DATA.md`](DATA.md).

## 구조

```
src/app/[lang]/page.tsx              프로그램 목록(홈) — 검색창 + 프로그램 카드. [lang] 이 루트 세그먼트다(전 화면이 그 아래)
src/app/[lang]/[program]/page.tsx    한 프로그램의 기수 목록 (히어로 + 검색 + 목록)
src/app/[lang]/[program]/seasons/[id]/page.tsx 기수 상세 (언어 × 프로그램 × 기수로 전부 프리렌더)
src/app/[lang]/[program]/seasons/[id]/episodes/[date]/page.tsx 회차 글 한 편 — 한국어 화면만, 주소 끝이 방송일. 얇은 글은 noindex
src/app/[lang]/couples/page.tsx      최종 커플 모음 — 프로그램 탭 + 찾기 + 기수별 판 (최종 선택이 방송된 기수만)
src/app/[lang]/episodes/page.tsx     회차별 정리 모음 — 프로그램 탭 + 찾기 + 기수별 판(최신 회차 넷, 나머지는 접힘). 한국어 화면만
src/app/[lang]/solonara/page.tsx     솔로나라 숙소와 게임 — 나는 솔로 기수마다 숙소와 놀이(첫인상·데이트 선택·랜덤 데이트·슈퍼 데이트권 게임)의 진행 방법. 놀이 종류 칩 + 찾기 + 줄 순서 격자(34기 옆에 33기 — 단으로 쌓았다가 반려됨), 판마다 게임 하나만 펼치고 나머지는 접는다(판 키를 맞추려고). 회차 글 링크는 걸지 않는다(반려됨). 데이터는 아직 src/data/solonara.json. 한국어 화면만
src/app/[lang]/vote/page.tsx         시청자 투표 — 프로그램 탭 + 진행 중인 투표 + 회차별 결과(1위 vs 최종 선택). 현황은 브라우저가 API 에서 읽는다. 한국어 화면만, noindex
src/app/[lang]/about/page.tsx        사이트 소개 — 무엇을 싣고 계정을 어떻게 확인하는지 (애드센스가 요구한 고유 콘텐츠)
src/app/[lang]/faq/page.tsx          자주 묻는 질문 — 문답 10개 + FAQPage JSON-LD
src/app/[lang]/takedown/page.tsx     삭제·정정 요청 창구
src/app/[lang]/privacy/page.tsx      개인정보 처리방침
src/app/[lang]/layout.tsx            루트 레이아웃 — <html lang>, 언어별 metadata, generateStaticParams
src/app/[lang]/not-found.tsx         404 화면 — [...rest] 가 언어 안의 안 맞는 주소를 여기로 보낸다 (아래 "언어")
src/app/icon.tsx                     파비콘 — 크기·여백만 정하고 그림은 BrandTile 이 그린다. 언어를 안 탄다
src/app/apple-icon.tsx               iOS 홈 화면 아이콘 — 같은 타일, 180×180
src/app/[lang]/opengraph-image.tsx   공유 카드 — 글자만 고르고 판은 lib/og.tsx 가 그린다 (프로그램·기수 상세도 한 벌씩)
src/app/sitemap.ts / robots.ts       언어마다 한 줄씩 + hreflang (명단 빈 기수·그런 기수뿐인 프로그램은 뺀다)
src/app/llms.txt · llms-full.txt     AI 에게 주는 사이트 안내문 — 내용은 src/lib/llms.ts 가 데이터로 만든다(`docs/SEO.md`)
src/proxy.ts                         언어 없는 주소(`/`·`/dzdzd`)에 브라우저 언어를 붙여 보낸다 (Next 16 의 미들웨어)
src/lib/locales.ts                   언어 목록 + 언어 이름 — 화면·클라이언트·프록시가 다 읽는 순수 모듈
src/lib/i18n.ts                      사전 로더 + 데이터 어휘(가명·특집) + 프로그램 문구 조회(programStrings) + 날짜/현황 포맷
src/dictionaries/{ko,en,ja}.json     화면 문구
src/lib/brand.ts                     BRAND_MARK_PATHS(ㄲ 좌표) — 언어 불변, 아이콘과 공유 / BRAND_WORDMARK(누꼬·nukko) — 언어별 / BRAND_IMAGE_COLORS — satori 가 CSS 토큰을 못 읽어서 값으로 박은 색
src/lib/links.ts                     내부 경로 — 전부 `언어/프로그램` 으로 시작한다. 값 import 가 없다(클라이언트로 딸려 간다)
src/lib/site.ts                      도메인·연락처·광고 ID — absoluteUrl·contactMailto 도 여기다
src/lib/og.tsx                       공유 카드 한 장 + OG 서체 로더. `.tsx` 인 건 카드 판을 여기서 그리기 때문이다
src/lib/seo.ts                       색인 여부·OG 공통 필드·정책 페이지 metadata·JSON-LD — 검색엔진에 보이는 것을 한 곳에
src/lib/types.ts                     Program → Season → CastMember 모델 + getCoverage·getTotals·getSiteTotals
src/lib/data.ts                      관리자 백엔드(GET /programs) 호출 + 검색 인덱스 생성. 데이터를 읽는 유일한 파일
src/lib/search.ts                    검색 매칭 — 데이터를 모른다(클라이언트로 넘어간다)
src/data/i-am-solo.json           **더는 읽지 않는다.** DB 로 옮기기 전 원본 — 되돌릴 근거로 남겨 뒀다
src/data/singles-inferno.json              솔로지옥 시즌 1~5 골격 — 명단이 아직 비어 있다
src/components/ads.tsx               AutoAds — 애드센스 스니펫. 레이아웃이 아니라 페이지가 건다(`docs/OPERATIONS.md` 의 "광고")
src/components/query-provider.tsx    TanStack Query 클라이언트 — 브라우저에서 API 를 부르는 곳(시청자 투표)의 캐시
src/lib/vote-queries.ts              시청자 투표 쿼리 키·불러오기·한 표 넣기
src/components/                      cast-card, cast-photo, cast-avatar, program-card, season-tile, season-feature, season-search, couple-card, collection-browser, collection-link, episode-row, episode-season-card, fold-list, list-card, live-dot, previous-season-link, site-footer, site-nav, back-link, wordmark, page-heading, policy-page, empty-card, icons, json-ld, theme-provider, mode-toggle, locale-toggle
public/cast/                         출연진 사진 — profileImageUrl 이 가리키는 곳 (아직 비어 있다)
public/ads.txt                       애드센스 판매자 선언 — lib/site.ts 의 ADSENSE_CLIENT_ID 와 pub 번호가 같아야 한다
vercel.json · scripts/vercel-ignore-build.sh  미리보기는 안 짓고, 운영도 문서만 바뀐 커밋은 건너뛴다(`docs/OPERATIONS.md` 의 "배포·도메인")
public/<키>.txt · scripts/indexnow.mjs  IndexNow 키 파일과 알림 스크립트 — 매시간 .github/workflows/indexnow.yml 이 돌린다(`docs/SEO.md`)
scripts/cast-photo/                   방송 영상에서 출연자 사진을 자르고 자막을 읽는 일회용 도구 + 프로그램·기수 넣는 스크립트 본보기(README 가 순서)
docs/README.md                       문서 지도 — 종류별(상황판·백로그·절차서·규칙·조사·기록) + 어디에 적나
docs/PROGRESS.md · BACKLOG.md · WEEKLY.md  상황판 / 할 일 자세히 / 매주 회차 글 절차와 진행 표 — `CLAUDE.md` "문서", 지도는 docs/README.md
docs/ARCHITECTURE.md · CODE_STYLE.md · DATA.md  이 문서 / 코드 규칙 / 데이터 규칙(2026-12-04 CLAUDE.md 에서 옮김)
docs/HISTORY.md · history/           끝난 작업의 경위 — 목차와 기간별 파일
docs/DAILY_LOG.md                    노션 운영 일지(하루 한 줄 — 방문자·유입·한 일·원인) 쓰는 법. scripts/daily-metrics.sh 가 숫자를 뽑는다
```

Next.js 16 App Router + Tailwind v4 + shadcn/ui, pnpm. `params` 는 Promise 라 반드시 await 한다.

## 프로그램 — 나는 솔로 · 솔로지옥 · 나솔사계 · 계약결혼 · 돌싱N모솔

프로그램이 둘이 되면서 화면이 세 단계가 됐다: **홈(프로그램 목록) → 프로그램(기수 목록) → 기수 상세**. 그전에는 홈이 곧 나는 솔로의 기수 목록이었다. 프로그램을 하나 더 붙이는 절차는 `src/data/README.md` 의 "프로그램을 추가할 때" 에 있다.

- **주소가 프로그램을 정한다** — `/ko/i-am-solo/seasons/s33`, `/ko/singles-inferno/seasons/s4`. **슬러그는 그 프로그램의 공식 영어 제목이다**(`I Am SOLO` → `i-am-solo`, `Single's Inferno` → `singles-inferno`). 한국어 로마자(`na-neun-solo`)로 시작했다가 바꿨다 — 프로그램마다 규칙이 갈리면 다음 프로그램에서 또 고민하게 되고, 주소는 한 벌뿐이라 언어를 안 타는 표기라야 한다. **기수 `id` 는 프로그램 안에서만 고유하다**(`s1` 이 두 프로그램에 다 있다). 그래서 `getSeason` 도 `seasonPath` 도 첫 인자가 프로그램이다 — 기수 id 만 들고 다니면 어느 프로그램인지 정해지지 않는다.
- **옛 주소는 `next.config.ts` 가 308 한다.** 두 세대가 겹쳐 있다 — 언어가 붙기 전(`/seasons/s33`)과 프로그램이 붙기 전(`/ko/seasons/s33`)이다. **둘 다 한 번에 최종 주소로 보낸다**: 리다이렉트를 두 번 태우면 크롤러가 체인을 싫어하고 링크 신호도 샌다. 언어가 있는 쪽은 그 언어를 지킨다 — `/en/seasons/s33` 을 한국어로 보내면 읽던 언어를 빼앗는 것이 된다.
- **`Season.label` 은 없다. `Season.number` 뿐이다.** 화면에 뜨는 말은 프로그램마다 다르다 — `33기` 와 `시즌 4` 다. 라벨을 데이터에 저장하면 언어 × 프로그램만큼 적어야 하므로, 번호만 두고 DB 의 프로그램 문구(`seasonLabel`)가 만든다(`localizeSeasonLabel`). 정렬도 이 번호를 본다.
- **프로그램마다 다른 말은 DB 에 문장째로 있다**(관리자에서 편집한다). 이름·기수 라벨·목록 제목(`전체 기수` / `전체 시즌`)·`지난 기수`·`최신 기수`·요약 두 줄·검색 안내 두 줄이다. **낱말만 표로 두고 문장에 끼워 넣지 말 것** — 어순이 다른 언어에서 반드시 어색해진다(가명·특집 표와 같은 이유). 꺼내는 곳은 `programStrings(programId, locale)` 하나다.

- **좁은 자리는 짧은 이름이다**(`shortName`, 2026-11-12). 홈 포스터 아래 이름·방영 중 줄·홈 검색 결과 줄은 `localizeProgramShortName` 을, 제목·탐색경로·JSON-LD·OG 는 정식 이름(`localizeProgramName`)을 쓴다 — `나는 솔로, 그 후 사랑은 계속된다` 가 포스터에서 세 줄로 접혔고, 방영 중 줄에서 기수 라벨을 밀어냈다. 짧은 이름은 선택 칸이라 비면 정식 이름이다. 검색은 정식·짧은 이름 둘 다 받는다(`keywords`).
- **사전에 문구가 없는 프로그램은 `getPrograms()` 가 화면에서 걸러낸다**(`hasProgramStrings`). 관리자 화면에서 프로그램을 만들면 DB 에는 바로 생기는데 사전은 코드라 배포 전까지 비어 있다 — 예전엔 그 상태가 화면까지 흘러가 `programStrings` 가 던졌고, **이미 떠 있는 홈이 500 이 됐다**(2026-09-07 에 재현해서 확인했다). 번역 하나가 없다고 사이트를 내리는 건 어느 CMS 도 하지 않는 동작이다(Payload 는 `fallback: true` 가 기본값이다). 지금은 조용히 빠지고 빌드 로그에 경고만 남는다 — **오타로 진짜 프로그램이 사라지는 경우**를 그 경고가 잡는다.
- `programStrings` 자체는 아직 던진다. 걸러내는 장치가 깨졌을 때 조용히 지나가지 않게 남겨 둔 것이라 **없애지 말 것.**
- **세 언어 중 하나만 확인해도 된다** — `Dictionary = typeof ko` 라서 사전 세 벌이 같은 프로그램 키를 갖도록 타입이 강제한다(하나만 빼면 컴파일 에러가 난다).
- **`alias` 는 "방송에서 불린 이름" 이다.** 나는 솔로는 가명(`영수`), 솔로지옥은 실명(`최시훈`) 이 들어간다. 필드를 나누지 않은 이유는 화면이 하는 일이 같기 때문이다 — 크게 부르는 이름 하나와, 그 아래 실명·나이·직업 줄이다. 로마자·가타카나 표기는 **DB 의 `alias_translations` 한 표**에 프로그램 구분 없이 쌓인다(한글 원문이 키다 — "영수" 를 33명이 함께 쓰므로 출연자 행에 컬럼으로 넣지 않는다). 관리자에서 새 이름을 넣으면 그 자리에서 함께 묻는다. 실명이 들어가는 프로그램은 `name`(실명) 을 비워 둔다 — 같은 값이 두 줄로 나온다.
- **홈의 검색은 프로그램을 안 가리고, 프로그램 화면의 검색은 자기 것만 본다**(`buildSearchIndex(locale, program?)`). 착지하자마자 사람을 찾는 게 이 사이트의 존재 이유라 홈에서 프로그램을 먼저 고르게 만들지 않는다. 여러 프로그램을 담은 인덱스에만 `programName` 이 실려 결과 줄이 프로그램을 밝힌다 — 한 프로그램뿐인 인덱스에서 매 줄에 같은 이름을 반복할 이유가 없다.
- **결과 그룹 제목은 홈만 중립어다**(`기수·시즌`). 프로그램 화면은 `programStrings` 의 낱말로 갈아 끼운다. 홈은 두 프로그램의 줄이 섞여 나오므로 한쪽 말을 쓰면 다른 쪽 줄에 틀린 제목이 붙는다.
- **새 기수는 명단과 함께 만든다** — 빈 골격을 미리 반영하지 않는다(사용자 결정, 2026-12-11). 빈 기수는 noindex 라 미리 열어도 검색에 걸리지 않고 빈 화면만 운영에 뜬다. 첫 방송 다음 날 가명·특집을 넣은 뒤 반영한다([HISTORY §73](history/2026-12.md)).
- **명단이 한 줄도 없는 프로그램은 색인에서 뺀다**(`isProgramIndexable`). 기수가 전부 "명단 정리 중" 이면 그 화면도 빈 줄의 목록이라 기수 상세와 같은 soft 404 판정을 받는다 — 새 프로그램을 골격만 먼저 넣는 동안이 정확히 그 상태다. `robots: noindex, follow` 와 sitemap 제외를 **같이** 한다.
- **`0명 중 인스타 0개 확인` 을 만들지 말 것.** 프로그램 요약 한 줄은 `formatProgramSummary` 를 거친다 — 명단이 비면 개수 대신 그 사실을 적는다. `formatCoverage` 가 기수에서 하는 일과 같고, 화면과 공유 카드가 같은 함수를 봐서 어긋나지 않는다.
- **뒤로가기 목적지는 쓰는 쪽이 준다**(`BackLink` 의 `href`·`label`). 세 단계가 되면서 "위" 가 어디인지 컴포넌트가 알 수 없게 됐다 — 기수 상세는 프로그램 목록으로, 프로그램과 정책 페이지는 홈으로 간다.

## 언어 — 한국어·영어·일본어

해외에서 한국 예능 출연진을 찾는 사람을 받으려고 2026-08-21 에 언어를 붙였고, 일본어를 2026-08-25 에 더했다. **URL 이 언어를 정한다** — `/ko/i-am-solo/seasons/s33`, `/en/...`, `/ja/...`. 언어가 없는 주소는 두 갈래로 처리한다: `/`·`/dzdzd` 같은 주소는 `src/proxy.ts` 가 `Accept-Language` 를 보고 언어를 붙여 307 로 보내고(아래), 언어를 붙이기 전의 옛 주소(`/seasons/s33`·`/takedown`·`/privacy`)는 `next.config.ts` 가 한국어로 308 한다(프로그램까지 한 번에 끼워서 — 위 "프로그램" 절).

- **404 는 `[lang]/not-found.tsx` 한 화면이고, 어떤 틀린 주소든 그 언어로 거기 닿는다**(2026-12-07).
  - 언어가 맞는 주소 안의 `notFound()`(없는 프로그램·기수·회차) → 그대로 그 화면.
  - 언어는 맞는데 어느 화면에도 안 맞는 주소(`/ko/vote/x`) → `[lang]/[...rest]` 가 받아 `notFound()`. 이게 없으면 `[lang]` 밖의 Next 기본 404 가 된다.
  - 언어가 없거나 틀린 주소(`/dzdzd`) → `proxy.ts` 가 브라우저 언어를 붙여(`/ko/dzdzd`) 위 둘 중 하나로 보낸다. 언어 없이 공유된 `/i-am-solo/seasons/s34` 도 그래서 열린다. Microsoft Learn 과 Next 다국어 가이드가 쓰는 방식이다.
  - **점(`.`)이 든 주소는 문지기가 건너뛴다** — `robots.txt`·`sitemap.xml`·`llms.txt`·`rss.xml`·`ads.txt`·IndexNow 키 같은 파일에 언어를 붙이면 깨진다. 그래서 없는 파일(`/robotss.txt`·`/xmlrpc.php`·`/favicon.ico`)은 Next 기본 404 그대로다. 파일 이름을 하나씩 적는 방식은 새 파일을 안 적으면 조용히 깨져서 안 썼다. 점 없는 특수 주소(`icon`·`apple-icon`·`_next`·`_vercel`)는 matcher 에 이름으로 적혀 있다. **16자리 16진수로 시작하는 주소도 뺀다** — 운영의 Vercel Web Analytics·Speed Insights 는 프로젝트마다 무작위 경로(`/9751f114f33e5aac/view`)로 수집하는데 점이 없어서, 빼지 않으면 언어를 붙여 보내 방문자 집계가 끊긴다(로컬 빌드에는 없어서 운영 요청 기록에서 찾았다) — `src/app` 바로 아래에 점 없는 주소를 새로 만들면 거기에 더한다.
  - `global-not-found.tsx`(실험 기능)로 먼저 만들었다가 뺐다 — 그 파일은 주소의 언어를 못 받아 한국어로 고정됐다.
- **언어를 감지하는 건 언어 없는 주소뿐이다.** proxy 의 matcher 가 `ko`·`en`·`ja` 로 시작하는 주소와 파일을 건너뛰어서 정상 방문은 엣지를 안 거치고 정적으로 나간다. 공유받은 `/ko/...` 링크가 읽는 사람 브라우저 설정 때문에 다른 언어로 튀지도 않는다. 언어를 더하면 matcher 의 `ko|en|ja` 에도 더한다(빌드가 글자 그대로 읽어서 `LOCALES` 를 못 쓴다).
- **언어 선택을 쿠키로 기억하지 않는다.** 처리방침에 "쿠키는 쓰지 않는다"고 적어 뒀다 — 편의 하나 때문에 그 문장을 거짓으로 만들지 말 것. 선택 목록이 주소를 바꾸므로 기억할 것도 없다.
- **헤더의 언어 버튼은 드롭다운이다**(`LocaleToggle`, shadcn `dropdown-menu`). 셋이 되면서 순환 토글을 접었다 — 두 언어일 땐 "누르면 다른 쪽" 이 자명했지만, 셋부터는 다음에 뭐가 나올지 눌러 봐야 알게 된다. 목록의 언어 이름(`LOCALE_NAMES`)은 **그 언어로 적는다** — 한국어를 못 읽는 사람이 "일본어" 라고 적힌 줄을 찾을 수는 없다. 그래서 화면 언어를 안 타고 사전이 아니라 `locales.ts` 에 있다.
- 아는 언어가 하나도 안 걸리면 영어로 보낸다(`UNMATCHED_LOCALE`). `DEFAULT_LOCALE`(한국어)은 원문·canonical·`x-default` 의 기준이지 "모르면 한국어"라는 뜻이 아니다.

### 문구는 사전에, 데이터 어휘는 `i18n.ts` 에

- **화면에 보이는 글자를 컴포넌트에 박지 않는다.** `src/dictionaries/{ko,en,ja}.json` 에 넣고 키로 부른다. 사전 모양은 한국어가 정한다(`Dictionary = typeof ko`) — 다른 사전에 키가 빠지면 컴파일 에러가 난다.
- **데이터에서 나온 말은 사전이 아니라 DB 다**(2026-09-07 에 옮겼다): 이름 번역 87개(`alias_translations`), 특집 13개(`special_translations`), 프로그램 문구(`program_strings`). 관리자에서 편집하고, **없으면 한국어 원문으로 떨어진다** — 화면이 깨지는 것보다 번역이 안 된 채 뜨는 게 낫다. 가르는 기준은 "프로그램을 하나 더 추가할 때 이 문구도 새로 써야 하나" 다: 그렇다면 DB, 아니면 사전.
- **가명 표기가 사람을 못 가르면 표기를 바꾼다.** 일본어 가타카나는 관행대로면 `정수`·`종수` 가 둘 다 `ジョンス` 로 겹치는데, 1·2·3기는 그 둘이 같은 기수에 있어서 한 화면에 이름이 같은 사람이 둘 생긴다. 사람을 갈라 주는 게 이 사이트라 실제로 둘 다 쓰이는 표기 중에서 `정`→`チョン`·`종`→`ジョン` 으로 못박았다. 언어를 더할 때 표를 채우고 나면 **21개가 서로 다른지 먼저 확인할 것.** **새 출연자를 넣을 때도 그 기수 안에서 번역 이름이 겹치는지 본다** — 나솔사계 솔로민박 6 에 `미스터 김`·`미스터 킴` 이 함께 나와 둘 다 `Mr. Kim` 이 될 뻔해서 `미스터 김` 을 `Mr. Gim`/`ミスター・金` 으로 바꿨다(2026-11-12). 표는 한국어 원문이 키라 바꾸면 그 이름을 쓰는 다른 기수와 소개 문단도 같이 바뀐다.
- 숫자가 낀 문장은 `{ }` 자리표시자 + `fill()` 이다. 문장을 조각내 이어 붙이면 어순이 다른 언어에서 반드시 어색해진다.
- 날짜·현황은 `formatAirDate`·`formatChecked`·`formatCoverage` 가 언어를 받아 만든다(한국어만 손으로 짜고 나머지는 `Intl`). 컴포넌트에서 다시 자르거나 붙이지 말 것.

### 언어를 어떻게 얻나

- **서버 컴포넌트는 `currentLocale()` / `currentDictionary()` 로 스스로 가져온다**(`next/root-params`). `[lang]` 이 루트 세그먼트라 페이지가 컴포넌트마다 언어를 내려보내지 않아도 된다.
- **클라이언트 컴포넌트는 그걸 못 쓴다**(Next 의 제약). `SeasonSearch`·`ModeToggle`·`LocaleToggle` 은 쓰는 문구만 props 로 받는다 — `i18n.ts` 를 import 하면 사전 세 벌이 클라이언트 번들에 딸려 온다. `import type` 은 컴파일에서 지워지므로 예외다. (`LocaleToggle` 이 `locales.ts` 를 값으로 import 하는 건 괜찮다 — 그 파일이 사전을 안 읽는 이유가 이거다.)
- **내부 링크는 `lib/links.ts` 의 함수로만 만든다.** 전부 첫 인자가 locale 이고, 기수로 가는 것은 그다음이 프로그램이다. 손으로 `/seasons/...` 를 적으면 언어도 프로그램도 빠진 주소가 나오는데, 그건 눌러 보기 전까지 화면에 안 보인다.
- **언어 전환만 하드 내비게이션이다.** `LocaleToggle` 의 줄이 `next/link` 가 아니라 맨 링크인 이유이고, 되돌리면 버그가 돌아온다 — 언어가 바뀌면 루트 레이아웃이 다시 그려지는데, 클라이언트 내비게이션으로 그러면 React 가 `<html>` 의 class 를 서버가 준 값으로 덮어쓴다. 거기엔 테마 클래스가 없어서(next-themes 가 런타임에 붙인다) 다크 모드가 한 프레임 벗겨지고 화면이 하얗게 번쩍인다. 콘솔에도 "Encountered a script tag while rendering React component" 가 같이 뜬다.
- **그 줄은 `DropdownMenuItem` + `render={<a>}` 가 아니라 `DropdownMenuLinkItem` 이다.** 전자는 클릭이 삼켜져 아무 데도 안 간다 — 메뉴만 닫히고 주소가 그대로라 눈으로는 "안 눌렸나" 로 보인다. Base UI 가 링크용으로 따로 둔 부품(`Menu.LinkItem`)이 있고, shadcn 이 그 껍데기를 안 만들어 줘서 `components/ui/dropdown-menu.tsx` 에 직접 넣어 뒀다.
- 검색 인덱스는 서버가 그 언어로 **미리 만들어** 내려보낸다. 한국어가 아닌 인덱스에는 한글 원문이 `keywords` 로 함께 실린다 — 화면은 `Yeongsu`·`ヨンス` 지만 `영수` 로도 걸리게 하려는 것이다(화면에 안 나오는 검색 전용 필드).

### 언어를 하나 더할 때

네 곳이다: `locales.ts` 의 `LOCALES`·`LOCALE_NAMES`, `src/dictionaries/<code>.json` 한 벌, `i18n.ts` 의 `OG_LOCALES`, 그리고 **서체 두 자리**. (프로그램 문구와 이름·특집 번역은 DB 라 관리자 화면에서 그 언어 탭을 채운다 — 코드가 아니다.) 화면·sitemap·hreflang·정적 생성은 그 목록을 따라가므로 따로 손댈 게 없다 — `Record<Locale, …>` 로 못박은 표들이 빠진 칸마다 컴파일 에러를 낸다.

**서체가 네 번째 자리다.** 글자 집합이 안 겹치면 폰트를 한 벌로 못 쓴다 — Gothic A1 에는 가나·한자가, Zen Kaku Gothic New 에는 한글이 없다. 그래서 화면은 `layout.tsx` 의 `SANS_FONT` 가, OG 이미지는 `lib/og.tsx` 의 `OG_FONTS` 가 언어마다 하나씩 고른다. 화면 쪽은 그 언어일 때만 클래스를 걸어서 다른 언어가 안 받고, OG 쪽은 그 이미지에 그리는 글자만 `text=` 서브셋으로 받는다. **화면과 OG 는 같은 서체라야 한다** — 공유 카드와 눌러서 도착한 화면이 다른 글꼴이면 같은 사이트로 안 읽힌다.

### 번역이 화면과 안 맞는 자리

- **가명 배지(사진 없는 자리)는 언어를 안 따라간다.** 로마자로 바꾸면 40px 원에 안 들어가고, 앞 두 글자만 자르면 영수·영호·영식·영철이 전부 `Ye` 가 되어 배지가 있는 이유(빈 자리에 변화를 주는 것)가 통째로 사라진다. 가타카나도 `ヨンチョル` 처럼 길어져 마찬가지다. 그래서 겹친 원의 배지는 한글이고, 이름은 기수 상세 카드가 그 언어로 온전히 말한다.
- **워드마크는 한국어만 원문이다.** `누꼬`(ko)·`nukko`(en·ja) — 일본어를 `ヌッコ` 로 옮기면 그건 원문이 아니라 음역이고, "브랜드를 번역하지 않는다" 는 규칙을 언어마다 하나씩 깨는 셈이 된다. 가명을 가타카나로 적는 것과 다른 문제다: 가명은 일본어 문장 안에서 읽히는 데이터고, 워드마크는 도메인(`nukko.net`)과 짝인 고유명이다.
- **정책 두 페이지(`/takedown`·`/privacy`)의 번역본은 원문이 아니다.** 맨 아래 `translationNote` 로 "다르면 한국어 원문이 기준" 이라고 밝힌다 — 지키지 못할 약속이 언어별로 갈리는 게 제일 위험하다. 한국어 사전에서는 이 키가 빈 문자열이라 화면에서 통째로 빠진다.


## 데이터는 어디에 있나 (2026-09-07)

**JSON 파일에서 DB 로 옮겼다.** 트리거는 `PLANNING.md` §7 의 ③ — 손편집이 병목이 됐다.

```
방문자 → 누꼬(Vercel, 정적)              이 경로에 백엔드가 없다
방문자 브라우저 → api.nukko.net/votes   시청자 투표 화면(/ko/vote)만(2026-11-22)
관리자 → admin.nukko.net(Vercel) → api.nukko.net(OCI) → Supabase
                                        └→ "사이트에 반영" 을 누르면 Vercel Deploy Hook → 누꼬 전체 재빌드(약 1분)
```

| 무엇 | 어디 |
|---|---|
| 데이터·**화면 문구**·**이름/특집 번역**·이미지·로그인 | Supabase |
| 읽기/쓰기 API | FastAPI on OCI 프리티어 (`nukko-admin-api` 레포) |
| 관리자 화면 | `nukko-admin` 레포 → https://admin.nukko.net |

**DB 에 있는 것과 코드에 남은 것이 갈린다.** 기준은 *"프로그램을 하나 더 추가할 때 이 문구도 새로 써야 하나"* 다.

| | 어디 | 왜 |
|---|---|---|
| 프로그램 이름·소개·기수 라벨(`program_strings`) | DB | 프로그램마다 새로 씀 |
| 이름 로마자·가타카나(`alias_translations`, 87) | DB | 출연자마다 늘어남 |
| 특집 이름(`special_translations`, 13) | DB | 기수마다 가끔 늘어남 |
| 직업의 영어·일본어(`cast_members.occupation_en`·`_ja`) | DB | 출연자마다 새로 씀. 없으면 카드는 한국어, 검색 설명은 직업을 뺀다 |
| 기수 소개 문단(`season_descriptions`, 기수 × 언어) | DB | 기수마다 새로 씀. **없는 언어는 자리가 빠진다** — 한국어로 떨어뜨리지 않는다(`seasonDescription`) |
| 버튼·안내·상태 라벨·정책 본문(119줄) | `src/dictionaries/` | 프로그램이 늘어도 그대로 |
| 날짜·인원수·확인 개수·"방영 중" | 코드 포맷터 | 문구가 아니라 숫자 변환 |

- **번역이 없으면 한국어로 떨어진다. 던지지 않는다.** 상용 CMS 가 다 그렇고(Payload 는 `fallback` 이 기본값), 누꼬도 원래 가명·특집은 그랬다. `programStrings` 만 던지고 있었는데 그것 때문에 **관리자에서 프로그램을 만드는 순간 홈이 500 이 됐다**(재현해서 확인). 지금은 `getPrograms()` 가 문구 없는 프로그램을 걸러낸다 — **그 장치를 없애지 말 것.**
- **레지스트리를 모듈 지역 변수로 두지 말 것**(`program-strings.ts`·`translations.ts`). Next 가 서버 코드를 라우트별로 쪼개면 모듈이 복제돼 **채우는 Map 과 읽는 Map 이 다른 객체가 된다.** 빌드는 통과하는데 값이 안 나와서 원인을 찾기 어렵다. `globalThis` 에 붙인다.
- **`src/app/[lang]/` 아래에 새 경로를 만들었는데 404 가 나거나, 새 Tailwind 클래스가 로컬 화면에 안 먹으면 dev 서버를 다시 켠다**(2026-11-17). 홈(`[lang]/page.tsx`)에 새로 쓴 임의값 클래스가 CSS 에 생성되지 않았고, 재시작하니 생겼다. 컴포넌트 파일에 쓴 클래스는 바로 생겼다.
- **로컬은 캐시 키가 서버를 켠 시각이다**(`local-${Date.now()}`). 고정값(`local`)이던 때는 DB 를 고쳐도 로컬 화면이 옛 응답을 보였고, dev 서버가 메모리에도 들고 있어 `.next/cache` 를 지워도 안 풀렸다(2026-09-22). **로컬 화면이 DB 와 다르면 dev 서버를 다시 켠다.**

- **"사이트에 반영" 을 누르면 사이트를 통째로 다시 빌드한다 — Vercel Deploy Hook**(2026-09-22). 관리자 화면 위쪽 버튼이 백엔드 `POST /admin/publish` 를 부르고, 백엔드가 훅 주소(`NUKKO_DEPLOY_HOOK_URL`, OCI `.env`)를 불러 누꼬가 약 1분 걸려 144페이지를 새로 굽는다. **저장만으로는 빌드하지 않는다** — 처음엔 저장마다 빌드했는데, 새 기수를 채우느라 저장을 열 번 넘게 누르면 빌드도 열 번 넘게 줄을 섰다. 저장은 백엔드 DB 의 반영 대기 수(`site_publish`)만 올리고, 관리자 화면이 그 수를 늘 보여 준다(반영을 잊는 게 이 방식의 약점이라). 자동 반영(몇 분 조용하면 빌드)도 검토했지만 사용자가 버튼만 두기로 했다. 정적 사이트 + CMS 의 흔한 구성이다. 그전 방식(`/api/revalidate` + `revalidateTag`)을 버린 이유는 둘이다:
  - **`expire: 0` 은 API 가 죽었을 때 방문자가 에러를 본다.** 저장 뒤 첫 방문이 페이지를 막고 새로 만드는데, 그 사이 API 가 죽으면 만들 데이터가 없다. 문서가 "실패하면 옛 페이지" 를 보장하는 건 `"max"` 뿐이다.
  - **`"max"` 는 방문자가 적으면 옛 화면이 오래 남는다.** 페이지마다 첫 방문자가 옛 화면을 받으며 새로 만들기를 거는데, 누꼬는 그 첫 방문이 며칠 뒤일 수 있다(사용자가 이 이유로 반려했다).
  - Deploy Hook 은 둘 다 없다 — 빌드가 끝나면 전 페이지가 새것이고, 빌드 중 API 가 죽으면 **빌드가 실패해 이전 사이트가 남는다.** 대가는 반영이 즉시가 아니라 약 1분이라는 것, 연달아 저장하면 빌드가 쌓인다는 것이다.
- **응답 캐시 키에 배포 ID 를 붙인다**(`lib/data.ts` 의 `DATA_VERSION`). Vercel 의 데이터 캐시는 **배포를 넘어 살아남아서** 같은 URL 이면 새 빌드가 옛 응답을 굽는다 — 저장해서 다시 빌드했는데 화면이 안 바뀐다. 배포 ID 를 쿼리로 붙여 배포마다 한 번 새로 받는다(빌드 한 번에 `/programs` 4번 — 작업자 9개가 동시에 시작해 몇 번 겹친다).
- **누꼬는 전 페이지 정적이다.** 방문자 요청은 구워 둔 페이지만 받으므로 OCI 프리티어가 방문자 트래픽을 안 받고, OCI 나 Supabase 가 멈춰도 사이트는 그대로다.
  - **예외 하나: 게시판**(2026-12-11). 글은 배포 뒤에도 생기므로 게시판 목록·글 페이지는 **요청마다 서버가 API 에서 읽어 그린다**(`dynamic = "force-dynamic"`, fetch `no-store`). 처음엔 캐시했는데(ISR, 목록 60초·글 300초) 쓴 글이 새로고침해도 늦게 보여서 다른 커뮤니티처럼 바꿨다(2026-12-12, 사용자 결정). 검색엔진·애드센스 로봇도 글을 HTML 로 받는다. API 가 죽으면 게시판 화면만 에러다. 자세히는 [`BOARD.md`](BOARD.md).
- **빌드가 OCI 에 의존하게 됐다.** API 를 못 읽으면 `lib/data.ts` 가 던져서 빌드가 깨진다 — 명단을 통째로 잃은 화면을 조용히 배포하는 것보다 낫다고 보고 그렇게 뒀다.
- **`src/data/*.json` 은 남겨 뒀다.** 아무도 안 읽지만 되돌릴 근거다. 지우려면 DB 가 충분히 검증된 뒤에.
- **백업은 매일 `nukko-admin-api` 레포의 `backups` 브랜치에 쌓인다**(2026-09-28). GitHub Actions 가 03:00 KST 에 `GET /programs`·`GET /translations` 를 받아 바뀐 게 있을 때만 커밋한다 — 두 응답이 표 7개(명단·문구·번역·기수 소개)를 전부 덮는다. 되돌리는 건 그 레포의 `scripts/restore_from_backup.py` 다(지우지 않는 upsert, 기본은 보기만). 빈 DB 에 복구해 API 응답이 백업과 똑같이 나오는 것까지 리허설했다. **사진·포스터도 같은 브랜치의 `storage/<버킷>/<경로>` 에 들어간다**(2026-12-01) — `programs.json` 에 실린 공개 주소에서 받아서 시크릿이 없고, 관리자 업로드가 같은 경로를 덮어쓰므로 ETag(`storage/etags.tsv`)로 바뀐 것만 다시 받는다. 화면에서 빠진 사진(삭제 요청)은 백업에서도 지우지만 git 이력에는 남는다. 되돌릴 때는 그 파일을 같은 버킷의 같은 경로로 올린다(`app.storage.upload_image`) — 스크립트는 아직 없다. Storage 에만 있고 화면에 안 걸린 파일은 안 들어간다. `src/data/*.json` 은 2026-09-07 이관 시점에 멈춘 사본이라 백업이 아니다.
- **출연자는 사람(`people`)과 출연(`cast_members`) 두 표다**(2026-11-13). 실명·성별·사진·인스타 계정·확인 날짜·근거는 사람에 한 번만 있고, 방송 이름·그 방송 당시 직업·나이는 출연마다 있다. 그래서 16기 상철의 비공개 전환·삭제 요청은 한 곳만 고치면 나는 솔로·나솔사계·계약결혼에 함께 반영된다. API 응답은 출연마다 사람 필드를 펼쳐 주고 `personId` 만 더한다 — 누꼬의 출신 줄(`getEarlierAppearances`)과 검색 연결이 이 값으로 같은 사람을 잇는다(계정을 못 찾은 사람도 이어진다). **이미 나온 사람을 새 프로그램에 넣을 때는 관리자 출연자 추가 창에서 그 사람을 고른다** — 새로 만들면 다른 사람으로 갈라진다.
- **검증 규칙(`found` 면 핸들·근거·날짜 필수)이 세 겹이다** — 관리자 폼, FastAPI(`app/validation.py`), DB CHECK 제약. 계정 하나를 잘못 올리면 무관한 사람이 피해를 보기 때문에 어느 층도 빼지 않는다.

**표를 하나 더할 때**(기수 소개 `season_descriptions` 를 2026-09-22 에 이 순서로 넣었다):

1. Supabase 에 표를 먼저 만든다(로컬 `nukko-admin-api/.env` 의 DB 주소로 실행했다. 로컬에 `.env` 가 없으면 OCI 에서 그 venv 와 `.env`(`app.config.settings.database_url`)로 실행한다 — `episode_votes` 가 그렇게 들어갔다).
2. OCI 에서 `git pull --ff-only` → **`./venv/bin/python -c "import app.main"` 이 되는지 본다** → `sudo systemctl restart nukko-admin-api`. **API 는 자동 배포가 없다.** 재시작 직후 몇 초는 nginx 가 502 를 준다 — 뜨는 중이지 깨진 게 아니다. **서버 Python 은 3.9 다** — `str | None` 같은 3.10+ 문법이 로컬(3.12)에서는 통과하고 서버에서 앱을 죽인다(2026-11-22 시청자 투표 배포 때 운영 API 가 2분 502). import 가 안 되면 재시작하지 말고 직전 커밋으로 `git checkout` 한다.
3. 데이터 스크립트(`python -m scripts.import_*.py --apply`)로 넣는다. 이런 스크립트는 관리자에서 고친 값도 덮어쓰므로 **한 번만 돌린다** — 그 뒤로는 관리자 화면에서 고친다.
4. 스크립트는 반영 대기 수만 올리므로, 넣고 나서 관리자 화면의 **"사이트에 반영"** 을 누른다.

**`src/data/README.md` 의 데이터 규칙은 그대로 유효하다** — 무엇을 `found` 로 올릴 수 있는지, 사진 출처, 삭제 요청 처리는 저장 위치가 바뀌어도 안 바뀐다. 다만 "JSON 을 고친다" 는 절차 부분은 이제 관리자 화면에서 한다.


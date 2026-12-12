@AGENTS.md

# 누꼬 (nukko)

예능 출연진의 인스타그램 계정을 프로그램·기수별로 모아 두는 아카이브. "나는 솔로" 로 시작해 2026-08-31 에 "솔로지옥"(넷플릭스), 2026-11-12 에 "나솔사계", 2026-11-13 에 "계약결혼", 2026-12-09 에 "돌싱N모솔"(2기부터) 을 붙였다. 배경과 범위는 `PLANNING.md`에 있다.

## 명령어

```bash
pnpm dev      # 개발 서버 (3000) — `.env` 의 로컬 API(8000)를 본다. API 는 nukko-admin-api 에서 따로 켠다
pnpm build    # 프로덕션 빌드 — 기수 페이지를 전부 SSG로 뽑는다
pnpm lint
pnpm typecheck   # tsc --noEmit — 빌드보다 빠르게 타입만 본다

pnpm exec shadcn add <name>   # shadcn/ui 컴포넌트 추가 — 손으로 짜기 전에 먼저 확인
```

## 브랜치·PR

**`main` 에 직접 올리지 않는다. 흐름은 무조건 `작업 브랜치 → dev → main` 이다.**

```bash
git checkout -b <branch> dev          # dev 기준으로 딴다 — main 기준이면 PR 에 남의 커밋이 딸려 온다
gh pr create --base dev               # --base 를 빼면 GitHub 기본 브랜치(main)로 잡힌다
# 머지 후
git push origin --delete <branch> && git branch -d <branch>
```

**저장소 상태로 이 규칙을 추론하지 말 것.** 반대로 읽히게 생겼다 — `origin/dev` 가 `main` 보다 뒤처져 있어 죽은 브랜치처럼 보이고, 머지된 PR #1(`feat/brand-wordmark-icon` → `main`)은 이 규칙을 어긴 예다. 그래도 규칙은 위가 맞다.

## 구조

Next.js 16 App Router + Tailwind v4 + shadcn/ui, pnpm. `params` 는 Promise 라 반드시 await 한다. 파일 하나하나의 역할은 [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) "구조".

```
src/app/[lang]/...        전 화면 — [lang] 이 루트 세그먼트. 홈 → [program] → seasons/[id] → episodes/[date]
src/lib/data.ts           데이터를 읽는 유일한 파일 (관리자 백엔드 GET /programs)
src/lib/types.ts          도메인 타입 전부 + getCoverage 등 집계
src/lib/i18n.ts · locales.ts · links.ts · seo.ts · site.ts · og.tsx   언어·경로·검색 노출·도메인·공유 카드
src/dictionaries/{ko,en,ja}.json   화면 문구
src/components/           우리 컴포넌트 — components/ui/ 는 shadcn 자리
docs/ · marketing/        문서 — 아래 "문서"
```

## 문서 — 무엇이 어디에 있나

**작업을 시작하기 전에 [`docs/PROGRESS.md`](docs/PROGRESS.md)(상황판) 를 먼저 본다. 문서 전체 지도는 [`docs/README.md`](docs/README.md) 다** — 무엇이 어느 문서에 있는지, 일을 끝내면 어디에 적는지가 거기 있다. 문서는 종류로 나뉜다:

| 종류 | 문서 |
|---|---|
| 상황판 — 지금 상태·날짜 걸린 일·결정 대기, 한 화면 | [`docs/PROGRESS.md`](docs/PROGRESS.md) |
| 백로그 — 할 일·지켜보는 것의 자세한 내용(영역별) | [`docs/BACKLOG.md`](docs/BACKLOG.md) |
| 절차서 — 반복하는 일과 "어디까지 했나" | [`docs/WEEKLY.md`](docs/WEEKLY.md)(매주 회차 글) · [`docs/DAILY_LOG.md`](docs/DAILY_LOG.md)(노션 운영 일지) · [`src/data/README.md`](src/data/README.md) · [`marketing/블로그.md`](marketing/블로그.md) |
| 규칙 — 앞으로도 지킬 것 | 이 파일(요약) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)(구조·프로그램·언어·데이터 흐름) · [`docs/CODE_STYLE.md`](docs/CODE_STYLE.md) · [`docs/DATA.md`](docs/DATA.md) · [`docs/DESIGN.md`](docs/DESIGN.md) · [`docs/SEO.md`](docs/SEO.md) · [`docs/OPERATIONS.md`](docs/OPERATIONS.md) · [`docs/VOTE.md`](docs/VOTE.md) · [`docs/SECURITY.md`](docs/SECURITY.md) |
| 조사 | [`docs/SEARCH_CRITERIA.md`](docs/SEARCH_CRITERIA.md) · [`PLANNING.md`](PLANNING.md) |
| 기록 — 끝난 일의 경위 | [`docs/HISTORY.md`](docs/HISTORY.md)(목차) → `docs/history/` · [`marketing/누꼬_홍보_진행일지.md`](marketing/누꼬_홍보_진행일지.md) |

- **사실 하나는 한 문서에만 적는다.** 다른 문서는 링크한다. 2026-12-04 에 PROGRESS 만 보고 이미 쓴 회차 글 세 편을 할 일로 안내했다 — 진행은 홍보 일지에만 있었다. 그래서 매주 일의 진행은 `WEEKLY.md` "어디까지 썼나" 표 한 곳이다.
- **"지금 뭐 해야 해" 에 답하기 전에** `PROGRESS.md` "날짜가 걸린 일" 과 `WEEKLY.md` "어디까지 썼나" 를 본다. 둘이 어긋나면(날짜가 지났는데 표가 그대로면) 일지·DB 로 확인하고 표부터 고친다.
- 일을 끝내면 상황판·백로그에서 지우고, 경위는 그 달 `docs/history/` 파일 끝에 새 § 로 붙인다(**예전 절에 덧붙이지 않는다** — 날짜순이 깨진다). 줄 친(`~~완료~~`) 항목을 쌓아 두지 않는다.
- 끝난 일에서 **앞으로도 지켜야 할 규칙**이 나왔으면 그건 기록이 아니라 이 파일이나 그 주제의 문서(`DESIGN`·`OPERATIONS`·`SEO`·`VOTE`)에 적는다. 어기면 사고가 나는 한 줄이면 이 파일의 요약에도 올린다.
- `PROGRESS.md`·`WEEKLY.md` 의 "마지막 갱신" 날짜를 함께 옮긴다.

## 꼭 지킬 것 — 문서를 안 열어도

각 주제 문서를 열지 않고 일해도 어기면 안 되는 것만 둔다. 고치기 전에는 그 주제 문서를 먼저 본다.

### 구조 — [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

- **누꼬는 전 페이지 정적이다.** 데이터는 빌드 때 `lib/data.ts` 가 `api.nukko.net`(OCI FastAPI → Supabase)에서 읽는다. API 를 못 읽으면 빌드가 깨진다 — 의도한 것이다. 관리자 저장은 빌드하지 않고 **"사이트에 반영"**(Vercel Deploy Hook)이 전체를 다시 굽는다.
- **주소가 프로그램을 정한다**(`/ko/i-am-solo/seasons/s33`). 슬러그는 공식 영어 제목, **기수 `id` 는 프로그램 안에서만 고유**라 `getSeason`·`seasonPath` 의 첫 인자가 프로그램이다. 옛 주소는 `next.config.ts` 가 **한 번에** 최종 주소로 308 하고 언어를 지킨다.
- **`Season.label` 은 없다** — 번호만 두고 프로그램 문구(DB, `programStrings`)가 만든다. 프로그램마다 다른 말은 **문장째** DB 에 둔다(낱말을 끼워 넣지 않는다). 좁은 자리는 `shortName`.
- **번역·문구가 없으면 한국어로 떨어진다.** `getPrograms()` 가 사전 문구 없는 프로그램을 걸러내는 장치와 `programStrings` 가 던지는 것 **둘 다 없애지 말 것**.
- **레지스트리를 모듈 지역 변수로 두지 말 것** — `globalThis` 에 붙인다(라우트별로 모듈이 복제된다). 응답 캐시 키에는 배포 ID(`DATA_VERSION`)를 붙인다.
- **URL 이 언어를 정한다.** 감지는 언어 없는 주소에서만(`proxy.ts` — `/`·`/dzdzd` 에 브라우저 언어를 붙여 보낸다, 점 든 파일 주소는 건너뛴다), 쿠키로 기억하지 않는다. 언어 전환만 하드 내비게이션(`DropdownMenuLinkItem`) — 되돌리면 다크 모드가 번쩍인다.
- 서버 컴포넌트는 `currentLocale()`·`currentDictionary()`, **클라이언트 컴포넌트는 문구를 props 로 받는다**(`i18n.ts` 를 import 하면 사전 세 벌이 번들에 딸려 간다). **내부 링크는 `lib/links.ts` 함수로만.**
- **화면 글자는 사전, 데이터에서 나온 말(이름·특집·프로그램 문구)은 DB**, 숫자가 낀 문장은 `{ }` + `fill()`, 날짜·현황은 `formatAirDate` 등 포맷터. 새 출연자를 넣으면 **그 기수 안에서 번역 이름이 겹치지 않는지** 본다.
- 출연자는 사람(`people`)과 출연(`cast_members`) 두 표다 — **이미 나온 사람은 관리자 추가 창에서 고른다**(새로 만들면 다른 사람으로 갈라진다).
- **API 는 자동 배포가 없고 서버 Python 은 3.9 다** — `git pull` 뒤 `./venv/bin/python -c "import app.main"` 이 되는지 보고 재시작한다. 새 표를 더하는 순서는 ARCHITECTURE "표를 하나 더할 때".
- 로컬 화면이 DB 와 다르거나, 새 경로가 404·새 Tailwind 클래스가 안 먹으면 **dev 서버를 다시 켠다.**

### 코드 — [`docs/CODE_STYLE.md`](docs/CODE_STYLE.md)

- **shadcn/ui 에 있는지 먼저 본다**(`pnpm exec shadcn add <name>`, `dlx` 금지). 받은 파일의 `cn` import 가 `@/lib/utils` 인지 본다. 아이콘은 lucide, `components/icons.tsx` 에는 lucide 에 없는 것만. `components/ui/` 는 shadcn 자리, `components/` 바로 아래가 우리 자리.
- **의존은 `page → components → lib → data` 한 방향.** 데이터를 읽는 파일은 `lib/data.ts` 하나. 컴포넌트는 그리는 데 필요한 최소 타입만 받는다.
- **포맷팅·정렬·집계는 `lib` 이 한다** — JSX 안의 `.split("-")`·`.sort()` 는 자리를 잘못 잡은 것이다. 파생값은 저장하지 않고 계산한다.
- **`found/none/searching/private` 분기는 `member.status` 로만.** 상태를 늘리면 `types.ts` 유니온·`CardStatus`·`getCoverage`·사전 `status` 를 함께 — 컴파일 에러를 내는 장치를 없애지 말 것.
- **의미 있는 값은 상수로 뽑고 왜 그 값인지 주석을 단다.** 이름 있는 자리의 클래스 뭉치는 컴포넌트(`PageTitle` 등), 여러 화면이 공유하는 값은 `globals.css` 의 `@utility`(`gutter`·`focus-ring`·`lift`·`press`). 누를 수 있는 것엔 `focus-ring`.
- **타입은 `src/lib/types.ts`**, 컴포넌트는 `import type` 으로 쓰기만 한다. 그 컴포넌트만 쓰는 Props 는 파일 상단 `type Props`.
- **화면 문구는 `합니다`체**(영어는 꾸미지 않은 평서문, `Discover`·`Explore` 금지), **코드 주석·문서는 평서체.** 문구는 `.tsx` 가 아니라 사전에.
- 이름은 도메인 용어 그대로(`season`·`alias`·`name`). 추상화는 두 번째 사용처부터, 쓰임이 줄면 플래그를 도로 뺀다.

### 데이터 — [`docs/DATA.md`](docs/DATA.md)

- **계정을 지어내지 않는다.** 확인한 것만 `found`, 그때 `lastVerified`·`source` 를 함께 채운다. 채우기 전에 `src/data/README.md` "계정 검증 방법".
- **`none`("찾아봤는데 없다")은 결과다** — `searching` 으로 방치하지 않는다. **`private` 는 핸들을 어디에도 내지 않는다**(카드·검색 인덱스·JSON-LD), 확인 개수에도 안 센다.
- **사진은 한 사람에 한 장**(`people`), Supabase Storage `cast-photos/cast/<member.id>.jpg` 에 올린다 — 남의 서버 이미지를 직접 걸지 않는다. 출처는 가리지 않고 **사후 대응**이라, 삭제 요청이 오면 계정과 사진을 함께 빠르게 내린다. `/takedown`·`/privacy` 문구는 사진을 명시한 채로 둔다.
- 실명은 공개된 경우에만.

### 검색 노출 — [`docs/SEO.md`](docs/SEO.md)

**검색엔진에 보이는 것을 고치기 전에 [`docs/SEO.md`](docs/SEO.md) 를 먼저 본다**(규칙과 이유 — 공유 카드·`openGraph` 병합·색인 여부·JSON-LD·기수 정보 시험·`llms.txt`·Vercel 봇 확인·네이버 Alt 경고·IndexNow·검색엔진 등록·커스텀 도메인 연결 절차). 네이버·구글이 무엇을 보는지는 [`docs/SEARCH_CRITERIA.md`](docs/SEARCH_CRITERIA.md). 그 문서를 안 열어도 어기면 안 되는 것만 여기 둔다:

- **판단은 `lib/seo.ts` 한 곳이다.** 색인 여부(`isIndexable`·`isProgramIndexable`·`isEpisodeIndexable`)는 `robots: noindex, follow` 와 sitemap 제외를 **같이** 건다 — 하나만 하면 어긋난다.
- **`openGraph` 를 정의하는 페이지는 `openGraphBase(locale)` 를 펼치는 것으로 시작한다** — metadata 가 얕게 병합돼 `og:site_name`·`og:locale` 이 조용히 빠진다.
- **JSON-LD 는 화면에 이미 있는 것만 옮긴다.** `ItemList` 에는 `found` 인 사람만.
- **언어 없는 경로를 리터럴로 적지 않는다** — `links.ts` 의 경로 함수가 canonical·hreflang·sitemap 의 한 벌이다.
- **기수 정보 시험(`SEASON_FACTS_TRIAL`, 나는 솔로 10·11·20기 — 16기는 12-07 에 뺐다)이 12월 중순 결과를 볼 때까지** 기수를 더하거나 다른 기수 소개에 날짜를 넣지 않는다. 넓힌 제목(`출연진 · 인스타 · 최종 커플`)은 되살리지 않는다.
- **sitemap 의 `lastmod` 를 빌드 시각으로 바꾸지 않는다** — IndexNow 가 매시간 전 주소를 다시 보내게 된다.
- **기수 상세 머리글의 프로그램 이름을 빼지 않는다.** `site.name` 은 프로그램 이름이 아니다.
- **홈 제목·설명문을 자주 바꾸지 않는다**(네이버가 불이익으로 적었다). **파비콘은 96px 한 장** — 같은 `rel` 이 둘이면 네이버가 반영을 못 한다. 한국어 기수·회차 제목과 기수 상세 머리글은 `나솔사계`(짧은 이름, 설명문·JSON-LD 는 정식 이름). 카드 출신 줄은 한 줄 — 나는 솔로 기수 우선, 나솔사계 출신은 특집 이름(`getEarlierAppearances`).
- **네이버 "Alt 속성 누락" 은 고치지 않는다**(사용자 결정) — 장식·옆 글자와 같은 말을 하는 그림은 `alt=""` 가 맞다.
- **도메인은 `lib/site.ts` 한 곳이다.** 옮길 때는 `docs/SEO.md` 의 "커스텀 도메인을 연결할 때" 순서를 따른다.

### 디자인 — [`docs/DESIGN.md`](docs/DESIGN.md)

**화면의 모양을 고치기 전에 [`docs/DESIGN.md`](docs/DESIGN.md) 를 먼저 본다**(화면 폭·여백, 시안 D, 홈·프로그램·기수 상세·모음 화면의 판, 출연진 카드, 색, 면·활자·움직임, 브랜드). 반려된 안과 그 이유가 거기 있다 — 새 안을 내기 전에 같은 안이 반려된 적 있는지 먼저 찾는다. 그 문서를 안 열어도 어기면 안 되는 것만 여기 둔다:

- **흑백이 기본이고 유채색은 셋, 자리가 못박혀 있다** — `--verified`(앰버)는 확인된 핸들, `--live`(빨강)는 방영 중 점(과 탭의 투표 열림 점), `--couple`(장미색)은 커플 하트. 예외는 홈 머리글의 빛·포스터 없는 판, 회차 글 본문, 솔로나라 화면뿐이다. 강조·CTA 로 번지게 하지 말 것.
- **색면 포스터풍(굵은 디스플레이 서체 + 강한 색면 + 거대한 숫자)으로 가지 않는다** — 반복해서 반려됐다.
- **출연진 카드는 사진 위에 글자를 얹지 않는다** — 위 사진 칸 · 아래 글 칸 · 경계의 흰 가명 명찰이다.
- **화면 폭은 `max-w-[1280px]` 컨테이너 + `gutter` 여백이다.** `max-w-screen-sm` 을 되살리지 않는다. 폭·열 수를 바꾸면 `next/image` 의 `sizes`(`POSTER_SIZES`·`CARD_SIZES`)를 같이 고친다.
- **면은 그림자(`shadow-soft`·`shadow-lifted`), 눌림은 `lift`·`press`, 포커스는 `focus-ring` 이다.** 모서리 반경 12~16px, 전환 180~220ms.
- **브랜드 이름은 손으로 적지 않고 `BrandName` 을 쓴다.** 마크는 도형(`BRAND_MARK_PATHS`)이고 언어를 안 탄다. satori 위의 색은 `BRAND_IMAGE_COLORS` 라 `globals.css` 와 함께 고친다.
- **상단 바는 워드마크 · (한국어 넓은 화면만) `홈 · 게시판 · 투표`·로그인 · 언어 · 테마다**(2026-12-12). 프로그램·모음 화면 링크는 걸지 않는다(반려). 휴대폰은 같은 셋이 아래 탭 바다.

### 게시판 — [`docs/BOARD.md`](docs/BOARD.md)

**게시판을 손대기 전에 [`docs/BOARD.md`](docs/BOARD.md) 를 먼저 본다**(정한 것·화면·표·API·로그인 설정·로컬 실행·배포 순서). 진행은 [`docs/BACKLOG.md`](docs/BACKLOG.md) "게시판" 표 한 곳이다.

- **게시판 목록·글은 "전 페이지 정적" 의 유일한 예외다** — 요청마다 서버가 API 에서 읽어 그린다(캐시 없음, 2026-12-12 사용자 결정 — 쓴 글이 새로고침하면 바로 보여야 한다). 검색엔진·애드센스도 글을 HTML 로 받는다. 다른 화면으로 넓히지 않는다.
- **쓰기는 카카오·네이버·구글 로그인만** — API 가 `app_metadata.provider` 로 막는다(이메일 가입은 관리자 로그인 때문에 Supabase 에서 못 끈다). 카카오·네이버의 이름·사진은 화면에 내지 않고 닉네임만 낸다.
- **지운 글은 30일, 운영자가 내린 글은 90일 뒤 완전히 지운다**(`nukko-admin-api/app/board_purge.py`) — 처리방침의 약속이라 기한을 바꾸면 `privacy.board3` 세 언어부터.
- **API 관리자 경로(`/admin/*`)는 `ADMIN_USER_IDS` 에 든 사용자만 통과한다** — "로그인만 되면 관리자" 로 되돌리지 않는다(같은 Supabase 에 소셜 로그인이 열려 있다). 신고·탈퇴 처리 절차는 `OPERATIONS.md` "게시판 신고·탈퇴".
- 키·시크릿은 Supabase 대시보드에만 둔다. 카카오 앱은 비즈 앱이어야 한다(Supabase 가 이메일 동의를 늘 요청 — 아니면 KOE205).

### 운영 — [`docs/OPERATIONS.md`](docs/OPERATIONS.md)

**배포·계정·삭제 요청·직업과 나이·회차별 정리·광고·시청자 투표·검색을 손대기 전에 [`docs/OPERATIONS.md`](docs/OPERATIONS.md) 를 먼저 본다.** 그 문서를 안 열어도 어기면 안 되는 것만 여기 둔다:

- **사이트가 갑자기 503 이면 Vercel 팀 예산($1 + "Pause production deployments")부터 본다.** 같은 팀의 keywi 와 한도를 함께 쓴다. 월정액 추가 기능·Priority projects·Flat Rate CDN 은 켜지 않는다. 미리보기는 짓지 않고, 운영에서 "문서만 바뀐 커밋 건너뛰기" 를 되살리지 않는다.
- **계정을 채우기 전에 `src/data/README.md` 의 "계정 검증 방법" 을 읽고, 인스타 페이지를 직접 열어 확인한다.** 명단은 한국어 자료로 교차 확인한다.
- **삭제 요청은 계정과 사진(기수 소개의 그 문장까지)을 함께 내린다.** `searching` 으로 되돌리지 않는다. 연락처(`CONTACT_EMAIL`)를 옮길 때는 주소를 먼저 만든다.
- **직업은 방송 자막 그대로, 방송이 가린 회사 이름(`S전자` 등)은 풀지 않는다** — 번역도 가린 채로. 방송 뒤 근황은 직업에 넣지 않는다.
- **기수 소개의 방송 뒤 소식은 본인이 공개한 것만, 날짜를 박은 과거형으로.** 논란·의혹은 싣지 않는다(사용자가 실으라고 하면 싣는다).
- **회차 글은 형식을 바꾸지 않는다**(결론 먼저 · 사람 카드 · 해요체). 방송에 나온 것은 방송된 대로, 방송 밖(커뮤니티·소문·근황)은 싣지 않는다. 회차마다 출처 기사(`sources`)를 적고, 작성·수정 날짜는 DB 트리거가 매긴다 — 손으로 고치지 않는다. 글 머리에는 방송일만 둔다. 같은 방송일의 회차를 둘 만들지 않는다. 네이버 블로그에 같은 문장을 올리지 않는다. 회차 글을 만드는 방법(AI 초안 → 운영자 검토)은 `/about` 이 말한다 — 방식이 바뀌면 그 절부터 고친다.
- **광고는 페이지가 `<AutoAds />` 를 직접 건다 — 콘텐츠가 있는 화면만.** 광고를 떼거나 바꾸면 `/privacy` 의 문장부터 고친다. 전면 광고(vignette)는 끈다.
- **시청자 투표는 [`docs/VOTE.md`](docs/VOTE.md) 다.** 로그인·쿠키 없이 브라우저 토큰 + IP HMAC 상한이고, 방식을 바꾸면 `/privacy` 의 `visitor4`·`processor` 부터 고친다. 브라우저에서 API 를 부르는 데이터는 TanStack Query 쿼리 파일로 둔다.
- **검색에 퍼지 매칭을 넣지 않는다** — 가명이 한 글자씩만 달라 엉뚱한 사람이 딸려 온다.
- **알고 남겨 둔 것**(안 쓰는 shadcn export, 읽는 곳 없는 `Program.type`·`CastMember.gender` 등)은 `docs/OPERATIONS.md` 의 "알고 남긴 것" 에 있다 — 리뷰에서 "발견" 으로 다시 올리지 않는다.

## Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

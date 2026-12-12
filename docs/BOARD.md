# 게시판

마지막 갱신: 2026-12-12

프로그램마다 하나씩 있는 시청자 게시판의 규칙·구조·설정. **진행 상황(어디까지 했나·남은 일)은 [`BACKLOG.md`](BACKLOG.md) "콘텐츠 — 게시판" 한 곳**이고, 경위는 [HISTORY §77](history/2026-12.md).

## 왜 만들었나 (사용자 결정, 2026-12-11)

목적은 둘이다. **사용자 활성화**(인스타만 보고 나가지 않게, 다시 오게)와 **애드센스 통과**(네 번 "가치 없는 콘텐츠"). 게시판이 없으면 애드센스를 통과할 길이 없다는 게 사용자 판단이다 — "관리 안 되는 글이 판정을 나쁘게 한다" 는 우려는 한 번 말했고 결정됐다. 그래서 글 페이지가 검색엔진·심사 로봇에게 HTML 로 보여야 한다(아래 "글 페이지는 서버가 그린다").

## 정한 것

- **프로그램마다 게시판 하나**(나는 솔로·나솔사계·솔로지옥·계약결혼·돌싱N모솔). 기수 말머리·기수별 게시판은 없다. 게시판 목록은 DB 의 프로그램 목록을 따라가서 프로그램을 더하면 다음 배포에 저절로 생긴다.
- **읽기는 로그인 없이, 쓰기·댓글·좋아요·신고는 로그인**. 카카오·네이버·구글뿐이다(이메일 가입은 API 가 막는다 — 관리자 로그인이 이메일이라 Supabase 에서 끌 수 없다).
- 처음 로그인하면 **게시판 닉네임**을 정한다(2~12자, 대소문자만 다른 중복 금지, `운영자·관리자·누꼬` 류 금지). 카카오·네이버·구글의 이름·사진은 화면 어디에도 내지 않는다.
- 첫 버전: 글·목록(최신·인기)·읽기·내 글 수정/삭제·신고 + 댓글(답글 한 단계)·좋아요(글·댓글)·사진(글 4장, 댓글 1장)·닉네임.
- **한국어 화면만** 있다(투표와 같다). `/en/…/board` 는 404. 정책 문서(이용약관·처리방침)는 세 언어.
- **투표를 성별로 나누지 않는다**(남자는 솔로녀만 등) — 성별을 받을 길이 없고(구글은 안 주고, 카카오는 심사 항목) 로그인을 붙이면 참여가 준다. 투표는 그대로 로그인 없이(사용자 결정, 12-11).

## 화면

시안은 [`mockups/board/`](mockups/board/) — `list-light-dark.png`(목록, 승인) · `post.png`(글·댓글, 승인) · `login.png` · `tab-flow.png`(아래 탭 바 흐름, 승인) · `desktop-entry.png`·`desktop-entry-2.png`(넓은 화면 입구 아홉, 반려) · `desktop-entry-chosen.png`(넓은 화면 입구, 승인).

- **목록**: 블라인드·업비트 라운지형. 한 글 = 프로필 원(닉네임 첫 글자) + 닉네임 · 시간 / 굵은 제목 / 본문 두 줄 / 좋아요·댓글·조회. 사진 있는 글만 오른쪽 68px 정사각 썸네일(넓은 화면 88px). 카드·명찰 없음 — 명찰안을 골랐다가 "명찰 빼고, 목록 사진이 너무 크다" 로 바꿨다. 위에 `최신`·`인기` 탭, 휴대폰은 떠 있는 글쓰기 버튼.
- **글**: 작성자 줄 → 제목 → 본문 → 사진 → 좋아요 줄 → 굵은 띠 → 댓글(답글 들여쓰기, 글쓴이 댓글에 `작성자`). ⋯ 메뉴는 내 글이면 수정·삭제, 남의 글이면 신고. 휴대폰은 맨 아래 고정 댓글 입력창.
- **넓은 화면(lg)은 두 단**: 왼쪽 목록·글 판(`rounded-2xl bg-card shadow-soft`), 오른쪽 300px 고정 사이드바(게시판 카드 — 포스터·이름·글쓰기·로그인 상태 / 이번 주 인기글 5). 규칙 판은 뺐다(2026-12-12, 사용자 결정 — 금지 글은 이용약관에 있고, 신고 창도 약관을 가리킨다). 휴대폰 화면을 가운데 늘린 꼴은 반려됐다(12-11). 넓은 화면에서는 떠 있는 버튼·고정 입력창을 숨기고 입력창은 댓글 끝에 놓인다. 글쓰기는 사이드바 없이 가운데 판 하나.
- **로그인 창**: 휴대폰은 아래에서 올라오는 판. 버튼은 각 회사 브랜드 색(카카오 노랑·네이버 초록·구글 흰 바탕) — **흑백 원칙의 예외**다(로그인 버튼은 회사 가이드를 따라야 한다). 창 아래에 이용약관·처리방침 링크.

### 입구 — 아래 탭 바 + 상단 바 (2026-12-11·12 결정, 2026-12-12 만듦)

게시판 입구가 안 보인다는 지적으로 정했다. 반려된 입구: 기수 화면 **명단 아래 최근 글 판**("누가 내려서 들어가냐"), 프로그램 화면의 게시판 한 줄(지금 있는 것 — 약하다).

- **휴대폰 화면 아래에 탭 바 셋: `홈 · 게시판 · 투표`**(사용자 확정). `출연진` 탭(→ "지금 방영 중" 화면)을 넣은 넷째 안은 홈과 겹쳐서 쓰지 않는다.
- **탭은 언제 눌러도 같은 화면이다** — "보던 프로그램을 따라가는" 규칙은 처음 홈으로 온 사람에게 프로그램이 없어서 버렸다.
  - `홈` → `/ko`(지금 홈).
  - `게시판` → **`/ko/board` 게시판 홈(새 화면)**. 위에 칩 줄 `전체 · 나는 솔로 · 나솔사계 · 솔로지옥 · 계약결혼 · 돌싱N모솔`, 처음엔 `전체`(모든 프로그램 글이 섞이고 글마다 프로그램 이름). 칩을 누르면 `/ko/<program>/board`, 칩 줄은 각 게시판 위에도 그대로 둔다.
  - `투표` → `/ko/vote`(지금 화면, 위 프로그램 탭 그대로). 투표가 열려 있으면 탭에 점.
- 어느 탭이 켜지나: 홈·프로그램·기수 화면 = 홈, 게시판·글 = 게시판, 투표 = 투표. 소개·FAQ 등은 없음.
- **글 화면(⑥)은 탭 바 대신 댓글 입력창**, 글쓰기 화면도 탭 바 없음.
- **기수 화면의 투표 고정 버튼(`VoteBar`)은 뺀다**(탭 바와 자리가 겹치고 투표 탭이 대신한다). 머리글의 투표 판(`VoteCard`)은 그대로. 게시판의 떠 있는 글쓰기는 탭 바 위로 올린다.
- **영어·일본어 화면엔 탭 바가 없다**(게시판·투표가 한국어만).
- **넓은 화면(lg)은 탭 바 대신 상단 바다**(2026-12-12 사용자 선택, `desktop-entry-chosen.png`): 워드마크 옆 왼쪽에 `홈 · 게시판 · 투표`, 오른쪽에 `로그인`(로그인하면 `○○ 님` — 누르면 닉네임 바꾸기·로그아웃) · 언어 · 테마. 검색창·글쓰기 버튼은 넣지 않는다(사용자가 뺐다). 반려된 안 여덟과 이유는 [DESIGN](DESIGN.md) "상단 바". "상단 바는 워드마크·언어·테마만" 규칙을 이때 바꿨다.
- **어느 화면이 어느 탭인지·탭 바를 걷는 화면은 `lib/links.ts` 의 `navSection`·`hidesTabBar` 한 곳이다.** 투표 점은 `lib/vote.ts` `hasOpenVote`(빌드 때 `votableEpisode` 기준 — 실제로 열렸는지는 API 가 정한다).
- 이건 승인된 홈·기수 화면 모두에 걸리는 변화다 — 만들 때 다른 부분은 건드리지 않는다.

## 구조

### 데이터 — Supabase 서울(`zxvibhpdpuswzsgaeijk`) 표 여섯, 모두 RLS 켬

`board_members`(user_id → auth.users, nickname, banned_at) · `board_posts`(program_id, author_id, title ≤80, body ≤5000, images ≤4, view_count, created/updated/deleted/hidden_at) · `board_comments`(post_id, parent_id **on delete set null**, image) · `board_post_likes` · `board_comment_likes` · `board_reports`(사유 enum, 한 사람이 같은 것 한 번). 정의는 `nukko-admin-api/schema.sql`. Storage 버킷 `board-images`(공개, 5MB, jpg·png·webp·gif, 경로 `<user_id>/<무작위>.ext`).

- 지우기는 **표시만**(deleted_at/hidden_at) — 신고 처리에 원문이 필요해서. **직접 지운 것 30일, 운영자가 내린 것 90일 뒤** 사진까지 완전히 지운다(`app/board_purge.py`, 앱 안에서 하루 한 번). 처리방침 `privacy.board3` 의 약속이라 기한을 바꾸면 그 문장(세 언어)부터 고친다.
- 좋아요·댓글 수는 저장하지 않고 센다.

### API — nukko-admin-api `app/routers/board.py` (PR #90, 아직 운영에 없음)

- 읽기(로그인 없음): `GET /board/{program}/posts?sort=latest|popular&page`(20개씩) · `GET /board/posts?sort&page`(모든 게시판 — 게시판 홈 `전체`, 2026-12-12) · `GET /board/posts/{id}`(댓글 포함) · `POST /board/posts/{id}/view`.
- 쓰기(로그인): `GET/PUT /board/me`(닉네임) · `POST /board/{program}/posts` · `PATCH/DELETE /board/posts/{id}` · `GET /board/posts/{id}/me` · `POST /board/posts/{id}/comments` · `DELETE /board/comments/{id}` · `PUT/DELETE` 좋아요(글·댓글) · `POST /board/reports` · `POST /board/images`.
- 로그인 확인은 Supabase JWKS, `app_metadata.provider` 가 `kakao`·`google`·`custom:naver` 인 것만(`app/auth.py` `require_member`).
- **요청 하나에 SQL 한 문장**, 투표와 같은 데운 연결(`app/database.py` `run_visitor`).
- 막는 것: 시간당 글 10·댓글 60, 전화번호 모양 차단, 남의 사진 붙이기 금지(본인 경로만), 자기 글 좋아요 금지, 차단된 사람은 쓰기·좋아요·신고 불가.
- 관리(`app/routers/board_admin.py`, 2026-12-12): `GET /admin/board/reports?state=open|done`(같은 글·댓글의 신고는 한 줄) · `POST /admin/board/{posts|comments}/{id}/hide|unhide|dismiss`(내리면 그 신고는 처리로) · `GET /admin/board/members?q=`(닉네임 일부·사용자 id) · `PUT/DELETE /admin/board/members/{id}/ban` · `DELETE /admin/board/members/{id}`(탈퇴 — 로그인 계정을 지워 글·댓글·좋아요·신고가 줄줄이 지워지고, 그 사람 사진 폴더와 그 글에 달린 남의 댓글 사진까지 지운다). 누꼬를 다시 빌드하지 않는다.
- **관리자 경로는 `.env` 의 `ADMIN_USER_IDS` 에 든 사용자만**(2026-12-12, PR #91) — 그전엔 유효한 Supabase 토큰이면 누구나 통과했는데, 이메일 가입·게시판 소셜 로그인이 같은 프로젝트에 열려 있어 아무나 `/admin` 을 부를 수 있었다. 비어 있으면 아무도 못 쓴다.
- 알고 남긴 것: 조회수는 로그인 없이 올라가서 부풀릴 수 있다 — 인기 순위에 안 쓰므로 둔다.

### 사이트 — whosthat `feat/board-ui`

- 경로: `/ko/board`(게시판 홈 — `전체` + 프로그램 칩, `revalidate=60`) · `/ko/<program>/board`(목록, `revalidate=60`, 위에 같은 칩 줄) · `/ko/<program>/board/<postId>`(글, `revalidate=300`, `generateStaticParams` 는 `[]` — 첫 요청 때 그린다) · `/ko/<program>/board/write`(`?edit=` 수정, noindex). 글 주소가 다른 프로그램이면 맞는 주소로 308.
- **쓴 사람은 바로 본다**(2026-12-12): 목록(60초)·글(300초)은 Vercel 이 들고 있는 페이지라, 글·댓글을 쓰거나 고치거나 지우면 서버 액션 `refreshBoard`(`lib/board-actions.ts`)가 `updateTag` 로 목록 전부와 그 글의 캐시를 비운다. 없을 때는 쓴 글이 1분쯤 목록에 안 보였다. 좋아요는 비우지 않는다. 
- **보는 사람에게는 실시간이다**(2026-12-12): 목록 첫 쪽과 글은 서버가 그린(캐시라 묵었을 수 있는) 것을 먼저 보여 주고 브라우저가 곧바로 API 에서 새로 읽는다(`initialDataUpdatedAt: 0`). 서버 캐시는 검색엔진이 읽는 HTML 과 첫 그림용이다. 목록·글을 열 때마다 API 를 한 번 부른다 — OCI 서버가 받는다(Vercel 함수가 아니다). 오른쪽 사이드바 인기글만 서버 캐시 그대로다.
- **글 페이지는 서버가 그린다** — "전 페이지 정적" 의 첫 예외([ARCHITECTURE](ARCHITECTURE.md)). API 가 죽어도 캐시해 둔 페이지는 뜬다. 좋아요·내 상태·로그인처럼 사람마다 다른 것만 브라우저가 TanStack Query 로 읽는다(`lib/board-queries.ts`).
- 색인: `lib/seo.ts` — 글은 본문 + 보이는 댓글이 200자 이상이면 색인, 게시판 목록은 글 5개 이상이면 색인. 나머지는 `noindex, follow`.
- 로그인: `lib/supabase.ts`(공개 URL·publishable 키가 코드에 박혀 있다 — 공개 값), PKCE, 세션은 localStorage. `components/board-auth.tsx` 가 로그인 창·닉네임 창.
- **로그인 상태는 한국어 화면 전체가 하나다** — `BoardAuthProvider` 가 레이아웃(`app/[lang]/layout.tsx`)에서 한국어 화면을 감싼다(상단 바의 로그인 때문). 그 대신 **supabase-js 는 로그인 흔적(localStorage `sb-…-auth-token`)이 있을 때만 받는다** — 로그인한 적 없는 방문자 대부분에게 무게를 싣지 않으려는 것이다(`board-auth.tsx` `hasAuthTrace`). 로그인 창의 버튼을 누를 때는 그때 받는다.
- 파일: `components/board-{auth,list,post,write,sidebar,chips,write-button}.tsx` · `components/site-sections.tsx`(탭 바·상단 바 셋) · `components/header-account.tsx`(상단 바 로그인) · `lib/board.ts`(상수·시간 표기) · `lib/board-queries.ts` · `lib/links.ts`(`boardHref` 등·`termsHref`) · `lib/data.ts`(`getBoardPosts`·`getBoardPost`) · 사전 `board` 절.
- 프로그램 화면의 게시판 줄은 **뺐다**(2026-12-12, 사용자 결정) — 탭 바·상단 바·칩 줄이 같은 입구다.
- 광고(`AutoAds`)는 게시판에 아직 안 건다 — 관리 화면이 운영에 오른 뒤에(BACKLOG 9).

### 관리자 — nukko-admin `/board` (`feat/board-admin`, 2026-12-12)

- 프로그램 목록 화면 오른쪽 위 `게시판 관리`. 위는 **신고**(처리 안 한 것 / 처리한 것) — 글·댓글마다 본문·사진·쓴 사람·사유·내용과 `내리기`(되살리기)·`신고 넘기기`·`쓴 사람 차단`. 아래는 **회원 찾기**(닉네임 일부·사용자 id) — `차단`·`탈퇴 처리`. 처리 절차는 [OPERATIONS](OPERATIONS.md) "게시판 신고·탈퇴".
- 저장 대기 수(`반영 안 된 저장 N건`)를 올리지 않는다 — 게시판은 빌드에 굽지 않는다(`lib/api.ts` `countsAsSave`).

### 정책 문서

- **이용약관 `/terms`**(새로, 세 언어 — 원문 한국어): 가입(만 14세 이상, 사칭 닉네임 금지), 금지 글(타인 신상·비공개 계정, 확인 안 된 소문으로 깎아내리기, 욕설·혐오·성적 대상화, 광고·도배·저작물 통째), 글의 권리(쓴 사람), 운영자 조치(삭제·이용 제한·권리 침해 요청 시 30일 임시조치), 탈퇴(메일), 책임, 변경 7일 전 공지. 푸터·사이트맵에 넣었다.
- **처리방침**: "방문자 정보" 첫 문장을 "읽기는 로그인 없이" 로, 새 절 "게시판 회원"(받는 것·남는 것·30/90일·localStorage·만 14세), "맡기는 곳" 에 Supabase 서울·카카오·네이버·구글.
- 시행일은 둘 다 `2026년 12월 11일` 로 적어 뒀다 — **실제 배포하는 날로 바꾼다**. 법률 검토를 거친 문서는 아니다.
- **만 14세 이상만 가입**(사용자가 Claude 에게 판단을 맡겼다, 12-11) — 개인정보보호법상 만 14세 미만은 법정대리인 동의가 필요하고, 누꼬는 그 동의를 받고 확인할 장치가 없다. 그래서 받지 않는 쪽이 맞다. 연령을 확인하는 장치는 두지 않고 약관·로그인 안내로 고지한다(국내 커뮤니티의 흔한 방식).
- **지운 글 보관 30일 / 운영자가 내린 글 90일**(같은 날 Claude 판단) — 처리 목적을 이루면 바로 지우는 게 원칙이지만, 지운 직후에도 신고·명예훼손 분쟁(정보통신망법 임시조치가 최대 30일)을 처리하려면 원문이 잠시 필요하다. 직접 지운 글은 그 기간인 30일, 규칙 위반으로 내린 글은 이의 제기·반복 위반 확인이 길어질 수 있어 90일. 그 사이엔 화면·검색 어디에도 나오지 않고 운영자만 본다. 수사기관 요청 등 법이 따로 정한 보관 사유가 생기면 그때 처리방침에 더한다.

## 로그인 설정 — 어디에 무엇이 있나

콜백은 셋 다 `https://zxvibhpdpuswzsgaeijk.supabase.co/auth/v1/callback`. 키·시크릿은 Supabase 대시보드에만 있다(저장소·채팅에 없다).

| 공급자 | 콘솔 | 상태 |
|---|---|---|
| 카카오 | Kakao Developers 앱 `누꼬`(ID 1689783) | **비즈 앱**(개인 개발자) — Supabase 가 이메일 동의(`account_email`)를 늘 요청해서 비즈 앱이 아니면 KOE205 로 막힌다. 동의항목 닉네임·프로필 사진·이메일 모두 **선택**. Redirect URI 등록, Client Secret 사용 |
| 구글 | Google Cloud 프로젝트 `nukko`(ID `avid-streamer-517405-g1`), OAuth 클라이언트 `nukko-web` | **프로덕션 게시**. 동의 화면에 홈·처리방침·승인 도메인 `nukko.net`. 지원 이메일은 사용자 구글 계정(나중에 그룹 주소로 바꿀 수 있다). 계정 선택 화면에 Supabase 주소가 보인다 — 바꾸려면 Supabase 커스텀 도메인(유료) |
| 네이버 | 네이버 개발자센터 앱 `누꼬` | **"개발 중" — 멤버만 로그인된다. 검수 요청이 남았다**(사이트에 네이버 버튼이 실제로 붙은 뒤에 받는다). 별명·프로필 사진·이메일 모두 선택. 서비스 URL `https://nukko.net`, PC·모바일 웹. 로고는 아직 안 올렸다 |
| Supabase | Auth → Providers | kakao · google · `custom:naver`(OIDC 자동 발견, issuer `https://nid.naver.com`, scope `openid`, 이메일 없이 허용). URL Configuration: Site URL `https://www.nukko.net`, Redirect `https://www.nukko.net/**`·`http://localhost:3000/**` |

## 로컬에서 돌리기

```bash
# API — nukko-admin-api, feat/board-api 브랜치. .env 는 서울(아래)
./venv/bin/uvicorn app.main:app --port 8000
# 사이트 — whosthat
pnpm dev
```

- **개발과 빌드의 API 가 갈라져 있다**(2026-12-12, 이 컴퓨터의 파일 — git 에 안 올린다): `.env` 는 로컬 API(`pnpm dev`), `.env.production` 은 운영 API(`pnpm build`, `.env` 를 덮어쓴다). Vercel 은 프로젝트 환경변수. 관리자(nukko-admin)도 같다. 게시판 경로는 nukko-admin-api 가 `feat/board-api` 브랜치일 때만 있다.

- 운영 API 에는 아직 `/board` 가 없어서 **로컬 API 를 띄워야** 게시판이 뜬다(DB 는 운영 서울 DB 를 그대로 쓴다 — 표는 이미 있다).
- **다른 컴퓨터의 `nukko-admin-api/.env` 는 아직 뭄바이일 수 있다** — `DATABASE_URL`(`postgresql+asyncpg://postgres.zxvibhpdpuswzsgaeijk:…@aws-1-ap-northeast-2.pooler.supabase.com:5432/postgres`)·`SUPABASE_URL=https://zxvibhpdpuswzsgaeijk.supabase.co`·`SUPABASE_SECRET_KEY`(서울 `sb_secret_…`, 대시보드 Settings → API Keys)로 바꾼다. 관리자 `nukko-admin/.env.local` 도 서울 URL·publishable 키로.
- **로컬 API 를 띄운 채 `pnpm build` 를 돌리지 않는다** — 빌드가 페이지마다 동시에 불러 Supabase 세션 풀러 상한(15)을 채우고, 운영 API 도 같은 풀러를 쓴다(2026-12-12 에 한 번 걸렸다, HISTORY §78). 화면 확인은 `pnpm dev` 로 한다.
- 로그인은 카카오·구글은 localhost 로 돌아올 수 있지만 **네이버는 앱에 nukko.net 만** 있어 운영에서만 끝까지 된다.
- 시험 글·시험 사용자는 2026-12-11 에 모두 지웠다(게시판 표 행 0).

## 배포 순서

1. **관리자 잠금(nukko-admin-api PR #91, `main` 으로)을 먼저** — Supabase 대시보드 Authentication → Users 에서 관리자 계정 UID 를 보고, OCI `.env` 에 `ADMIN_USER_IDS=<UID>` 를 **넣은 뒤** 머지·`git pull`·재시작한다. 거꾸로 하면 관리자 화면이 403 으로 잠긴다. 관리자 화면에서 저장이 되는지 본다.
2. API: PR #90 머지 → OCI 에서 `git pull` → `./venv/bin/python -c "import app.main"` → 재시작 → `curl https://api.nukko.net/board/i-am-solo/posts`.
3. 관리자: nukko-admin `feat/board-admin` → main(Vercel 이 배포). `게시판 관리` 가 빈 목록으로 뜨는지 본다.
4. 사이트: `feat/board-ui` → dev → main PR. 약관·처리방침 시행일을 그날로.
5. 네이버 검수 요청(로고 포함). 통과 전엔 네이버 로그인이 멤버만 된다.
6. 배포 뒤 며칠 Vercel 함수 사용량(글 페이지 ISR)을 본다 — 팀 예산 $1.

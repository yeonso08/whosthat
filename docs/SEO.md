# 검색 노출 — 누꼬의 규칙

검색엔진·AI 검색에 보이는 것(canonical·hreflang·sitemap·robots·OG 이미지·JSON-LD·`llms.txt`·IndexNow·도메인 연결)을 **고치기 전에 이 문서를 먼저 본다.** 판단을 내리는 코드는 `src/lib/seo.ts` 한 곳이다.

- 이 문서는 **우리가 정한 규칙과 그 이유**다. 2026-12-04 에 `CLAUDE.md` 의 "검색 노출" 절을 그대로 옮겨 왔다 — `CLAUDE.md` 가 매 세션 통째로 읽혀서, 고칠 때만 필요한 긴 절을 떼어 냈다(`VOTE.md` 와 같은 방식).
- **바깥 기준**(네이버·구글이 공식으로 말한 것, 실측, 추정)은 [`SEARCH_CRITERIA.md`](SEARCH_CRITERIA.md) 다. 기준이 바뀌면 그쪽을, 우리 규칙이 바뀌면 이쪽을 고친다.
- 회차 글의 출처·작성일(`Article`)은 [`OPERATIONS.md`](OPERATIONS.md) 의 "회차별 정리", 광고를 거는 화면의 기준은 같은 문서의 "광고" 절에 있다 — 그 기능과 함께 바뀌는 규칙이라 거기 둔다.


배관(canonical·hreflang·sitemap·robots·OG 이미지)은 처음부터 있었고, 남은 구멍은 2026-08-21 에 메웠다. 새 화면을 붙일 때 걸리는 건 아래 넷이다.

- **공유 카드는 `lib/og.tsx` 의 `ogImageResponse()` 한 판이다.** 라우트는 글자 넷(언어·활자 크기·작은 줄·큰 줄·현황)만 고르고 판·색·폰트 서브셋은 안 만진다. 두 라우트가 각자 그리던 시절엔 90줄 중 85줄이 같았는데, 어긋나도 링크를 실제로 공유해 보기 전까지 안 보인다. 활자 크기가 두 벌인 건 큰 줄에 뭐가 오느냐가 달라서다 — 홈은 문장, 기수는 `33기` 한 덩어리다.
- **`openGraph` 를 정의하는 페이지는 `openGraphBase(locale)` 를 펼치는 것으로 시작한다.** Next 의 metadata 는 얕게 병합돼서, 페이지가 `openGraph` 를 정의하는 순간 레이아웃의 `openGraph` 가 **통째로** 덮인다 — `og:site_name`·`og:locale`·`og:locale:alternate` 가 조용히 빠진다. 화면에선 안 보이고 공유 카드에서만 드러나서 늦게 발견된다(기수·정책 세 페이지가 실제로 그 상태였다). **`opengraph-image` 가 없는 세그먼트에서 `openGraph` 를 정의하면 `images` 도 직접 넣는다** — 위 세그먼트의 카드가 따라오지 않는다. 회차 글이 그래서 그림 없이 공유되고 있었다(2026-12-04, 지금은 기수 카드를 빌린다 — `seasonOgImageHref`). `twitter` 도 같이 덮이니 `card` 와 함께 적는다.
- **색인 여부는 `isIndexable(season)`·`isProgramIndexable(program)` 로 정하고, 두 곳에 함께 건다.** 명단이 빈 기수는 화면에 "명단 정리 중" 한 문장뿐이라 크롤러가 soft 404 로 읽고, 그 판정은 그 페이지로 끝나지 않고 사이트 전체 평가로 번진다. 그래서 `robots: noindex, follow`(기수 상세의 `generateMetadata`)와 sitemap 제외를 **같이** 한다 — 하나만 하면 어느 쪽으로든 어긋난다. noindex 페이지를 sitemap 으로 제출하면 Search Console 이 오류로 잡고, sitemap 에서만 빼면 홈의 링크를 타고 그대로 색인된다. 명단이 들어오면 저절로 돌아온다.
- **JSON-LD 는 화면에 이미 있는 것만 옮긴다.** 홈은 `WebSite`(검색 결과에 도메인 대신 사이트 이름을 쓸지 Google 이 여기를 본다)와 `Organization`(운영 주체 — 이름·로고(`/apple-icon`)·연락처(삭제·정정 창구)·`sameAs`(`lib/site.ts` 의 `OFFICIAL_CHANNELS`, 실제로 운영하는 채널만), 2026-11-20), 나머지는 `BreadcrumbList`, 기수 상세는 거기에 `ItemList` 가 더 붙는다. **탐색경로는 화면마다 길이가 다르다** — 정책 두 페이지는 `홈 › 이 페이지` 두 칸, 기수 상세는 `홈 › 나는 솔로 › 33기` 세 칸이다. `breadcrumbSchema(locale, ...trail)` 이 홈 칸을 알아서 앞에 놓으므로 쓰는 쪽은 그 뒤만 적는다. **`ItemList` 에는 `found` 인 사람만 넣는다** — 못 찾은 사람은 이을 `sameAs` 가 없어서 "사람이 있다"는 주장만 남고, 그건 화면에 없는 말을 마크업으로 더하는 것이다. 삭제 요청으로 계정을 내리면 마크업도 함께 사라진다(데이터에서 나오므로 따로 손댈 게 없다).
- **언어 없는 경로를 리터럴로 적지 말 것.** canonical·hreflang·sitemap 이 같은 문자열을 봐야 한다 — `links.ts` 의 `programPath()`·`seasonPath()`·`TAKEDOWN_PATH`·`PRIVACY_PATH` 가 그 한 벌이고, 언어를 앞에 붙이는 것도 `localePath()` 하나다. 예전엔 `languageAlternates("/takedown")` 과 sitemap 의 `["/takedown", "/privacy"]` 가 각자 적혀 있었다 — 경로를 바꾸면 화면 링크만 따라오고 canonical 은 옛 주소를 가리키는데, 그건 화면에서 끝내 안 보인다.
- **정책 두 페이지의 metadata 는 `policyMetadata(locale, page)` 다.** 둘은 제목·설명만 다르고 나머지가 같아서, 각자 적어 두면 한쪽만 고치게 된다. 새 정책 페이지를 붙이면 `seo.ts` 의 `POLICY_PATHS` 에 한 줄 더한다.
- **기수 정보(방송 기간 날짜·최종 커플·`TVSeason`)는 나는 솔로 10·11·20기에서만 시험 중이다**(2026-11-16, `lib/seo.ts` 의 `SEASON_FACTS_TRIAL`). 16기도 시험 쪽이었는데 2026-12-07 에 빼서 일반 기수 모양(머리글·검색 설명·소개 문단 월 단위)으로 되돌렸다 — 직업을 채워 검색 설명이 바뀌고 소식 검색이 섞여 판단에 못 쓴다(사용자 결정, `HISTORY §58`). 나머지는 비교군이다 — **12월 중순 결과를 보기 전에 기수를 더하거나 다른 기수 소개 문단에 날짜를 넣지 말 것**(비교가 깨진다). **넓힌 제목(`출연진 · 인스타 · 최종 커플`)은 2026-12-01 에 되돌렸다** — 시험 네 기수의 네이버 클릭률이 모두 떨어지고 노출만 늘었다. 제목을 다시 넓히지 말 것. 판단 기준은 `docs/PROGRESS.md`, 경위와 고치기 전 출처 표는 `docs/HISTORY.md` §17.
- **기수 상세 머리글의 프로그램 이름을 빼지 말 것.** 제목은 `나는 솔로 33기 출연진 인스타` 인데 본문에는 `33기` 와 가명뿐이라 프로그램 이름이 한 글자도 없던 적이 있다 — 주 검색어를 본문이 뒷받침하지 못하는 상태였다. 프로그램 화면과 같은 구조(프로그램 이름 한 줄 + 큰 제목)다.
- **사이트 이름은 워드마크(`BRAND_WORDMARK`, `누꼬`/`nukko`) 하나, `site.name` 은 홈 제목이다.** `og:site_name`·`WebSite.name`·탐색경로 첫 칸·title.template 꼬리는 워드마크를 쓰고, `site.name`(`누꼬 — 예능 출연진 인스타`)은 홈 `<title>`·`og:title` 과 `WebSite.alternateName` 에만 쓴다(2026-12-07, [HISTORY §54](history/2026-12.md)). 예전엔 `site.name` 하나가 둘 다 맡아서 네이버 검색 결과의 사이트 이름 자리에 홈 제목이 통째로 떴다 — 제목과 같은 말이 두 번이다. **홈 제목은 `누꼬` 하나로 줄이지 않는다** — 이름만으로 알아보는 사이트가 아니라, 무엇을 하는 곳인지 말하는 자리가 홈 제목뿐이다. `site.name` 에 프로그램 이름을 넣지 않는다 — 프로그램이 하나였을 땐 `나는 솔로 출연진 인스타` 였고, 프로그램이 둘이 되는 순간 사이트가 자기 이름으로 거짓말을 하게 됐다. 프로그램 이름은 프로그램·기수 화면의 제목이 진다(둘 다 `title: { absolute }` 라 사이트 이름이 뒤에 또 붙지 않는다). 네이버의 이름 자리("사이트 브랜드")는 로봇이 자동으로 뽑고 사이트가 정할 수 없다([서치어드바이저 FAQ](https://searchadvisor.naver.com/guide/faq-branding)) — 바꿀 수 있는 건 읽어 가는 재료뿐이다.

**`/llms.txt`·`/llms-full.txt` 는 sitemap 과 같은 방식이다**(2026-11-20, `lib/llms.ts`). 빌드 때 데이터로 굽고(`force-static`), 싣는 화면은 `isProgramIndexable`·`isIndexable` 로 sitemap 과 같이 거른다. 한국어 원문 한 벌이다.
- **인스타 핸들을 싣지 않는다.** 일반인 수백 명의 계정을 한 파일로 묶으면 통째로 긁어 가기 쉬운 목록이 된다 — 계정은 기수 화면이 한 기수씩 말한다.
- **방송 기간 날짜를 싣지 않는다** — 기수 정보 시험(`SEASON_FACTS_TRIAL`)의 비교군이 깨진다. 시험이 끝나면 다시 본다.
- 주요 AI 검색이 이 파일을 읽는다는 공식 확인은 아직 없다. 점검 도구(GEO 진단)의 빈칸을 메우는 값싼 장치로 둔 것이다.

**외부 점검 도구가 403·0점을 내면 Vercel 의 봇 확인부터 의심한다**(2026-11-20). 데이터센터에서 도는 점검기는 Vercel 의 기본 완화(`x-vercel-mitigated: challenge`, 제목 `Vercel Security Checkpoint`)에 걸려 진짜 페이지 대신 확인 화면을 채점한다 — GEO·보안 헤더·구조화 데이터 세 결과가 한꺼번에 그렇게 나왔다. 프로젝트 방화벽 규칙은 없고, 진짜 크롤러(공식 IP 대역)와 일반 요청은 200 이다. 구조화 데이터는 Google 리치 결과 테스트·`validator.schema.org`, 헤더는 `curl -sI` 로 직접 본다.

**네이버 서치어드바이저의 "Alt 속성 누락" 은 고치지 않는다**(2026-12-04, 사용자 결정 — 기수 상세·프로그램 화면 22개). 걸린 건 일부러 비운 `alt=""` 다: 흐린 포스터 빛(장식, `aria-hidden` 상자 안), 기수 이름 옆 작은 포스터(옆에 프로그램 이름이 글자로 있다), 앞 기수 판 얼굴 원(링크 안에 글자가 있다), 투표 후보 사진(옆에 가명이 있다). W3C 지침대로 장식이거나 옆 글자와 같은 말을 하는 그림은 비우는 게 정석이다 — 채우면 스크린리더가 같은 말을 두 번 읽고 링크 이름이 길어진다. 네이버 진단은 이 구분 없이 빈 값을 다 세고, 색인 제외·수집 제한은 없다. **정보를 주는 그림(출연진 카드 사진 `{alias} 사진`, 프로그램 포스터 `{program} 포스터`)에는 설명을 단다** — 새 이미지를 붙일 때 이 둘 중 어느 쪽인지로 정한다.

**`/rss.xml` 은 최신 회차 글 50편을 본문까지 담는다**(2026-12-07, `lib/rss.ts`). 네이버 서치어드바이저가 최신 글은 "본문 전체를 포함하여" RSS 로 내라고 권하고, 제출된 RSS 를 "콘텐츠 피드" 로 주기적으로 다시 찾는다. 사이트맵과 같은 기준(`isProgramIndexable`·`isIndexable`·`isEpisodeIndexable`)으로 거르고, 제목은 페이지 `<title>` 과 같은 `episodeMetaTitle` 이다. 서치어드바이저 "요청 → RSS 제출" 에 전체 URL(`https://www.nukko.net/rss.xml`)로 낸다 — 보안문자를 물어서 사람이 넣는다. **글 수를 크게 늘리지 않는다** — 네이버는 10MB 를 넘거나 응답이 느리면 제출을 막는다(50편 약 210KB).

**한국어 기수·회차 제목은 프로그램 짧은 이름을 쓴다**(2026-12-07, `seo.ts` 의 `titleProgramName`, 사용자 결정). `나는 솔로, 그 후 사랑은 계속된다` 가 들어가면 솔로민박 제목이 45자, 회차 글 제목이 65자까지 갔다 — 네이버는 과도하게 긴 제목을 불이익으로 적었다. `<title>`·`og:title` 만 `나솔사계` 이고, 설명문·머리글·탐색경로·JSON-LD 는 정식 이름 그대로다(검색엔진에 정식 이름도 보이게). 영어·일본어는 정식 이름이 짧고 짧은 이름으로 줄이면 `I Am SOLO` 가 빠져서 그대로다.

**홈 설명문은 80자 안이고, 홈 제목·설명문은 자주 바꾸지 않는다**(2026-12-07). 서치어드바이저 "사이트 간단 체크" 가 메인 제목 40자·설명 80자 이내를 권하고, 콘텐츠 마크업 가이드는 "검색 노출만을 위하여 … 자주 변경하는 경우" 를 불이익으로 적었다. 홈 설명문은 AI 사이트 브리핑의 "출처설명" 재료이기도 하다(`docs/SEARCH_CRITERIA.md`).

**파비콘은 96px 한 장이다**(2026-12-07, `app/icon.tsx`). 네이버 검색 결과가 파비콘을 키워서 보여 주고 96px 이상을 권한다. **크기별로 `rel="icon"` 을 여러 장 내지 않는다** — 네이버는 같은 `rel` 이 둘 이상이면 반영이 안 될 수 있다고 적었다. 우선순위는 `shortcut icon` → `icon` → `/favicon.ico` → `apple-touch-icon` 이다.

**IndexNow 가 바뀐 페이지를 Bing·네이버에 알린다**(2026-11-03, `scripts/indexnow.mjs` + `.github/workflows/indexnow.yml`). 구글은 IndexNow 를 안 받아서 sitemap 그대로다. DuckDuckGo 는 제출 창구가 없고 Bing 색인을 쓴다 — DuckDuckGo 노출을 늘리려면 Bing 을 본다.
- **보내는 건 빌드가 아니라 한 시간마다 도는 Actions 다.** 빌드 중에 보내면 크롤러가 아직 옛 화면을 받아 간다. "사이트에 반영" 이 Deploy Hook 이라 GitHub 가 배포의 끝을 모르므로, 라이브 sitemap 을 지난번 스냅숏과 비교해 `lastmod` 가 바뀐 주소만 보낸다. **그래서 sitemap 의 `lastmod` 를 빌드 시각으로 바꾸지 말 것** — 매시간 전 주소를 다시 보내게 되고, 바뀌지 않은 주소를 계속 보내면 엔진이 그 신호를 믿지 않는다.
- **키는 두 곳이 짝이다** — `public/<키>.txt`(내용이 키 그대로)와 스크립트의 `KEY`. 한쪽만 바꾸면 엔진이 403 을 준다. 도메인을 옮기면 스크립트의 `HOST` 도 같이 고친다(`lib/site.ts` 를 못 읽는 Node 스크립트라 따로 적혀 있다).

**검색엔진 등록(Google Search Console·네이버 서치어드바이저·Bing Webmaster Tools)은 커스텀 도메인을 연결한 뒤에 한다.** 코드가 아니라 운영이고, 검증과 색인이 호스트네임 단위로 쌓여서 순서를 바꾸면 같은 일을 두 번 한다. 경위는 `docs/HISTORY.md` §3. 이 프로젝트는 2026-08-24 에 실제로 밟았다 — 절차는 바로 아래에 있고, 다음에 도메인을 옮길 때도 같은 순서를 따른다.

## 커스텀 도메인을 연결할 때

**코드는 고칠 게 없다.** `lib/site.ts` 가 도메인을 정하는 유일한 곳이고, canonical·hreflang·sitemap·robots·JSON-LD·OG 이미지가 전부 그 값을 따라간다. 할 일은 Vercel 설정과 검색엔진 콘솔 쪽이다.

1. **`NEXT_PUBLIC_SITE_URL` 을 Production 환경변수로 준다**(`https://www.nukko.net`). **"Primary 도메인 지정" 같은 설정은 Vercel 에 없다** — `VERCEL_PROJECT_PRODUCTION_URL` 은 [문서](https://vercel.com/docs/environment-variables/system-environment-variables)대로 **"가장 짧은 커스텀 도메인"을 자동으로** 고른다. apex 와 `www` 를 함께 등록하면 짧은 쪽은 언제나 apex 인데, apex 는 `www` 로 308 하는 리다이렉트 전용이라 그대로 두면 canonical·sitemap 이 **열면 딴 데로 튕기는 주소**를 가리킨다. 그래서 이 프로젝트는 자동값에 기대지 않고 못박는다 — `NEXT_PUBLIC_SITE_URL` 은 원래 "Vercel 밖에 배포할 때"용이었지만, 이 구성에서는 Vercel 위에서도 필요하다.
2. **배포 후 `curl https://<새도메인>/sitemap.xml` 로 `<loc>` 을 확인한다.** 여기가 옛 도메인으로 나오면 프로젝트 설정에서 시스템 환경변수 접근이 꺼진 것이다(`lib/site.ts` 주석). 이건 에러 없이 조용히 틀리는 종류라 눈으로 봐야 안다.
3. **그 다음이 검색엔진 등록이다.** 세 곳 다 등록 → sitemap 제출 순이다. `.vercel.app` 을 GSC 에 이미 등록해 뒀다면 주소 변경 도구를 쓰고, 안 했다면 새 도메인만 새로 등록하면 된다. 네이버는 주소 변경 도구가 없어서 어느 쪽이든 새로 등록이다.
4. **소유 확인 코드가 필요하면 `metadata.verification` 이다**(루트 레이아웃). 구글은 도메인 속성 + DNS TXT 라 코드에 안 남지만, 네이버는 DNS 방식이 없어서 붙어 있다 — 값은 `lib/site.ts` 의 `NAVER_SITE_VERIFICATION`. **Bing 은 "Import from Google Search Console"** 을 쓰면 구글 쪽 확인을 그대로 물려받아서 코드도 새 값도 필요 없다 — 그게 안 될 때만 네이버처럼 메타 태그 방식으로 간다. 세 곳 다 HTML 파일 업로드 방식도 받는데, 그건 `public/` 에 그대로 넣으면 된다.

배포 후 확인은 `validator.schema.org`(타입을 안 가린다)와 `search.google.com/test/rich-results`(탐색경로만 잡힌다 — `WebSite`·`ItemList` 가 여기서 안 보이는 건 정상이다) 두 곳이다.

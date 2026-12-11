# 문서 지도

누꼬의 문서는 **종류**로 나뉜다. 사실 하나는 한 문서에만 적고, 다른 문서는 거기로 링크한다 — 같은 사실을 두 곳에 적으면 한쪽만 고쳐져 어긋난다(2026-12-04, 이미 쓴 회차 글을 할 일로 안내한 사고가 그렇게 났다).

## 종류별

| 종류 | 무엇을 담나 | 문서 | 언제 고치나 |
|---|---|---|---|
| **상황판** | 지금 상태 · 날짜 걸린 일 · 결정 대기 — 한 화면 | [`PROGRESS.md`](PROGRESS.md) | 상태가 바뀔 때마다 |
| **백로그** | 할 일·지켜보는 것의 자세한 내용(영역별) | [`BACKLOG.md`](BACKLOG.md) | 일이 생기거나 끝날 때 |
| **절차서**(runbook) | 반복하는 일의 순서와 "어디까지 했나" | [`WEEKLY.md`](WEEKLY.md)(매주 회차 글) · [`DAILY_LOG.md`](DAILY_LOG.md)(노션 운영 일지) · [`../src/data/README.md`](../src/data/README.md)(계정 검증·사진·프로그램 추가) · [`../marketing/블로그.md`](../marketing/블로그.md)(블로그 글·에디터) | 할 때마다 진행 표, 방법이 바뀌면 본문 |
| **규칙** | 앞으로도 지킬 것과 그 이유 | [`../CLAUDE.md`](../CLAUDE.md)(꼭 지킬 것 요약) · [`ARCHITECTURE.md`](ARCHITECTURE.md)(구조·프로그램·언어·데이터 흐름) · [`CODE_STYLE.md`](CODE_STYLE.md) · [`DATA.md`](DATA.md) · [`DESIGN.md`](DESIGN.md) · [`SEO.md`](SEO.md) · [`OPERATIONS.md`](OPERATIONS.md) · [`VOTE.md`](VOTE.md) · [`BOARD.md`](BOARD.md) · [`SECURITY.md`](SECURITY.md) | 규칙이 생기거나 바뀔 때 |
| **조사** | 외부 기준을 원문으로 정리한 것 | [`SEARCH_CRITERIA.md`](SEARCH_CRITERIA.md) · [`../PLANNING.md`](../PLANNING.md)(기획·법적 유의) | 다시 조사할 때 |
| **기록** | 끝난 일의 경위(날짜순, 덧붙이지 않고 새로 쓴다) | [`HISTORY.md`](HISTORY.md) → [`history/`](history/) · [`../marketing/누꼬_홍보_진행일지.md`](../marketing/누꼬_홍보_진행일지.md)(홍보·매주 글 일지) | 일이 끝날 때 |

## 이럴 땐 여기

| 묻는 것 | 먼저 볼 곳 |
|---|---|
| 지금 뭐 해야 해? | [`PROGRESS.md`](PROGRESS.md) "날짜가 걸린 일" → [`WEEKLY.md`](WEEKLY.md) "어디까지 썼나" |
| 이번 주 회차 글 썼어? | [`WEEKLY.md`](WEEKLY.md) "어디까지 썼나" — 일지까지 갈 필요 없다 |
| 이건 왜 이렇게 돼 있어? | 주제 규칙 문서(`DESIGN`·`SEO`·`OPERATIONS`) → 경위는 [`HISTORY.md`](HISTORY.md) 목차 |
| 이 안은 반려된 적 있나? | [`DESIGN.md`](DESIGN.md) 의 반려 이력 |
| 계정을 올려도 되나? | [`DATA.md`](DATA.md) → 절차는 [`../src/data/README.md`](../src/data/README.md) "계정 검증 방법" |
| 새 화면·프로그램·언어·DB 표를 더하려면? | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| 코드는 어떻게 써야 하나? | [`CODE_STYLE.md`](CODE_STYLE.md) — 요약은 `CLAUDE.md` "꼭 지킬 것" |
| 블로그에 뭘 올렸지? | [`../marketing/블로그.md`](../marketing/블로그.md) "발행 목록" |
| 숫자(방문자·유입)는? | [`PROGRESS.md`](PROGRESS.md) "지금 상태" · 날마다는 `scripts/daily-metrics.sh` |

## 어디에 적나

일을 끝냈으면:

1. **상황판에서 지운다** — `PROGRESS.md` 의 줄과 `BACKLOG.md` 의 항목. 줄 친(`~~완료~~`) 항목을 남기지 않는다.
2. **경위는 기록으로** — 그 달 `history/` 파일 끝에 다음 § 번호로. 예전 절에 덧붙이지 않는다.
3. **규칙이 나왔으면 규칙 문서로** — 경위가 아니라 "앞으로 이렇게 한다" 는 문장이면 주제 문서에, 어기면 사고가 나는 한 줄이면 `CLAUDE.md` 요약에도.
4. **반복하는 일이면 절차서의 진행 표를 고친다** — `WEEKLY.md` "어디까지 썼나" 처럼.
5. 홍보·블로그면 `marketing/` 의 일지와 블로그 발행 목록에도.

`PROGRESS.md` 와 `WEEKLY.md` 의 "마지막 갱신" 날짜를 함께 옮긴다.

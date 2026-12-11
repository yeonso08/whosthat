/**
 * 게시판의 표기·상수. 목록·글·글쓰기가 클라이언트 컴포넌트라 이 파일은 사전도 데이터도 읽지
 * 않는다(`vote.ts` 와 같은 이유).
 */

/** 글 하나에 붙이는 사진 수. API(`BoardPostIn.images`)·DB(`board_posts.images`) 상한과 같다. */
export const MAX_POST_IMAGES = 4;

/** 글 제목·본문·댓글 길이. API·DB 의 상한과 같다 — 화면이 먼저 막아 헛걸음을 없앤다. */
export const TITLE_MAX = 80;
export const BODY_MAX = 5000;
export const COMMENT_MAX = 1000;

/** 이 시간이 지나면 "3일 전" 대신 날짜를 적는다 — 오래된 글의 "40일 전" 은 셈을 시킨다. */
const RELATIVE_DAYS = 7;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** `방금`·`12분 전`·`3시간 전`·`2일 전`·`12월 3일`(해가 다르면 `2025. 12. 3.`). */
export function formatBoardTime(iso: string, locale: string, now = Date.now()): string {
  const then = Date.parse(iso);
  const elapsed = Math.max(0, now - then);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (elapsed < MINUTE) return relative.format(0, "second");
  if (elapsed < HOUR) return relative.format(-Math.floor(elapsed / MINUTE), "minute");
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), "hour");
  if (elapsed < RELATIVE_DAYS * DAY) return relative.format(-Math.floor(elapsed / DAY), "day");
  const sameYear = new Date(then).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat(locale, {
    year: sameYear ? undefined : "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Seoul",
  }).format(then);
}

/** `1,204` — 좋아요·댓글·조회 수. */
export function formatCount(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** 프로필 원에 넣는 글자 — 닉네임 첫 글자. 프로필 사진은 아직 없다. */
export function avatarLetter(nickname: string): string {
  return Array.from(nickname)[0] ?? "";
}

/** 답글을 원 댓글 바로 아래에 모은다. API 는 등록순으로 주고 답글은 한 단계뿐이다. */
export function threadComments<T extends { id: number; parentId: number | null }>(comments: T[]): T[] {
  const replies = new Map<number, T[]>();
  for (const comment of comments) {
    if (comment.parentId !== null) {
      replies.set(comment.parentId, [...(replies.get(comment.parentId) ?? []), comment]);
    }
  }
  return comments
    .filter((comment) => comment.parentId === null)
    .flatMap((comment) => [comment, ...(replies.get(comment.id) ?? [])]);
}

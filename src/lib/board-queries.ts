/**
 * 게시판을 브라우저에서 부르는 쿼리·요청 — 키와 불러오기를 한 곳에 둔다(`vote-queries.ts` 와
 * 같은 자리). 쓰기 뒤에는 `BOARD_QUERY_ROOT` 아래를 다시 부르게 해 화면의 목록·글이 함께 바뀐다.
 *
 * 주소의 뿌리(`api`)는 서버 컴포넌트가 `boardApiUrl()` 로 만들어 prop 으로 넘긴다.
 */
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import type {
  BoardMe,
  BoardMyState,
  BoardPost,
  BoardPostPage,
  BoardReportReason,
  BoardSort,
} from "@/lib/types";

export const BOARD_QUERY_ROOT = "board";

/** API 가 돌려준 문장(한국어)을 그대로 화면에 낸다 — "이미 쓰는 닉네임입니다" 같은 것. */
export class BoardError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const response = await fetch(url, {
    ...rest,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(rest.body && !(rest.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
  });
  if (!response.ok) {
    const detail = await response.json().then(
      (body: { detail?: unknown }) => (typeof body.detail === "string" ? body.detail : ""),
      () => "",
    );
    throw new BoardError(detail, response.status);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/**
 * 목록. 최신 첫 쪽은 서버가 그려 둔 것을 `initialData` 로 받는다. `programId` 가 `null` 이면
 * 모든 게시판의 글(게시판 홈의 `전체`)이다.
 */
export function boardListQuery(api: string, programId: string | null, sort: BoardSort) {
  const list = programId === null ? "posts" : `${programId}/posts`;
  return infiniteQueryOptions({
    queryKey: [BOARD_QUERY_ROOT, "list", programId ?? "all", sort],
    queryFn: ({ pageParam, signal }) =>
      request<BoardPostPage>(`${api}/${list}?sort=${sort}&page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
  });
}

/** 글 하나. 서버가 그린 것(캐시라 몇 분 늦을 수 있다)을 받고 곧바로 새로 읽는다(`initialDataUpdatedAt: 0`). */
export function boardPostQuery(api: string, postId: number) {
  return queryOptions({
    queryKey: [BOARD_QUERY_ROOT, "post", postId],
    queryFn: ({ signal }) => request<BoardPost>(`${api}/posts/${postId}`, { signal }),
  });
}

export function boardMeQuery(api: string, token: string | undefined) {
  return queryOptions({
    queryKey: [BOARD_QUERY_ROOT, "me", token],
    queryFn: ({ signal }) => request<BoardMe>(`${api}/me`, { signal, token }),
    enabled: token !== undefined,
  });
}

export function boardMyStateQuery(api: string, postId: number, token: string | undefined) {
  return queryOptions({
    queryKey: [BOARD_QUERY_ROOT, "my-state", postId, token],
    queryFn: ({ signal }) => request<BoardMyState>(`${api}/posts/${postId}/me`, { signal, token }),
    enabled: token !== undefined,
  });
}

export function setNickname(api: string, token: string, nickname: string) {
  return request<BoardMe>(`${api}/me`, { method: "PUT", token, body: JSON.stringify({ nickname }) });
}

export type PostInput = { title: string; body: string; images: string[] };

export function createPost(api: string, token: string, programId: string, input: PostInput) {
  return request<{ id: number }>(`${api}/${programId}/posts`, {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });
}

export function updatePost(api: string, token: string, postId: number, input: PostInput) {
  return request<void>(`${api}/posts/${postId}`, { method: "PATCH", token, body: JSON.stringify(input) });
}

export function deletePost(api: string, token: string, postId: number) {
  return request<void>(`${api}/posts/${postId}`, { method: "DELETE", token });
}

export function createComment(
  api: string,
  token: string,
  postId: number,
  input: { body: string; parentId: number | null; image: string | null },
) {
  return request<{ id: number }>(`${api}/posts/${postId}/comments`, {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });
}

export function deleteComment(api: string, token: string, commentId: number) {
  return request<void>(`${api}/comments/${commentId}`, { method: "DELETE", token });
}

/** 좋아요 누르기·취소. 응답은 바뀐 뒤의 수다. */
export function setLike(api: string, token: string, target: "posts" | "comments", id: number, liked: boolean) {
  return request<{ liked: boolean; likeCount: number }>(`${api}/${target}/${id}/like`, {
    method: liked ? "PUT" : "DELETE",
    token,
  });
}

export function report(
  api: string,
  token: string,
  input: { postId?: number; commentId?: number; reason: BoardReportReason; detail?: string },
) {
  return request<void>(`${api}/reports`, { method: "POST", token, body: JSON.stringify(input) });
}

export function uploadImage(api: string, token: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  return request<{ url: string }>(`${api}/images`, { method: "POST", token, body: form });
}

/** 조회수 하나. 실패해도 화면은 모른 척한다. */
export function countView(api: string, postId: number) {
  return request<void>(`${api}/posts/${postId}/view`, { method: "POST" }).catch(() => undefined);
}

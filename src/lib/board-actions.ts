"use server";

import { updateTag } from "next/cache";
import { BOARD_LISTS_TAG, boardPostTag } from "@/lib/data";

/**
 * 글·댓글을 쓰거나 지운 사람이 **바로** 자기 글을 보게 한다. 게시판 목록(60초)·글(300초)은
 * Vercel 이 들고 있다가 다시 그리는 페이지라, 이걸 안 부르면 쓴 글이 그 시간만큼 목록에 안
 * 보였다(2026-12-12 사용자 보고). `updateTag` 는 다음 요청이 옛 페이지 대신 새로 그린 것을
 * 기다려 받게 하고, 브라우저가 들고 있던 화면 캐시도 비운다.
 *
 * 로그인 확인은 하지 않는다 — 하는 일이 캐시를 비우는 것뿐이라(다음 방문자가 API 를 한 번 더
 * 부른다) 막을 만한 값이 없다. 좋아요는 부르지 않는다: 숫자 하나 때문에 모든 목록을 비울 일은 아니다.
 */
export async function refreshBoard(postId?: number) {
  updateTag(BOARD_LISTS_TAG);
  if (postId !== undefined) updateTag(boardPostTag(postId));
}

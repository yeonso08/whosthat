"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Eye, Heart, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { BoardStrings } from "@/components/board-auth";
import { BoardWriteButton } from "@/components/board-write-button";
import { TAB_BAR_HEIGHT } from "@/components/site-sections";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { avatarLetter, formatBoardTime, formatCount } from "@/lib/board";
import { boardListQuery } from "@/lib/board-queries";
import { boardPostHref } from "@/lib/links";
import type { Locale } from "@/lib/locales";
import type { BoardPostPage, BoardPostSummary, BoardSort } from "@/lib/types";

type Props = {
  api: string;
  /** `null` 이면 게시판 홈의 `전체` — 모든 게시판의 글이 섞이고 글마다 프로그램 이름이 붙는다. */
  programId: string | null;
  /** 칩 줄과 같은 순서의 게시판들. 글쓰기(`전체` 에서 고르기)와 글의 프로그램 이름에 쓴다. */
  programs: { id: string; name: string }[];
  locale: Locale;
  strings: BoardStrings;
  /** 서버가 그려 둔 최신 첫 쪽. 검색엔진이 받는 HTML 도 이것이다. */
  initialLatest: BoardPostPage;
};

/** 떠 있는 글쓰기와 탭 바 사이(px). */
const WRITE_GAP = 14;

/** 목록 오른쪽 썸네일 — 시안의 68px 정사각, 넓은 화면은 88px. 큰 사진은 반려됐다(2026-12-11). */
const THUMB_SIZE = 88;

/**
 * 게시판 목록. 첫 화면(최신 1쪽)은 서버가 그린 것을 먼저 보여 주고(검색엔진도 이걸 읽는다)
 * 브라우저가 곧바로 API 에서 새로 읽는다. 탭을 바꾸거나 "더 보기" 도 브라우저가 부른다.
 */
export function BoardList({ api, programId, programs, locale, strings, initialLatest }: Props) {
  const [sort, setSort] = useState<BoardSort>("latest");
  const programNames = new Map(programs.map((program) => [program.id, program.name]));

  const query = useInfiniteQuery({
    ...boardListQuery(api, programId, sort),
    // 서버가 그린 첫 쪽은 Vercel 이 최대 1분 들고 있던 것이다. 그걸 먼저 보여 주고 곧바로 API 에서
    // 새로 읽는다(updatedAt 0 = 처음부터 오래된 것으로 본다) — 보는 사람에게는 실시간이다.
    ...(sort === "latest"
      ? { initialData: { pages: [initialLatest], pageParams: [1] }, initialDataUpdatedAt: 0 }
      : {}),
  });
  const posts = query.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      {/* 넓은 화면에서는 목록을 판 하나에 담는다 — 오른쪽 사이드바 판과 나란히 선다. */}
      <div className="lg:overflow-hidden lg:rounded-2xl lg:bg-card lg:shadow-soft">
        <Tabs value={sort} onValueChange={(value) => setSort(value as BoardSort)} className="gap-0">
          <div className="gutter border-b">
            <TabsList variant="line" className="h-auto gap-5 p-0">
              {(["latest", "popular"] as const).map((value) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="h-11 flex-none rounded-none border-0 px-0 text-[15px] font-bold tracking-[-0.02em] text-muted-foreground group-data-horizontal/tabs:after:bottom-0 data-active:text-foreground dark:data-active:bg-transparent"
                >
                  {strings[value]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>

        {query.isError && posts.length === 0 ? (
          <p className="gutter py-16 text-center text-[14px] text-muted-foreground">{strings.loadError}</p>
        ) : posts.length === 0 && !query.isPending ? (
          <p className="gutter py-16 text-center text-[14px] text-muted-foreground">
            {sort === "latest" ? strings.empty : strings.popularEmpty}
          </p>
        ) : (
          <ul>
            {posts.map((post) => (
              <li key={post.id} className="border-b lg:last:border-b-0">
                <BoardPostRow
                  post={post}
                  href={boardPostHref(locale, post.programId, post.id)}
                  programName={programId === null ? programNames.get(post.programId) : undefined}
                  locale={locale}
                  strings={strings}
                />
              </li>
            ))}
          </ul>
        )}

        {query.hasNextPage && (
          <div className="gutter flex justify-center py-6">
            <Button
              variant="outline"
              onClick={() => query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
              className="h-10 rounded-full px-6"
            >
              {strings.loadMore}
            </Button>
          </div>
        )}
      </div>

      {/* 글쓰기는 화면 아래 떠 있다 — 목록을 어디까지 내렸든 엄지 자리에 있어야 한다. 아래 탭 바
          위로 올라선다. 넓은 화면은 사이드바에 버튼이 있어 띄우지 않는다. */}
      <div
        className="pointer-events-none sticky z-10 mt-6 flex justify-end gutter lg:hidden"
        style={{ bottom: `calc(${TAB_BAR_HEIGHT + WRITE_GAP}px + env(safe-area-inset-bottom))` }}
      >
        <BoardWriteButton
          locale={locale}
          strings={strings}
          programId={programId ?? undefined}
          programs={programs}
          className="pointer-events-auto h-12 gap-1.5 rounded-full px-5 text-[15px] font-bold shadow-lifted"
        />
      </div>
    </>
  );
}

/**
 * 글 한 줄 — 작성자 줄 · 굵은 제목 · 본문 두 줄 · 좋아요·댓글·조회. 사진이 있는 글만 오른쪽에
 * 작은 정사각 썸네일이 붙는다(시안 d, 2026-12-11).
 */
function BoardPostRow({
  post,
  href,
  programName,
  locale,
  strings,
}: {
  post: BoardPostSummary;
  href: string;
  /** 게시판 홈 `전체` 에서만 — 어느 게시판 글인지 작성자 줄 끝에 단다. */
  programName?: string;
  locale: Locale;
  strings: BoardStrings;
}) {
  return (
    <Link href={href} className="focus-ring-cover gutter block py-[18px] transition-colors hover:bg-muted/40 lg:py-5">
      <div className="flex items-center gap-2 text-[13px]">
        <Avatar nickname={post.nickname} />
        <span className="font-bold">{post.nickname}</span>
        <time dateTime={post.createdAt} suppressHydrationWarning className="text-muted-foreground">
          · {formatBoardTime(post.createdAt, locale)}
        </time>
        {programName && <span className="ml-auto font-bold text-muted-foreground">{programName}</span>}
      </div>
      <div className="mt-2.5 flex gap-3.5">
        <div className="min-w-0 flex-1">
          <h2 className="text-[16.5px] leading-[1.4] font-bold tracking-[-0.01em] break-keep lg:text-[17px]">{post.title}</h2>
          {post.excerpt && (
            <p className="mt-1 line-clamp-2 text-[14px] leading-[1.55] break-keep text-muted-foreground">
              {post.excerpt}
            </p>
          )}
        </div>
        {post.thumbnail && (
          <Image
            src={post.thumbnail}
            alt=""
            width={THUMB_SIZE}
            height={THUMB_SIZE}
            className="size-[68px] flex-none rounded-[10px] object-cover lg:size-[88px] lg:rounded-xl"
          />
        )}
      </div>
      <PostCounts
        likes={post.likeCount}
        comments={post.commentCount}
        views={post.viewCount}
        locale={locale}
        strings={strings}
      />
    </Link>
  );
}

export function Avatar({ nickname, size = "sm" }: { nickname: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={`flex flex-none items-center justify-center rounded-full bg-muted font-bold text-muted-foreground ${
        size === "md" ? "size-9 text-[13px]" : "size-7 text-[12px]"
      }`}
    >
      {avatarLetter(nickname)}
    </span>
  );
}

function PostCounts({
  likes,
  comments,
  views,
  locale,
  strings,
}: {
  likes: number;
  comments: number;
  views: number;
  locale: Locale;
  strings: BoardStrings;
}) {
  const items = [
    { icon: Heart, label: strings.likes, value: likes },
    { icon: MessageCircle, label: strings.commentsLabel, value: comments },
    { icon: Eye, label: strings.views, value: views },
  ];
  return (
    <p className="mt-3 flex gap-5 font-lat text-[13px] font-semibold text-muted-foreground">
      {items.map(({ icon: Icon, label, value }) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <Icon aria-hidden className="size-[18px]" strokeWidth={1.8} />
          <span className="sr-only">{label}</span>
          {formatCount(value, locale)}
        </span>
      ))}
    </p>
  );
}

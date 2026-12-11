"use client";

import { PenLine } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBoardAuth, type BoardStrings } from "@/components/board-auth";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/board";
import { boardHref, boardPostHref, boardWriteHref } from "@/lib/links";
import type { Locale } from "@/lib/locales";
import { fill } from "@/lib/template";
import type { BoardPostSummary } from "@/lib/types";

type Props = {
  programId: string;
  programName: string;
  posterUrl?: string;
  locale: Locale;
  strings: BoardStrings;
  /** 최근 한 주 인기글. 서버가 그린다 — 검색엔진도 게시판 안의 다른 글로 건너간다. */
  popular: BoardPostSummary[];
};

/** 사이드바 인기글 수. 사이드바 한 화면에 규칙까지 들어가는 데서 멈춘다. */
const POPULAR_COUNT = 5;

/**
 * 넓은 화면의 오른쪽 단 — 게시판 카드(포스터·이름·글쓰기·로그인), 이번 주 인기글, 게시판
 * 규칙. **휴대폰에는 없다**: 휴대폰은 떠 있는 글쓰기 버튼과 인기 탭이 같은 일을 한다.
 * 넓은 화면에 휴대폰 화면을 가운데 세워 두면 "모바일을 늘린 것" 으로 반려됐다(2026-12-11).
 */
export function BoardSidebar({ programId, programName, posterUrl, locale, strings, popular }: Props) {
  const router = useRouter();
  const { token, me, requireMember, openNickname, signOut } = useBoardAuth();

  function write() {
    if (requireMember()) router.push(boardWriteHref(locale, programId));
  }

  return (
    <aside className="sticky top-6 hidden self-start lg:block">
      <section className="overflow-hidden rounded-2xl bg-card shadow-soft">
        <Link href={boardHref(locale, programId)} className="focus-ring-cover flex items-center gap-3.5 p-5">
          {posterUrl && (
            <Image
              src={posterUrl}
              alt=""
              width={44}
              height={66}
              className="h-[66px] w-[44px] flex-none rounded-md object-cover"
            />
          )}
          <span className="text-[17px] leading-[1.3] font-bold tracking-[-0.02em] break-keep">
            {fill(strings.heading, { program: programName })}
          </span>
        </Link>
        <div className="border-t px-5 py-4">
          <Button onClick={write} className="h-11 w-full gap-1.5 rounded-xl text-[15px] font-bold">
            <PenLine aria-hidden />
            {strings.write}
          </Button>
          {me?.nickname ? (
            <div className="mt-3 flex items-center justify-between text-[13px]">
              <button type="button" onClick={openNickname} className="focus-ring rounded-md font-bold">
                {fill(strings.signedInAs, { name: me.nickname })}
              </button>
              <button type="button" onClick={signOut} className="focus-ring rounded-md text-muted-foreground">
                {strings.logout}
              </button>
            </div>
          ) : (
            !token && (
              <p className="mt-3 text-[12.5px] leading-[1.6] break-keep text-muted-foreground">
                {strings.loginHint}{" "}
                <button
                  type="button"
                  onClick={requireMember}
                  className="focus-ring rounded-md font-bold text-foreground underline underline-offset-2"
                >
                  {strings.login}
                </button>
              </p>
            )
          )}
        </div>
      </section>

      <section className="mt-4 rounded-2xl bg-card p-5 shadow-soft">
        <h2 className="text-[15px] font-bold tracking-[-0.02em]">{strings.popularHeading}</h2>
        {popular.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">{strings.popularNone}</p>
        ) : (
          // 순위라서 번호를 단다 — 좋아요·댓글 순으로 줄 세운 목록이다.
          <ol className="mt-2">
            {popular.slice(0, POPULAR_COUNT).map((post, index) => (
              <li key={post.id}>
                <Link
                  href={boardPostHref(locale, programId, post.id)}
                  className="focus-ring group flex gap-3 rounded-md py-2 text-[14px] leading-[1.45]"
                >
                  <span className="w-4 flex-none font-lat font-bold text-muted-foreground">{index + 1}</span>
                  <span className="min-w-0 flex-1 break-keep group-hover:underline group-hover:underline-offset-2">
                    {post.title}
                    {post.commentCount > 0 && (
                      <span className="ml-1.5 font-lat text-[12.5px] font-semibold text-muted-foreground">
                        {formatCount(post.commentCount, locale)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mt-4 rounded-2xl bg-card p-5 shadow-soft">
        <h2 className="text-[15px] font-bold tracking-[-0.02em]">{strings.rulesHeading}</h2>
        <ul className="mt-2.5 grid gap-2 text-[13px] leading-[1.6] break-keep text-muted-foreground">
          {strings.rules.map((rule) => (
            <li key={rule} className="flex gap-2">
              <span aria-hidden>·</span>
              {rule}
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}

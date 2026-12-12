import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoardAccount } from "@/components/board-auth";
import { BoardChips } from "@/components/board-chips";
import { BoardList } from "@/components/board-list";
import { BoardSidebar } from "@/components/board-sidebar";
import { PageTitle } from "@/components/page-heading";
import { boardApiUrl, getBoardPosts, getPrograms } from "@/lib/data";
import { boardPrograms, getDictionary, isLocale } from "@/lib/i18n";
import { boardHomeHref } from "@/lib/links";
import { DEFAULT_LOCALE } from "@/lib/locales";
import { isBoardIndexable, openGraphBase } from "@/lib/seo";

/**
 * 요청마다 서버가 그린다 — 새로고침하면 방금 쓴 글이 바로 보인다(2026-12-12, 사용자 결정. 그전엔
 * 몇십 초~몇 분 들고 있던 페이지라 쓴 글이 늦게 보였다). `lib/data.ts` 의 게시판 fetch 도 `no-store`.
 */
export const dynamic = "force-dynamic";

/**
 * 게시판 홈 — 아래 탭 바·상단 바의 `게시판` 이 여는 곳(2026-12-11 결정, `docs/BOARD.md` "입구").
 * 모든 프로그램의 글이 섞인 `전체` 이고 글마다 프로그램 이름이 붙는다. 칩을 누르면 그 프로그램
 * 게시판으로 간다. **한국어 화면만 있다.**
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/board">): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== DEFAULT_LOCALE) return {};

  const dict = getDictionary(lang).board;
  const page = await getBoardPosts(null);
  const url = boardHomeHref(lang);
  return {
    title: { absolute: dict.homeMetaTitle },
    description: dict.homeDescription,
    alternates: { canonical: url },
    robots: isBoardIndexable(page) ? undefined : { index: false, follow: true },
    openGraph: { ...openGraphBase(lang), title: dict.homeMetaTitle, description: dict.homeDescription, url },
  };
}

export default async function Page({ params }: PageProps<"/[lang]/board">) {
  const { lang } = await params;
  if (!isLocale(lang) || lang !== DEFAULT_LOCALE) notFound();

  const dict = getDictionary(lang);
  const [initialLatest, popular, programs] = await Promise.all([
    getBoardPosts(null),
    getBoardPosts(null, "popular"),
    getPrograms().then((all) => boardPrograms(all, lang)),
  ]);

  return (
    <main className="mx-auto w-full max-w-[1120px]">
      <header className="gutter flex items-start justify-between gap-3 pt-6 pb-4 lg:pt-10 lg:pb-6">
        <PageTitle>{dict.board.homeHeading}</PageTitle>
        <div className="pt-2.5 lg:hidden">
          <BoardAccount strings={dict.board} />
        </div>
      </header>
      <div className="pb-3 lg:pb-5">
        <BoardChips locale={lang} allLabel={dict.board.all} programs={programs} current={null} />
      </div>
      <div className="lg:gutter lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8 lg:pb-16">
        <div className="min-w-0">
          <BoardList
            api={boardApiUrl()}
            programId={null}
            programs={programs}
            locale={lang}
            strings={dict.board}
            initialLatest={initialLatest}
          />
        </div>
        <BoardSidebar
          heading={dict.board.homeHeading}
          programs={programs}
          locale={lang}
          strings={dict.board}
          popular={popular.items}
        />
      </div>
    </main>
  );
}

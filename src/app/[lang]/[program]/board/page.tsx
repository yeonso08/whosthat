import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { BoardAccount } from "@/components/board-auth";
import { BoardChips } from "@/components/board-chips";
import { BoardList } from "@/components/board-list";
import { BoardSidebar } from "@/components/board-sidebar";
import { PageTitle } from "@/components/page-heading";
import { boardApiUrl, getBoardPosts, getProgram, getPrograms } from "@/lib/data";
import { boardPrograms, fill, getDictionary, isLocale, localizeProgramShortName } from "@/lib/i18n";
import { boardHref, programHref } from "@/lib/links";
import { DEFAULT_LOCALE } from "@/lib/locales";
import { isBoardIndexable, openGraphBase } from "@/lib/seo";

/**
 * 요청마다 서버가 그린다 — 새로고침하면 방금 쓴 글이 바로 보인다(2026-12-12, 사용자 결정. 그전엔
 * 몇십 초~몇 분 들고 있던 페이지라 쓴 글이 늦게 보였다). `lib/data.ts` 의 게시판 fetch 도 `no-store`.
 */
export const dynamic = "force-dynamic";

// 프로그램 게시판 — **한국어 화면만 있다**(글이 한국어다, 투표와 같다). `docs/BOARD.md`.

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[program]/board">): Promise<Metadata> {
  const { lang, program: programId } = await params;
  if (lang !== DEFAULT_LOCALE || !(await getProgram(programId))) return {};

  const dict = getDictionary(lang).board;
  const name = localizeProgramShortName(programId, lang);
  const page = await getBoardPosts(programId);
  const title = fill(dict.metaTitle, { program: name });
  const description = fill(dict.description, { program: name });
  const url = boardHref(lang, programId);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: isBoardIndexable(page) ? undefined : { index: false, follow: true },
    openGraph: { ...openGraphBase(lang), title, description, url },
  };
}

export default async function Page({ params }: PageProps<"/[lang]/[program]/board">) {
  const { lang, program: programId } = await params;
  if (!isLocale(lang) || lang !== DEFAULT_LOCALE) notFound();
  const program = await getProgram(programId);
  if (!program) notFound();

  const dict = getDictionary(lang);
  const programName = localizeProgramShortName(programId, lang);
  const [initialLatest, popular, programs] = await Promise.all([
    getBoardPosts(programId),
    getBoardPosts(programId, "popular"),
    getPrograms().then((all) => boardPrograms(all, lang)),
  ]);

  return (
    <>
      {/* 휴대폰은 한 줄 기둥, 넓은 화면은 목록 판 + 오른쪽 사이드바 두 단이다(`BoardSidebar`). */}
      <main className="mx-auto w-full max-w-[1120px]">
        <header className="gutter flex items-start justify-between gap-3 pt-6 pb-4 lg:pt-10 lg:pb-6">
          <div className="-ml-3 flex items-start gap-1">
            <BackLink href={programHref(lang, programId)} label={dict.nav.backPrevious} preferHistory />
            <PageTitle>{fill(dict.board.heading, { program: programName })}</PageTitle>
          </div>
          <div className="pt-2.5 lg:hidden">
            <BoardAccount strings={dict.board} />
          </div>
        </header>
        <div className="pb-3 lg:pb-5">
          <BoardChips locale={lang} allLabel={dict.board.all} programs={programs} current={programId} />
        </div>
        <div className="lg:gutter lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8 lg:pb-16">
          <div className="min-w-0">
            <BoardList
              api={boardApiUrl()}
              programId={programId}
              programs={programs}
              locale={lang}
              strings={dict.board}
              initialLatest={initialLatest}
            />
          </div>
          <BoardSidebar
            programId={programId}
            heading={fill(dict.board.heading, { program: programName })}
            programs={programs}
            posterUrl={program.posterUrl}
            locale={lang}
            strings={dict.board}
            popular={popular.items}
          />
        </div>
      </main>
    </>
  );
}

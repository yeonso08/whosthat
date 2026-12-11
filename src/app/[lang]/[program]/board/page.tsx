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
 * 목록을 다시 그리는 간격(초). 새 글이 이만큼 늦게 서버 HTML 에 오른다 — 사람이 보는 화면은
 * 탭·더 보기부터 브라우저가 API 를 바로 부르니, 늦는 건 첫 화면과 검색엔진뿐이다.
 */
export const revalidate = 60;

/**
 * 프로그램 게시판 — **한국어 화면만 있다**(글이 한국어다, 투표와 같다). 빌드 때 프로그램마다
 * 한 장 굽고, 그 뒤로는 `revalidate` 마다 Vercel 이 다시 그린다(`docs/BOARD.md`).
 */
export async function generateStaticParams({ params }: { params: { lang: string } }) {
  if (params.lang !== DEFAULT_LOCALE) return [];
  return (await getPrograms()).map((program) => ({ program: program.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[program]/board">): Promise<Metadata> {
  const { lang, program: programId } = await params;
  if (lang !== DEFAULT_LOCALE || !(await getProgram(programId))) return {};

  const dict = getDictionary(lang).board;
  const name = localizeProgramShortName(programId, lang);
  const page = await getBoardPosts(programId, revalidate);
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
    getBoardPosts(programId, revalidate),
    getBoardPosts(programId, revalidate, "popular"),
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

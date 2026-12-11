import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { BoardAuthProvider } from "@/components/board-auth";
import { BoardWrite } from "@/components/board-write";
import { PageTitle } from "@/components/page-heading";
import { boardApiUrl, getProgram, getPrograms } from "@/lib/data";
import { getDictionary, isLocale } from "@/lib/i18n";
import { boardHref, privacyHref, termsHref } from "@/lib/links";
import { DEFAULT_LOCALE } from "@/lib/locales";

/** 글쓰기 — 정적 껍데기. 누가 쓰는지·고칠 글은 브라우저가 정한다. 검색에는 안 낸다. */
export async function generateStaticParams({ params }: { params: { lang: string } }) {
  if (params.lang !== DEFAULT_LOCALE) return [];
  return (await getPrograms()).map((program) => ({ program: program.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[program]/board/write">): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== DEFAULT_LOCALE) return {};
  return {
    title: getDictionary(lang).board.writeTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: PageProps<"/[lang]/[program]/board/write">) {
  const { lang, program: programId } = await params;
  if (!isLocale(lang) || lang !== DEFAULT_LOCALE) notFound();
  if (!(await getProgram(programId))) notFound();

  const dict = getDictionary(lang);

  return (
    <BoardAuthProvider
      api={boardApiUrl()}
      strings={dict.board}
      termsHref={termsHref(lang)}
      privacyHref={privacyHref(lang)}
    >
      {/* 쓰는 화면은 사이드바 없이 가운데 판 하나 — 넓은 화면에서도 쓰는 일에만 눈이 가게 한다. */}
      <main className="mx-auto w-full max-w-[760px] lg:pb-16">
        <header className="gutter pt-6 pb-2 lg:pt-10">
          <div className="-ml-3 flex items-start gap-1">
            <BackLink href={boardHref(lang, programId)} label={dict.nav.backPrevious} preferHistory />
            <PageTitle>{dict.board.writeTitle}</PageTitle>
          </div>
        </header>
        {/* 주소의 `?edit=` 을 읽으므로 Suspense 안에 둔다 — 정적 껍데기는 그대로 굽힌다. */}
        <div className="lg:mx-8 lg:rounded-2xl lg:bg-card lg:pt-2 lg:shadow-soft">
          <Suspense>
            <BoardWrite api={boardApiUrl()} programId={programId} locale={lang} strings={dict.board} />
          </Suspense>
        </div>
      </main>
    </BoardAuthProvider>
  );
}

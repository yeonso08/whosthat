import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { BoardAuthProvider } from "@/components/board-auth";
import { BoardPostView } from "@/components/board-post";
import { BoardSidebar } from "@/components/board-sidebar";
import { boardApiUrl, getBoardPost, getBoardPosts, getProgram } from "@/lib/data";
import { fill, getDictionary, isLocale, localizeProgramShortName } from "@/lib/i18n";
import { boardHref, boardPostHref, privacyHref, termsHref } from "@/lib/links";
import { DEFAULT_LOCALE } from "@/lib/locales";
import { boardPostDescription, isBoardPostIndexable, openGraphBase } from "@/lib/seo";

/**
 * 글 페이지를 다시 그리는 간격(초). 사람이 보는 화면은 열자마자 브라우저가 글·댓글을 새로
 * 읽으니, 이 값은 검색엔진·애드센스 로봇이 받는 HTML 이 얼마나 늦어도 되는지다.
 */
export const revalidate = 300;

/** 빌드 때는 한 장도 굽지 않는다 — 처음 열린 때 그리고 캐시한다(글은 빌드 뒤에 생긴다). */
export function generateStaticParams() {
  return [];
}

async function load(params: PageProps<"/[lang]/[program]/board/[postId]">["params"]) {
  const { lang, program: programId, postId } = await params;
  const id = Number(postId);
  if (!isLocale(lang) || lang !== DEFAULT_LOCALE || !Number.isInteger(id) || id <= 0) return undefined;
  const post = await getBoardPost(id, revalidate);
  if (!post) return undefined;
  return { lang, programId, post };
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[program]/board/[postId]">): Promise<Metadata> {
  const loaded = await load(params);
  if (!loaded) return {};
  const { lang, post } = loaded;
  const board = fill(getDictionary(lang).board.heading, {
    program: localizeProgramShortName(post.programId, lang),
  });
  const title = `${post.title} — ${board}`;
  const description = boardPostDescription(post);
  const url = boardPostHref(lang, post.programId, post.id);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: isBoardPostIndexable(post) ? undefined : { index: false, follow: true },
    openGraph: {
      ...openGraphBase(lang),
      type: "article",
      title,
      description,
      url,
      ...(post.images[0] ? { images: [post.images[0]] } : {}),
    },
  };
}

export default async function Page({ params }: PageProps<"/[lang]/[program]/board/[postId]">) {
  const loaded = await load(params);
  if (!loaded) notFound();
  const { lang, programId, post } = loaded;
  // 다른 프로그램 주소로 들어오면 글이 있는 게시판 주소로 보낸다 — 주소 하나에 글 하나.
  if (post.programId !== programId) permanentRedirect(boardPostHref(lang, post.programId, post.id));

  const dict = getDictionary(lang);
  const programName = localizeProgramShortName(programId, lang);
  const [program, popular] = await Promise.all([
    getProgram(programId),
    getBoardPosts(programId, revalidate, "popular"),
  ]);

  return (
    <BoardAuthProvider
      api={boardApiUrl()}
      strings={dict.board}
      termsHref={termsHref(lang)}
      privacyHref={privacyHref(lang)}
    >
      <main className="mx-auto w-full max-w-[1120px]">
        <nav className="gutter pt-5 lg:pt-10 lg:pb-5">
          <Link
            href={boardHref(lang, programId)}
            className="focus-ring -ml-1 inline-flex items-center gap-0.5 rounded-md text-[15px] font-bold"
          >
            <ChevronLeft aria-hidden className="size-5 text-muted-foreground" />
            {fill(dict.board.heading, { program: programName })}
          </Link>
        </nav>
        <div className="lg:gutter lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8 lg:pb-16">
          <div className="min-w-0">
            <BoardPostView api={boardApiUrl()} locale={lang} strings={dict.board} initialPost={post} />
          </div>
          <BoardSidebar
            programId={programId}
            programName={programName}
            posterUrl={program?.posterUrl}
            locale={lang}
            strings={dict.board}
            popular={popular.items}
          />
        </div>
      </main>
    </BoardAuthProvider>
  );
}

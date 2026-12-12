import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { BoardPostView } from "@/components/board-post";
import { BoardSidebar } from "@/components/board-sidebar";
import { boardApiUrl, getBoardPost, getBoardPosts, getProgram, getPrograms } from "@/lib/data";
import { boardPrograms, fill, getDictionary, isLocale, localizeProgramShortName } from "@/lib/i18n";
import { boardHref, boardPostHref } from "@/lib/links";
import { DEFAULT_LOCALE } from "@/lib/locales";
import { boardPostDescription, isBoardPostIndexable, openGraphBase } from "@/lib/seo";

/**
 * 요청마다 서버가 그린다 — 새로고침하면 방금 쓴 글이 바로 보인다(2026-12-12, 사용자 결정. 그전엔
 * 몇십 초~몇 분 들고 있던 페이지라 쓴 글이 늦게 보였다). `lib/data.ts` 의 게시판 fetch 도 `no-store`.
 */
export const dynamic = "force-dynamic";

async function load(params: PageProps<"/[lang]/[program]/board/[postId]">["params"]) {
  const { lang, program: programId, postId } = await params;
  const id = Number(postId);
  if (!isLocale(lang) || lang !== DEFAULT_LOCALE || !Number.isInteger(id) || id <= 0) return undefined;
  const post = await getBoardPost(id);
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
  const [program, popular, programs] = await Promise.all([
    getProgram(programId),
    getBoardPosts(programId, "popular"),
    getPrograms().then((all) => boardPrograms(all, lang)),
  ]);

  return (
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
          heading={fill(dict.board.heading, { program: programName })}
          programs={programs}
          posterUrl={program?.posterUrl}
          locale={lang}
          strings={dict.board}
          popular={popular.items}
        />
      </div>
    </main>
  );
}

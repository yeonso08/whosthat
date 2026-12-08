import { ChevronRight, Vote } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoAds } from "@/components/ads";
import { BackLink } from "@/components/back-link";
import { CollectionLink } from "@/components/collection-link";
import { VoteBar } from "@/components/vote-bar";
import { VoteChip } from "@/components/vote-chip";
import { InstagramIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { ListPanel } from "@/components/list-card";
import { PageEyebrow, PageTitle } from "@/components/page-heading";
import {
  EPISODE_LIST_PANEL,
  EpisodeBlocks,
  EpisodeHeading,
} from "@/components/season-episodes";
import {
  episodeVotesUrl,
  getProgram,
  getPrograms,
  getSeason,
  getSeasons,
} from "@/lib/data";
import {
  fill,
  formatEpisodeDate,
  formatFullDate,
  getDictionary,
  isLocale,
  localizeProgramName,
  localizeSeason,
  seasonEpisodes,
  writerDate,
} from "@/lib/i18n";
import {
  castMemberHref,
  episodeHref,
  programHref,
  seasonHref,
  seasonOgImageHref,
  voteHref,
} from "@/lib/links";
import { DEFAULT_LOCALE } from "@/lib/locales";
import {
  breadcrumbSchema,
  episodeArticleSchema,
  episodeMetaTitle,
  isEpisodeIndexable,
  openGraphBase,
} from "@/lib/seo";
import { OG_ALT } from "@/lib/og";
import { OG_SIZE } from "@/lib/site";
import { getCoverage, getEpisodeExcerpt } from "@/lib/types";
import { VOTE_ENTRY_ID, votableEpisode } from "@/lib/vote";

/** 검색 결과 설명 한 줄의 길이. 더 길면 검색엔진이 중간에서 자른다. */
const DESCRIPTION_LENGTH = 150;

/**
 * 회차 글은 한국어 화면에만 있다(`seasonEpisodes` 와 같은 이유 — 글이 한국어로만
 * 쓰여 있다). 다른 언어에서는 주소를 하나도 만들지 않고, 찾아와도 404 다.
 *
 * 언어는 루트 레이아웃이 만들어 내려 준다 — 여기서는 그 언어일 때만 프로그램 ×
 * 기수 × 방송일을 곱한다.
 */
export async function generateStaticParams({
  params,
}: {
  params: { lang: string };
}) {
  if (params.lang !== DEFAULT_LOCALE) return [];

  return (await getPrograms()).flatMap((program) =>
    getSeasons(program).flatMap((season) =>
      (season.episodes ?? []).map((episode) => ({
        program: program.id,
        id: season.id,
        date: episode.airDate,
      })),
    ),
  );
}

/** 주소가 가리키는 기수와 회차. 없으면 페이지도 metadata 도 만들지 않는다. */
async function findEpisode(lang: string, programId: string, id: string, date: string) {
  if (!isLocale(lang)) return undefined;

  const program = await getProgram(programId);
  const season = await getSeason(programId, id);
  if (!program || !season) return undefined;

  const episodes = seasonEpisodes(season, lang);
  const episode = episodes.find((e) => e.airDate === date);
  return episode ? { lang, program, season, episodes, episode } : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[program]/seasons/[id]/episodes/[date]">): Promise<Metadata> {
  const { lang, program: programId, id, date } = await params;
  const found = await findEpisode(lang, programId, id, date);
  if (!found) return {};

  const { season, episode } = found;
  const title = episodeMetaTitle(season, episode, found.lang);
  const description = getEpisodeExcerpt(episode).slice(0, DESCRIPTION_LENGTH);
  const url = episodeHref(found.lang, programId, season.id, episode.airDate);
  // 공유 카드는 기수 것을 빌린다. 이 페이지가 `openGraph` 를 정의하면 위 세그먼트의
  // 카드가 따라오지 않아서(얕은 병합) 회차 글은 그림 없이 공유되고 있었다(2026-12-04).
  const image = {
    url: seasonOgImageHref(found.lang, programId, season.id),
    ...OG_SIZE,
    alt: OG_ALT,
  };

  return {
    // 제목에 프로그램·기수가 다 들어 있어 사이트 이름을 뒤에 또 붙이지 않는다.
    title: { absolute: title },
    description,
    // 다른 언어 판이 없어서 hreflang 을 걸지 않는다 — canonical 하나뿐이다.
    alternates: { canonical: url },
    // 얇은 글은 색인에서 뺀다 — 이유는 `isEpisodeIndexable` 에 적어 뒀다.
    ...(isEpisodeIndexable(episode)
      ? {}
      : { robots: { index: false, follow: true } }),
    openGraph: {
      ...openGraphBase(found.lang),
      type: "article",
      title,
      description,
      url,
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default async function Page({
  params,
}: PageProps<"/[lang]/[program]/seasons/[id]/episodes/[date]">) {
  const { lang, program: programId, id, date } = await params;
  const found = await findEpisode(lang, programId, id, date);
  if (!found) notFound();

  const { season, episodes, episode } = found;
  const locale = found.lang;
  const dict = getDictionary(locale);
  const programName = localizeProgramName(programId, locale);
  const { label } = localizeSeason(season, locale);
  const coverage = getCoverage(season.cast);
  // 최신 회차부터. 지금 읽는 회차는 뺀다.
  const others = episodes.filter((e) => e.id !== episode.id).reverse();
  // 투표는 방영 중인 기수의 마지막 회차에서만 열린다 — 그 글에만 투표 화면으로 가는 줄을 단다.
  const votable = votableEpisode(programId, season)?.id === episode.id;
  const voteCandidates = season.cast.map((member) => ({
    id: member.id,
    alias: member.alias,
    gender: member.gender,
    profileImageUrl: member.profileImageUrl,
  }));
  const path = episodeHref(locale, programId, season.id, episode.airDate);
  const written = episode.createdAt && writerDate(episode.createdAt);
  // 쓴 날 고친 것은 따로 적지 않는다 — 같은 날짜가 두 번 나온다.
  const updated =
    episode.updatedAt && writerDate(episode.updatedAt) !== written
      ? writerDate(episode.updatedAt)
      : undefined;
  // 글 끝에는 날짜를 하나만 적는다 — 고쳤으면 수정일, 아니면 작성일.
  const stamp = updated
    ? { date: updated, iso: episode.updatedAt, template: dict.episode.updated }
    : written
      ? { date: written, iso: episode.createdAt, template: dict.episode.written }
      : undefined;
  const sources = episode.sources ?? [];

  return (
    // 읽는 화면이라 좁은 기둥이다 — 기수 화면 안에서 이 글이 서던 폭(720px)과 같다.
    <main className="mx-auto w-full max-w-[784px]">
      <JsonLd
        data={breadcrumbSchema(
          locale,
          { name: programName, path: programHref(locale, programId) },
          { name: label, path: seasonHref(locale, programId, season.id) },
          { name: episode.title, path },
        )}
      />
      <JsonLd
        data={episodeArticleSchema(
          locale,
          episode,
          path,
          getEpisodeExcerpt(episode).slice(0, DESCRIPTION_LENGTH),
          seasonOgImageHref(locale, programId, season.id),
        )}
      />
      {/* 색인에 올릴 만큼 쓴 글에만 광고를 건다 — 얇은 글에 걸면 "게시자 콘텐츠가
          없는 화면" 이 된다(기수 화면의 `hasAdContent` 와 같은 태도다). */}
      {isEpisodeIndexable(episode) && <AutoAds />}

      <header className="gutter pt-8 lg:pt-12">
        <PageEyebrow>
          {programName} {label}
        </PageEyebrow>

        {/* 뒤로가기는 이 회차가 속한 기수 화면이다 — 출연진과 계정이 거기 있다. */}
        <div className="mt-3 -ml-3 flex items-start gap-1">
          <BackLink
            href={seasonHref(locale, programId, season.id)}
            label={fill(dict.episode.backLabel, { season: label })}
          />
          <PageTitle>{episode.title}</PageTitle>
        </div>

        <p className="font-lat mt-2 text-[13px] font-semibold text-muted-foreground">
          {fill(dict.season.episodeAired, {
            date: formatFullDate(episode.airDate, locale),
          })}
        </p>

        {/* 투표가 열린 회차는 제목 바로 아래에서 투표 화면으로 잇는다 — 글 맨 아래 줄은
            끝까지 읽은 사람만 본다. */}
        {/* 칩을 지나치면 아래 고정 버튼(B)이 이어받는다(2026-12-08, 사용자 결정). */}
        {votable && (
          <div className="mt-4">
            <span id={VOTE_ENTRY_ID} className="inline-flex max-w-full">
              <VoteChip
                href={voteHref(locale)}
                endpoint={episodeVotesUrl(programId, season.id, episode.airDate)}
                label={dict.vote.chip}
                leaderTemplate={dict.vote.chipLeader}
                candidates={voteCandidates}
              />
            </span>
            <VoteBar
              watchId={VOTE_ENTRY_ID}
              href={voteHref(locale)}
              endpoint={episodeVotesUrl(programId, season.id, episode.airDate)}
              label={fill(dict.vote.bar, { season: label })}
              candidates={voteCandidates}
            />
          </div>
        )}
      </header>

      <article className="gutter mt-7 lg:mt-9">
        {/* 글 속 이름은 기수 화면의 그 사람 카드로 간다 — 계정이 거기 있다. */}
        <EpisodeBlocks
          blocks={episode.blocks}
          cast={season.cast}
          headingTag="h2"
          memberHref={(memberId) =>
            castMemberHref(locale, programId, season.id, memberId)
          }
        />
        {/* 글 끝 — 이 글을 언제 마지막으로 고쳤는지 한 줄, 그리고 출처. 머리에는 방송일만 둔다:
            방송일·작성일·수정일 세 날짜를 한 줄에 늘어놓으면 어느 것이 이 회차의 날짜인지
            안 읽힌다(반려됨). 날짜는 하나만 — 고쳤으면 수정일, 아니면 작성일이다.
            Article 의 datePublished·dateModified 는 그대로 둘 다 나간다. */}
        <footer className="mt-8 text-[12px] leading-[1.7] text-muted-foreground">
          {stamp && (
            <p className="font-lat mb-2">
              <time dateTime={stamp.iso}>
                {fill(stamp.template, { date: formatFullDate(stamp.date, locale) })}
              </time>
            </p>
          )}
          {/* 출처가 적힌 회차는 기사를 하나씩 잇는다 — 원문으로 갈 수 있어야 출처다. 옛
              회차는 예전 한 줄 그대로다. */}
          {sources.length > 0 ? (
            <>
              <p>{dict.episode.sourcesLead}</p>
              <ul className="mt-1">
                {sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="focus-ring underline underline-offset-2 hover:text-foreground"
                    >
                      {fill(dict.episode.sourceItem, {
                        outlet: source.outlet,
                        date: formatFullDate(source.published, locale),
                      })}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>{dict.season.episodesSource}</p>
          )}
        </footer>
      </article>

      {/* 글을 다 읽은 사람이 갈 곳 — 이 사람들의 계정, 투표(열린 회차만), 같은 기수의 다른 회차. */}
      <section className="gutter mt-10 lg:mt-12">
        <ListPanel>
          <CollectionLink
            href={seasonHref(locale, programId, season.id)}
            title={fill(dict.episode.castLink, { season: label })}
            summary={fill(dict.season.castCount, {
              total: coverage.total,
              found: coverage.found,
            })}
            icon={<InstagramIcon className="size-4.5 text-foreground" />}
          />
          {votable && (
            <CollectionLink
              href={voteHref(locale)}
              title={dict.vote.episodeLink}
              summary={dict.vote.episodeLinkSummary}
              icon={<Vote className="size-4.5 text-foreground" />}
            />
          )}
        </ListPanel>
      </section>

      {others.length > 0 && (
        // 본문의 소제목·목록과 같은 모양이다 — 글 안에 손으로 적던 "지난 회차" 를
        // 이 목록이 대신한다(링크가 있고, 뒤 회차와 옛 기수 글에도 나온다).
        <section className="gutter mt-12 flex flex-col gap-4">
          <EpisodeHeading as="h2">
            {fill(dict.episode.othersHeading, { season: label })}
          </EpisodeHeading>
          <ul className={EPISODE_LIST_PANEL}>
            {others.map((other) => (
              <li key={other.id}>
                <Link
                  href={episodeHref(locale, programId, season.id, other.airDate)}
                  className="focus-ring group flex gap-2.5 py-2.5"
                >
                  <span aria-hidden className="text-muted-foreground">
                    ·
                  </span>
                  <span className="min-w-0 flex-1 text-foreground/85 group-hover:text-foreground">
                    <span className="text-muted-foreground">
                      {formatEpisodeDate(other.airDate, locale)}
                    </span>{" "}
                    — {other.title}
                  </span>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-ring transition-transform duration-200 ease-soft group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

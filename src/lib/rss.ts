/**
 * `/rss.xml` — 최신 회차 글을 본문까지 담은 RSS 2.0 피드.
 *
 * 네이버 서치어드바이저가 최신 글은 "본문 전체를 포함하여" RSS 로 내라고 권한다.
 * 제출된 RSS 는 "콘텐츠 피드" 로 보고 주기적으로 다시 찾아온다(2026-12-07,
 * `docs/SEO.md`). IndexNow 가 "바뀌었다" 를 알린다면 이건 글 자체를 건넨다.
 *
 * 싣는 글은 sitemap 과 같은 기준으로 거른다(`isProgramIndexable`·`isIndexable`·
 * `isEpisodeIndexable`) — 색인하지 말라고 적어 둔 얇은 글을 피드로 밀어 넣을 이유가
 * 없다. 회차 글이 한국어 화면뿐이라 피드도 한국어 하나다.
 */

import { getPrograms, getSeasons } from "./data";
import { fill, getDictionary } from "./i18n";
import { episodeHref, homeHref } from "./links";
import { DEFAULT_LOCALE } from "./locales";
import {
  episodeMetaTitle,
  isEpisodeIndexable,
  isIndexable,
  isProgramIndexable,
} from "./seo";
import { absoluteUrl } from "./site";
import {
  getEpisodeHeading,
  getEpisodeList,
  type CastMember,
  type Episode,
  type EpisodeBlock,
  type Season,
} from "./types";

const LOCALE = DEFAULT_LOCALE;

/**
 * 피드에 싣는 글 수. 본문을 통째로 담아서 많이 넣으면 무거워진다 — 네이버는 10MB 를
 * 넘으면 제출을 막고, 응답이 느려도 막는다. 한 주에 대여섯 편이 붙으니 50편이면
 * 두 달치다. 그보다 오래된 글은 sitemap 이 알린다.
 */
const RSS_ITEM_LIMIT = 50;

type Item = { season: Season; episode: Episode };

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** 본문의 `[영수]` 표기는 화면에서 카드 링크가 된다 — 피드에서는 괄호만 벗긴다. */
function plain(text: string): string {
  return escapeXml(text.replace(/\[([^\]]+)\]/g, "$1"));
}

/** 회차 글 한 편의 본문 HTML. 회차 글 페이지(`EpisodeBlocks`)와 같은 순서·같은 글이다. */
function bodyHtml({ season, episode }: Item): string {
  const dict = getDictionary(LOCALE);
  const members = new Map<string, CastMember>(
    season.cast.map((member) => [member.id, member]),
  );
  const alias = (id: string | null) =>
    escapeXml((id && members.get(id)?.alias) || "");

  const block = (b: EpisodeBlock): string => {
    switch (b.kind) {
      case "text": {
        const heading = getEpisodeHeading(b);
        if (heading !== undefined) return `<h3>${plain(heading)}</h3>`;
        const list = getEpisodeList(b);
        if (list !== undefined) {
          return `<ul>${list.map((line) => `<li>${plain(line)}</li>`).join("")}</ul>`;
        }
        return `<p>${plain(b.body ?? "")}</p>`;
      }
      case "quote":
        return `<blockquote><p><strong>${alias(b.memberId)}</strong></p><p>${plain(b.body ?? "")}</p></blockquote>`;
      case "profile":
        return `<p><strong>${alias(b.memberId)}</strong> ${plain(b.body ?? "")}</p>`;
      case "picks": {
        if (!b.round) return "";
        const picks = b.round.picks
          .map(
            (pick) =>
              `<li>${alias(pick.chooserId)} → ${
                pick.chosenId ? alias(pick.chosenId) : escapeXml(dict.season.pickedNobody)
              }</li>`,
          )
          .join("");
        const note = b.round.note ? `<p>${plain(b.round.note)}</p>` : "";
        return `<p><strong>${escapeXml(b.round.label)}</strong></p><ul>${picks}</ul>${note}`;
      }
    }
  };

  const sources = episode.sources?.length
    ? `<p>${escapeXml(dict.episode.sourcesLead)}</p><ul>${episode.sources
        .map(
          (source) =>
            `<li><a href="${escapeXml(source.url)}">${escapeXml(
              fill(dict.episode.sourceItem, {
                outlet: source.outlet,
                date: source.published,
              }),
            )}</a></li>`,
        )
        .join("")}</ul>`
    : "";

  return episode.blocks.map(block).join("") + sources;
}

/** CDATA 안에 `]]>` 가 오면 거기서 끊긴다 — 둘로 쪼개 이어 붙인다. */
function cdata(html: string): string {
  return `<![CDATA[${html.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
}

/** 글이 처음 올라간 때. 옛 응답에 작성 시각이 없으면 방송일 자정(KST)이다. */
function publishedAt(episode: Episode): Date {
  return new Date(episode.createdAt ?? `${episode.airDate}T00:00:00+09:00`);
}

export async function buildRss(): Promise<string> {
  const dict = getDictionary(LOCALE);
  const programs = (await getPrograms()).filter(isProgramIndexable);

  const items: Item[] = programs
    .flatMap((program) =>
      getSeasons(program)
        .filter(isIndexable)
        .flatMap((season) =>
          (season.episodes ?? [])
            .filter(isEpisodeIndexable)
            .map((episode) => ({ season, episode })),
        ),
    )
    .sort(
      (a, b) =>
        publishedAt(b.episode).getTime() - publishedAt(a.episode).getTime(),
    )
    .slice(0, RSS_ITEM_LIMIT);

  const entries = items.map((item) => {
    const { season, episode } = item;
    const url = absoluteUrl(
      episodeHref(LOCALE, season.programId, season.id, episode.airDate),
    );
    return [
      "<item>",
      `<title>${escapeXml(episodeMetaTitle(season, episode, LOCALE))}</title>`,
      `<link>${url}</link>`,
      `<guid isPermaLink="true">${url}</guid>`,
      `<pubDate>${publishedAt(episode).toUTCString()}</pubDate>`,
      `<description>${cdata(bodyHtml(item))}</description>`,
      "</item>",
    ].join("");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "<channel>",
    `<title>${escapeXml(dict.site.name)}</title>`,
    `<link>${absoluteUrl(homeHref(LOCALE))}</link>`,
    `<description>${escapeXml(dict.site.description)}</description>`,
    `<language>${LOCALE}</language>`,
    ...entries,
    "</channel>",
    "</rss>",
  ].join("\n");
}

/**
 * 검색엔진에 이 사이트가 어떻게 보이는지. 색인 여부·OG 공통 필드·구조화
 * 데이터(JSON-LD)가 한 파일에 있다.
 *
 * 셋을 묶어 둔 이유는 **함께 어긋나기 때문**이다. 빈 기수를 noindex 로 돌리면서
 * sitemap 에서 빼는 걸 잊으면 "색인하지 말라고 적어 둔 페이지를 sitemap 으로
 * 제출하는" 상태가 되고, Search Console 이 그걸 오류로 잡는다.
 *
 * 서버 전용이다 — 사전과 SITE_URL 을 읽는다.
 */

import type { Metadata } from "next";
import { BRAND_WORDMARK } from "./brand";
import {
  fill,
  formatEpisodeDate,
  formatFinalCouples,
  formatMetaCast,
  getDictionary,
  languageAlternates,
  localizeAlias,
  localizeProgramName,
  localizeProgramShortName,
  localizeSeason,
  ogAlternateLocales,
  ogLocale,
  type Locale,
} from "./i18n";
import {
  homeHref,
  instagramUrl,
  localePath,
  programHref,
  programPath,
  seasonHref,
  ABOUT_PATH,
  FAQ_PATH,
  PRIVACY_PATH,
  TERMS_PATH,
  TAKEDOWN_PATH,
} from "./links";
import { DEFAULT_LOCALE } from "./locales";
import {
  absoluteUrl,
  CONTACT_EMAIL,
  OFFICIAL_CHANNELS,
  SITE_URL,
} from "./site";
import {
  getAirPeriod,
  getCoverage,
  getEpisodeLength,
  getTotals,
  type Episode,
  type Program,
  type Season,
  type BoardPost,
  type BoardPostPage,
} from "./types";

/** JSON-LD 한 덩어리. 스키마가 자유 형식이라 여기까지만 좁힌다. */
export type Schema = Record<string, unknown>;

/**
 * 기수 정보(방송 기간 날짜·최종 커플·`TVSeason`)를 시험 중인 기수.
 * **2026-11-16 부터 나는 솔로 10·11·20기에만 켰다** — 나머지는 비교군이라
 * 예전 모양 그대로다. 16기도 시험 쪽이었다가 2026-12-07 에 뺐다 — 직업을 채워 검색
 * 설명이 바뀌고 소식 검색이 섞여 판단에 못 써서, 일반 기수 모양으로 되돌렸다. 넓힌 제목은 2026-12-01 에 되돌렸다(`seasonMetaText`) — 지금은
 * 제목을 뺀 나머지만 시험 중이고, 12월 중순에 다시 본다(`docs/PROGRESS.md`).
 * 결과를 보기 전에 기수를 더하지 말 것 — 비교군이 줄어 비교가 안 된다.
 */
const SEASON_FACTS_TRIAL: Record<string, readonly string[]> = {
  "i-am-solo": ["s10", "s11", "s20"],
};

/** 이 기수 화면이 방송 기간·최종 커플을 말하는지. 위 시험 목록에 든 기수만 그렇다. */
export function showsSeasonFacts(season: Season): boolean {
  return SEASON_FACTS_TRIAL[season.programId]?.includes(season.id) ?? false;
}

/**
 * 이 기수를 색인에 올릴지. 명단을 아직 못 채운 기수는 화면에 "명단 정리 중"
 * 한 문장뿐이라 크롤러가 soft 404 로 읽는다 — 그 판정은 그 페이지 하나로 끝나지
 * 않고 사이트 전체 평가로 번진다.
 *
 * 명단이 들어오면 저절로 색인으로 돌아온다. 기수 목록에서 링크는 계속 걸리고
 * (`follow`) sitemap 에서만 빠진다.
 */
export function isIndexable(season: Season): boolean {
  return season.cast.length > 0;
}

/**
 * 회차 글을 색인에 올리는 최소 분량(글자 수). 블로그 글 한 편으로 읽히는 하한이다.
 *
 * 2026-11-17 에 재 보니 회차 451개의 중간값이 256자였고 600자를 넘는 건 26개뿐이다 —
 * 지금 글은 기수 화면 안의 한 토막으로 쓴 것이라 혼자 서면 대부분 얇다. 그런 글
 * 수백 편이 색인되면 그 판정이 사이트 전체로 번진다(명단 빈 기수와 같은 이유).
 */
const EPISODE_MIN_LENGTH = 600;

/**
 * 이 회차 글을 색인에 올릴지. 짧은 글은 페이지는 있되 색인에서 빠지고, 글을 채우면
 * 저절로 돌아온다. `robots` 와 sitemap 이 같이 본다.
 */
export function isEpisodeIndexable(episode: Episode): boolean {
  return getEpisodeLength(episode) >= EPISODE_MIN_LENGTH;
}

/**
 * 이 프로그램 화면을 색인에 올릴지. 기수가 전부 "명단 정리 중" 이면 그 화면도
 * 빈 줄의 목록이라 기수 상세와 같은 soft 404 판정을 받는다 — 새 프로그램을
 * 골격만 먼저 넣는 동안이 정확히 그 상태다.
 *
 * 기수가 하나라도 차면 저절로 색인으로 돌아온다.
 */
export function isProgramIndexable(program: Program): boolean {
  return program.seasons.some(isIndexable);
}

/**
 * 게시판 글을 색인에 올리는 최소 분량(본문 + 보이는 댓글, 글자 수). 회차 글(600자)보다 낮은
 * 건 게시판 글은 원래 짧고, 댓글이 붙으며 길어지기 때문이다. "ㅋㅋ 공감" 한 줄짜리 글 수백
 * 편이 색인되면 회차 글과 같은 이유로 사이트 전체가 얇게 읽힌다(애드센스가 네 번 "가치 없는
 * 콘텐츠" 로 떨어뜨린 그 판정). 댓글이 붙어 넘으면 저절로 색인으로 돌아온다.
 */
const BOARD_POST_MIN_LENGTH = 200;

export function isBoardPostIndexable(post: BoardPost): boolean {
  const comments = post.comments.filter((comment) => !comment.deleted);
  const length = post.body.length + comments.reduce((sum, comment) => sum + comment.body.length, 0);
  return length >= BOARD_POST_MIN_LENGTH;
}

/**
 * 게시판 목록을 색인에 올리는 최소 글 수. 글이 몇 개 없는 게시판은 "아직 글이 없습니다" 에
 * 가까운 얇은 화면이다 — 명단 빈 기수를 뺀 것과 같은 이유로 뺐다가, 글이 차면 돌아온다.
 */
const BOARD_MIN_POSTS = 5;

export function isBoardIndexable(page: BoardPostPage): boolean {
  return page.items.length >= BOARD_MIN_POSTS;
}

/** 글의 검색 설명 — 본문 앞부분을 한 줄로. 줄바꿈·연속 공백은 검색 결과에서 의미가 없다. */
const BOARD_DESCRIPTION_LENGTH = 140;

export function boardPostDescription(post: BoardPost): string {
  const text = post.body.replace(/\s+/g, " ").trim();
  return text.length > BOARD_DESCRIPTION_LENGTH ? `${text.slice(0, BOARD_DESCRIPTION_LENGTH)}…` : text;
}

/**
 * 이 기수에 광고를 걸지. **색인 기준보다 한 단계 좁다.**
 *
 * 명단만 있고 계정을 하나도 못 찾은 기수는 화면이 이름 카드와 "찾는 중" 뿐이라,
 * 색인에는 올릴 만해도 광고를 얹을 만한 화면은 아니다 — 애드센스가 2026-09-02 에
 * "게시자 콘텐츠가 없는 화면" 으로 잡은 것이 정확히 이 모양이었다. 방영 중인
 * 기수와 새로 넣은 프로그램이 한동안 여기 걸리고, 계정이 하나 들어오면 저절로
 * 돌아온다.
 */
export function hasAdContent(season: Season): boolean {
  return getCoverage(season.cast).found > 0;
}

/** 그런 기수가 하나라도 있는 프로그램인지. 프로그램 화면이 같은 기준을 쓴다. */
export function programHasAdContent(program: Program): boolean {
  return program.seasons.some(hasAdContent);
}

/**
 * 모든 페이지가 공유하는 openGraph 필드.
 *
 * **페이지가 `openGraph` 를 정의하는 순간 레이아웃의 `openGraph` 는 통째로
 * 덮인다**(Next 의 metadata 는 얕게 병합된다). 그래서 페이지마다 제목만 적으면
 * `og:site_name` 과 `og:locale` 이 조용히 빠진 채로 나간다 — 눈에 안 보이고
 * 공유 카드에서만 드러난다. 페이지의 openGraph 는 이걸 펼치는 것으로 시작한다.
 */
export function openGraphBase(locale: Locale) {
  return {
    siteName: BRAND_WORDMARK[locale],
    locale: ogLocale(locale),
    // 이 화면의 다른 언어 판이 있다는 표시. 카카오톡·페이스북이 읽는다.
    alternateLocale: ogAlternateLocales(locale),
  };
}

/**
 * 산문 페이지의 경로. 화면 링크(`links.ts`)와 같은 문자열을 canonical 이 본다.
 *
 * 정책 두 페이지로 시작했지만 소개·FAQ 도 같은 모양이라 함께 둔다 — 네 페이지가
 * 제목·설명만 다르고 canonical·hreflang·OG 는 똑같다.
 */
const POLICY_PATHS = {
  takedown: TAKEDOWN_PATH,
  privacy: PRIVACY_PATH,
  terms: TERMS_PATH,
  about: ABOUT_PATH,
  faq: FAQ_PATH,
} as const;

/**
 * 정책 두 페이지(`/takedown`·`/privacy`)의 metadata.
 *
 * 둘은 제목·설명만 다르고 나머지가 같다. 각자 적어 두면 한쪽만 고쳐 어긋나는데,
 * 어긋난 자리가 canonical·hreflang 이면 화면에서는 끝내 안 보인다.
 */
export function policyMetadata(
  locale: Locale,
  page: keyof typeof POLICY_PATHS,
): Metadata {
  const { title, description } = getDictionary(locale)[page];
  const path = POLICY_PATHS[page];
  const url = localePath(locale, path);

  return {
    title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      ...openGraphBase(locale),
      type: "article",
      title,
      description,
      url,
    },
  };
}

/**
 * 프로그램 화면(`/ko/i-am-solo`)의 metadata.
 *
 * 명단이 한 줄도 없는 프로그램은 인원수를 말하지 않는다 — "0명의 계정" 은
 * 아무도 못 찾았다는 뜻으로 읽혀서 사실과 다르다(`formatCoverage` 와 같은 이유).
 */
export function programMetadata(program: Program, locale: Locale): Metadata {
  const dict = getDictionary(locale);
  const values = {
    program: localizeProgramName(program.id, locale),
    people: getTotals(program.seasons).people,
  };

  const title = fill(dict.program.metaTitle, values);
  const description = fill(
    values.people === 0
      ? dict.program.metaDescriptionPending
      : dict.program.metaDescription,
    values,
  );
  const path = programHref(locale, program.id);

  return {
    // 제목에 이미 프로그램 이름이 들어 있어서 루트의 title.template 을 그대로
    // 두면 사이트 이름이 뒤에 또 붙는다.
    title: { absolute: title },
    description,
    alternates: {
      canonical: path,
      languages: languageAlternates(programPath(program.id)),
    },
    ...(isProgramIndexable(program)
      ? {}
      : { robots: { index: false, follow: true } }),
    openGraph: {
      ...openGraphBase(locale),
      type: "website",
      title,
      description,
      url: path,
    },
  };
}

/** 홈 › 프로그램. 프로그램 화면과 그 아래 기수 상세가 같은 칸을 쓴다. */
export function programCrumb(program: Program, locale: Locale) {
  return {
    name: localizeProgramName(program.id, locale),
    path: programHref(locale, program.id),
  };
}

/**
 * 사이트 자체를 가리키는 엔티티. Google 이 검색 결과에 도메인 대신 사이트
 * 이름을 쓸지 정할 때 홈의 이 마크업을 본다.
 *
 * `url` 은 언어 홈(`/ko`)이 아니라 사이트 루트다 — WebSite 는 사이트 하나를
 * 가리키므로 언어마다 다른 사이트가 되면 안 된다. 언어는 `inLanguage` 가 말한다.
 */
export function websiteSchema(locale: Locale): Schema {
  const dict = getDictionary(locale);

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    // 검색 결과의 사이트 이름 자리에 쓰일 값이라 워드마크 하나다 — 화면 워드마크와
    // 같은 언어라야 뜬 이름과 눌러서 도착한 화면이 어긋나지 않는다. 무엇을 하는
    // 사이트인지는 홈 제목(`site.name`)이 말한다.
    name: BRAND_WORDMARK[locale],
    alternateName: dict.site.name,
    url: SITE_URL,
    description: dict.site.description,
    inLanguage: locale,
  };
}

/**
 * 로고로 내보낼 이미지. 앱 아이콘(180×180, `app/apple-icon.tsx`)이다 — Google 이
 * 로고에 요구하는 112px 이상이고, 해시 없는 이 주소로도 열린다.
 */
const ORGANIZATION_LOGO_PATH = "/apple-icon";

/**
 * 사이트를 운영하는 주체. AI 검색이 "누가 만든 사이트인가" 를 여기서 읽는다.
 *
 * 연락처는 삭제·정정 창구다 — 사이트가 실제로 받는 문의가 그것뿐이다.
 * 홈 한 곳에만 건다(WebSite 와 짝).
 */
export function organizationSchema(locale: Locale): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_WORDMARK[locale],
    url: SITE_URL,
    logo: absoluteUrl(ORGANIZATION_LOGO_PATH),
    email: CONTACT_EMAIL,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT_EMAIL,
      url: absoluteUrl(localePath(locale, TAKEDOWN_PATH)),
    },
    sameAs: OFFICIAL_CHANNELS,
  };
}

/**
 * 회차 글 한 편. 작성·수정 날짜와 쓴 주체(누꼬), 글이 본 기사를 검색엔진에 말한다 —
 * 두 엔진 다 "누가 언제 무엇을 보고 썼나" 가 드러나지 않는 기사 요약을 걸러 낸다
 * (`docs/SEARCH_CRITERIA.md` "누꼬 점검").
 *
 * **전부 화면에 있는 것이다**: 제목, 머리의 작성·수정 날짜, 글 끝의 출처 목록. 날짜·출처가
 * 없는 옛 응답이면 그 칸을 빼고 낸다.
 */
export function episodeArticleSchema(
  locale: Locale,
  episode: Episode,
  path: string,
  description: string,
  imagePath: string,
): Schema {
  const site = {
    "@type": "Organization",
    name: BRAND_WORDMARK[locale],
    url: SITE_URL,
    logo: absoluteUrl(ORGANIZATION_LOGO_PATH),
  };
  const url = absoluteUrl(path);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: episode.title,
    description,
    inLanguage: locale,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(imagePath),
    ...(episode.createdAt && { datePublished: episode.createdAt }),
    ...(episode.updatedAt && { dateModified: episode.updatedAt }),
    author: site,
    publisher: site,
    ...(episode.sources?.length && {
      // `NewsArticle` 로 적으면 구글이 인용 기사 하나하나를 이 페이지의 글로 따로 세고
      // 제목·이미지·작성자가 없다고 경고한다(리치 결과 테스트, 2026-12-04). 인용은 그냥
      // 저작물(`CreativeWork`)로 적는다.
      citation: episode.sources.map((source) => ({
        "@type": "CreativeWork",
        url: source.url,
        datePublished: source.published,
        publisher: { "@type": "Organization", name: source.outlet },
      })),
    }),
  };
}

/**
 * 홈 › … › 이 페이지. 검색 결과의 주소 줄이 경로로 바뀐다.
 *
 * 홈은 언제나 첫 칸이라 쓰는 쪽이 적지 않는다. 기수 상세는 그 사이에 프로그램이
 * 한 칸 더 들어가고(홈 › 나는 솔로 › 33기), 정책 페이지는 여전히 두 단계다.
 */
export function breadcrumbSchema(
  locale: Locale,
  ...trail: { name: string; path: string }[]
): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: BRAND_WORDMARK[locale], path: homeHref(locale) },
      ...trail,
    ].map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

/**
 * 자주 묻는 질문 페이지의 구조화 데이터.
 *
 * **화면에 이미 있는 문답을 그대로 옮긴 것이다** — 마크업에만 있는 질문을
 * 더하지 않는다는 규칙은 `ItemList` 와 같다. 질문이 사전에 있으므로 언어마다
 * 그 언어의 문답이 나간다.
 */
export function faqSchema(locale: Locale): Schema {
  const { items } = getDictionary(locale).faq;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/**
 * 기수 상세의 제목·설명. 검색 결과 한 칸에 그대로 나간다.
 *
 * **제목을 넓혔다가 되돌렸다.** 2026-11-16 에 시험 기수만 `출연진 · 인스타 · 최종 커플`
 * 로 넓혔는데, 2주 뒤 그 네 기수의 네이버 클릭률이 모두 떨어지고(비교군은 모두 올랐다)
 * 노출만 늘었다 — 더 많은 검색어에 낮은 순위로 걸린 것으로 본다. 2026-12-01 에 제목만
 * `출연진 인스타` 로 되돌리고 머리글·`TVSeason`·검색 설명의 최종 커플은 남겼다 — 클릭률을
 * 떨어뜨린 게 제목인지 가리려는 것이다(`docs/HISTORY.md` §17).
 */
export function seasonMetaText(
  season: Season,
  locale: Locale,
): { title: string; description: string } {
  const dict = getDictionary(locale).season;
  const coverage = getCoverage(season.cast);
  const { label, special } = localizeSeason(season, locale);
  const cast = formatMetaCast(season.cast, locale);
  const couples = formatFinalCouples(season, locale);
  const values = {
    program: localizeProgramName(season.programId, locale),
    season: label,
    special: special ? ` ${special}` : "",
    total: coverage.total,
    found: coverage.found,
    cast: cast ?? "",
    couples: couples ?? "",
  };

  // 시험 목록 밖의 기수는 예전 제목·설명이다(`showsSeasonFacts`).
  const facts = showsSeasonFacts(season);
  if (!facts) values.couples = "";
  const couplesShown = facts ? couples : undefined;

  // 제목은 시험 기수도 예전 그대로다(2026-12-01 에 넓힌 제목을 되돌렸다 — 위 주석).
  const title = dict.metaTitle;
  // 제목만 짧은 이름일 수 있다(`titleProgramName`). 설명문은 정식 이름 그대로다.
  const titleValues = {
    ...values,
    program: titleProgramName(season.programId, locale),
  };

  // 직업이 있는 기수는 사이트 소개 대신 누가 나왔는지를 보여 준다 — `formatMetaCast`.
  // 최종 커플이 있으면 그 앞에 둔다: 모바일 검색 결과가 뒤를 자르면 명단이 먼저 잘린다.
  const description =
    coverage.total === 0
      ? dict.metaDescriptionPending
      : cast
        ? couplesShown
          ? dict.metaDescriptionCastCouples
          : dict.metaDescriptionCast
        : couplesShown
          ? dict.metaDescriptionCouples
          : dict.metaDescription;

  return {
    title: fill(title, titleValues),
    description: fill(description, values),
  };
}

/**
 * 기수·회차 페이지 제목에 넣는 프로그램 이름.
 *
 * **한국어만 짧은 이름이다**(`나솔사계`). `나는 솔로, 그 후 사랑은 계속된다` 가 들어가면
 * 솔로민박 제목이 45자, 회차 글 제목이 60자를 넘는다 — 네이버는 과도하게 긴 제목을
 * 불이익으로 적었다(2026-12-07, `docs/SEO.md`). 영어·일본어는 정식 이름이 짧고, 짧은
 * 이름(`Love Goes On`)으로 줄이면 `I Am SOLO` 가 빠진다.
 */
function titleProgramName(programId: string, locale: Locale): string {
  return locale === DEFAULT_LOCALE
    ? localizeProgramShortName(programId, locale)
    : localizeProgramName(programId, locale);
}

/** 회차 글의 제목 — 페이지 `<title>` 과 RSS 항목이 같은 문자열을 쓴다. */
export function episodeMetaTitle(
  season: Season,
  episode: Episode,
  locale: Locale,
): string {
  return fill(getDictionary(locale).episode.metaTitle, {
    title: episode.title,
    program: titleProgramName(season.programId, locale),
    season: localizeSeason(season, locale).label,
    date: formatEpisodeDate(episode.airDate, locale),
  });
}

/**
 * 기수 자체를 말하는 구조화 데이터 — 언제 방송됐고 몇 회였는지.
 *
 * 화면 머리글의 방송 줄을 그대로 옮긴 것이다(`formatAirPeriod` 와 같은 값).
 * 방영 중에는 끝 날짜와 횟수를 뺀다 — 화면도 안 적는다. 회차가 없는 기수는 날짜를
 * 모르므로 통째로 안 낸다.
 */
function tvSeasonSchema(
  program: Program,
  season: Season,
  locale: Locale,
): Schema | undefined {
  const period = getAirPeriod(season);
  if (!period || !showsSeasonFacts(season)) return undefined;

  const programName = localizeProgramName(program.id, locale);
  const { label } = localizeSeason(season, locale);

  return {
    "@context": "https://schema.org",
    "@type": "TVSeason",
    name: `${programName} ${label}`,
    seasonNumber: season.number,
    url: absoluteUrl(seasonHref(locale, program.id, season.id)),
    inLanguage: locale,
    startDate: period.first,
    ...(season.onAir
      ? {}
      : { endDate: period.last, numberOfEpisodes: period.episodes }),
    partOfSeries: { "@type": "TVSeries", name: programName },
  };
}

/**
 * 기수 상세가 내보내는 구조화 데이터. 빵부스러기 + 기수(방송 기간) + 계정을 찾아 둔 사람 목록이다.
 *
 * **`found` 인 사람만 넣는다.** 계정을 못 찾은 사람은 이을 곳(`sameAs`)이 없어서,
 * 넣어 봐야 "사람이 있다"는 주장만 남는다 — 화면에 없는 말을 마크업으로 더하지
 * 않는다는 게 이 사이트의 데이터 규칙이다.
 */
export function seasonSchema(
  program: Program,
  season: Season,
  locale: Locale,
): Schema[] {
  const { label, special } = localizeSeason(season, locale);
  const dict = getDictionary(locale);

  const crumb = breadcrumbSchema(locale, programCrumb(program, locale), {
    name: label,
    path: seasonHref(locale, program.id, season.id),
  });

  // status 만 보면 핸들이 있는지까지는 타입이 안 좁혀진다 — 둘을 함께 확인하며
  // 필요한 두 값만 꺼낸다. (핸들 없는 found 는 데이터 오류라 카드도 링크를 안 건다.)
  const found = season.cast.flatMap((member) =>
    member.status === "found" && member.instagramHandle
      ? [{ alias: member.alias, handle: member.instagramHandle }]
      : [],
  );
  const tvSeason = tvSeasonSchema(program, season, locale);
  const base = tvSeason ? [crumb, tvSeason] : [crumb];
  if (found.length === 0) return base;

  const coverage = getCoverage(season.cast);

  return [
    ...base,
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: fill(dict.season.metaTitle, {
        program: localizeProgramName(program.id, locale),
        season: label,
        special: special ? ` ${special}` : "",
      }),
      // 전체 인원이 아니라 계정을 찾아 둔 사람 수다. 아래 description 이 둘의
      // 차이를 말한다 — 안 적으면 이 기수 인원이 이만큼인 줄로 읽힌다.
      numberOfItems: found.length,
      description: fill(dict.og.seasonStat, {
        total: coverage.total,
        found: coverage.found,
      }),
      itemListElement: found.map((member, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Person",
          // 나는 솔로는 가명 21개가 408명에 반복된다 — 기수를 붙여야 사람이 갈린다.
          name: `${label} ${localizeAlias(member.alias, locale)}`,
          sameAs: instagramUrl(member.handle),
        },
      })),
    },
  ];
}

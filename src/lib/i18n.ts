/**
 * 그 언어로 화면에 뭐라고 적는지. 언어 목록 자체는 `locales.ts` 에 있다.
 *
 * **여기에 있는 것과 DB 에 있는 것이 갈린다**(2026-09-07 에 나눴다).
 *
 * - 사전(`src/dictionaries/*.json`) — 버튼·안내·상태 라벨·정책 본문처럼
 *   **프로그램이 늘어도 개수가 안 늘어나는** UI 문구. 화면 구조에 묶여 있어서
 *   보통 화면을 고칠 때 같이 고친다.
 * - DB(관리자에서 편집) — 프로그램 이름·기수 라벨·소개, 그리고 출연자 이름과
 *   특집 이름의 영어·일본어 표기. **프로그램이나 출연자가 늘면 같이 늘어나는**
 *   것들이라 콘텐츠에 가깝다. 코드를 고쳐 배포해야 화면에 나오면 안 된다.
 *
 * 가르는 기준은 "프로그램을 하나 더 추가할 때 이 문구도 새로 써야 하나" 다.
 *
 * 언어를 하나 더하려면 두 곳이다: `locales.ts` 의 목록과 사전 JSON 한 벌.
 * (DB 쪽은 관리자 화면에서 그 언어 탭을 채우면 된다.)
 *
 * 서버 전용이다. 클라이언트 컴포넌트는 이 파일을 import 하지 말 것(사전 두 벌이
 * 통째로 번들에 딸려 온다) — 필요한 문구만 props 로 받는다. `import type` 은
 * 컴파일에서 지워지므로 예외다.
 */

import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import en from "@/dictionaries/en.json";
import ja from "@/dictionaries/ja.json";
import ko from "@/dictionaries/ko.json";
import { localePath } from "./links";
import { fill } from "./template";
import { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from "./locales";
import { hasRegisteredStrings, lookupProgramStrings } from "./program-strings";
import { lookupAlias, lookupSpecial } from "./translations";
import type { ProgramStrings } from "./types";
import { getAirPeriod, getFinalCouples } from "./types";
import type { CastMember, Coverage, Episode, Program, Season, Totals } from "./types";

// 언어 목록은 `locales.ts` 가 갖고 있지만, 화면 쪽 파일이 두 군데서 가져오지
// 않게 여기서 그대로 내보낸다.
export {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_NAMES,
  isLocale,
  type Locale,
} from "./locales";

/** 사전의 모양은 한국어가 정한다 — 다른 사전에 키가 빠지면 여기서 컴파일 에러가 난다. */
export type Dictionary = typeof ko;

/**
 * 프로그램 하나가 화면에서 쓰는 말.
 *
 * **프로그램마다 기수를 부르는 말이 다르다** — 나는 솔로는 `33기`, 솔로지옥은
 * `시즌 4` 다. 낱말만 표로 두고 문장에 끼워 넣으면 어순이 다른 언어에서 반드시
 * 어색해지므로, 그 낱말이 들어가는 문장을 통째로 프로그램마다 적는다.
 */
// ProgramStrings 는 이제 사전이 아니라 DB 에서 온다 — 타입도 데이터 쪽에 있다.
// 여기서 다시 내보내는 건 예전부터 이 파일에서 가져다 쓰던 곳들 때문이다.
export type { ProgramStrings };

const DICTIONARIES: Record<Locale, Dictionary> = { ko, en, ja };

/** 검색 결과 설명에 이름을 올리는 사람 수. 더 넣으면 검색 결과 화면에서 잘린다. */
const META_CAST_COUNT = 4;

/** 직업 끝의 괄호(지역·약어). 검색 결과 한 줄에서는 이름 옆 괄호와 겹쳐 읽기 어렵다. */
const OCCUPATION_ASIDE = /\s*\([^)]*\)/g;

/** OG 프로토콜의 locale 표기. `og:locale` 은 언어 코드만으로는 부족하다. */
const OG_LOCALES: Record<Locale, string> = {
  ko: "ko_KR",
  en: "en_US",
  ja: "ja_JP",
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export function ogLocale(locale: Locale): string {
  return OG_LOCALES[locale];
}

/** 지금 화면 말고 나머지 언어들. `og:locale:alternate` 가 언어마다 한 줄씩 받는다. */
export function ogAlternateLocales(locale: Locale): string[] {
  return LOCALES.filter((other) => other !== locale).map(ogLocale);
}

/**
 * 같은 화면의 다른 언어 판 목록(hreflang). `path` 는 언어 뒤의 나머지 경로다.
 *
 * x-default 는 "언어를 못 고르겠으면 여기" 라는 뜻이라 기본 언어를 가리킨다 —
 * 빠뜨리면 크롤러가 한국어와 영어 페이지를 중복으로 보고 한쪽을 버린다.
 */
export function languageAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(
      LOCALES.map((locale) => [locale, localePath(locale, path)]),
    ),
    "x-default": localePath(DEFAULT_LOCALE, path),
  };
}

/**
 * 지금 요청의 언어. `app/[lang]` 이 루트라 서버 컴포넌트라면 어디서든 부를 수 있다 —
 * 페이지가 컴포넌트마다 lang 을 내려보내지 않아도 된다.
 *
 * 클라이언트 컴포넌트에서는 못 쓴다(Next 의 제약). 그쪽은 props 로 받는다.
 */
export async function currentLocale(): Promise<Locale> {
  const value = await lang();
  // 주소창에 /de 를 쳐 넣은 경우다. 기본 언어로 눙치면 없는 번역이 있는 척 된다.
  if (!value || !isLocale(value)) notFound();
  return value;
}

export async function currentDictionary(): Promise<Dictionary> {
  return getDictionary(await currentLocale());
}

// 클라이언트도 쓰려고 순수 모듈로 뺐다 — 서버 쪽 호출부는 그대로 여기서 가져간다.
export { fill };



/** 표에 없는 값은 원문 그대로 나간다. */
export function localizeAlias(alias: string, locale: Locale): string {
  // 번역이 없으면 한국어 원문 그대로 — 화면이 깨지는 것보다 번역이 안 된 채
  // 뜨는 게 낫다. 관리자에서 채우면 그때 바뀐다.
  return lookupAlias(alias, locale) ?? alias;
}

/**
 * 겹친 원의 가명 배지에 들어갈 글자 — 이름의 마지막 낱말이다.
 *
 * 나솔사계는 `1기 영호`·`미스터 공`·`여자 1호` 처럼 이름이 두 낱말이라 통째로
 * 넣으면 40px 원에서 두 줄로 꺾여 잘린다. 사람을 가르는 건 뒤 낱말이고
 * (앞은 `n기`·`미스터` 처럼 여럿이 같다), 배지는 사람을 알아보게 하는 게 아니라
 * 빈 자리에 변화를 주는 저대비 워터마크라 그걸로 충분하다. 한 낱말 이름
 * (`영수`·`장미`)은 그대로 나간다. 언어를 안 타는 건 배지 규칙 그대로다.
 */
export function avatarLabel(alias: string): string {
  return alias.trim().split(/\s+/).at(-1) ?? alias;
}

export function localizeSpecial(special: string, locale: Locale): string {
  return lookupSpecial(special, locale) ?? special;
}

/**
 * 이 프로그램의 문구가 사전에 있나. `lib/data.ts` 가 이걸로 걸러서, 문구가
 * 없는 프로그램은 화면까지 오지 않는다.
 *
 * **세 언어 중 하나만 봐도 된다** — `Dictionary = typeof ko` 라서 사전 세 벌이
 * 같은 프로그램 키를 갖도록 타입이 강제한다(하나를 빼면 컴파일 에러). 그래서
 * "ko 에는 있는데 en 에는 없는" 상태가 존재할 수 없다.
 */
export function hasProgramStrings(programId: string): boolean {
  return hasRegisteredStrings(programId);
}

/**
 * 그 프로그램이 이 언어로 쓰는 말 한 벌.
 *
 * 사전에 없으면 던진다 — 조용히 id 를 그리면 `singles-inferno` 이 제목으로
 * 나가 버린다. **다만 이제 여기까지 오지 않는다**: `getPrograms()` 가 문구
 * 없는 프로그램을 먼저 걸러내기 때문이다. 그래도 남겨 두는 건 그 장치가
 * 깨졌을 때 조용히 지나가지 않게 하려는 것이다.
 */
export function programStrings(
  programId: string,
  locale: Locale,
): ProgramStrings {
  const strings = lookupProgramStrings(programId, locale);

  // 여기까지 오면 `getPrograms()` 의 거르는 장치가 깨진 것이다 — 문구 없는
  // 프로그램은 화면까지 오지 않아야 한다. 조용히 지나가지 않게 던진다.
  if (!strings) throw new Error(`문구를 찾을 수 없는 프로그램: ${programId}`);
  return strings;
}

export function localizeProgramName(programId: string, locale: Locale): string {
  return programStrings(programId, locale).name;
}

/** 좁은 자리용 이름. 짧은 이름을 안 적은 프로그램은 정식 이름이 곧 짧은 이름이다. */
export function localizeProgramShortName(programId: string, locale: Locale): string {
  const strings = programStrings(programId, locale);
  return strings.shortName || strings.name;
}

/**
 * 게시판 칩 줄·글쓰기 고르기·`전체` 글의 프로그램 이름 — 홈 진열대와 같은 순서의 짧은 이름.
 * 클라이언트 컴포넌트가 받는 최소 모양이다.
 */
export function boardPrograms(programs: Program[], locale: Locale): { id: string; name: string }[] {
  return programs.map((program) => ({ id: program.id, name: localizeProgramShortName(program.id, locale) }));
}

/** 33 → "33기" / "Season 33" / "シーズン33". 라벨은 저장하지 않고 번호에서 만든다. */
export function localizeSeasonLabel(
  programId: string,
  number: number,
  locale: Locale,
): string {
  return fill(programStrings(programId, locale).seasonLabel, { n: number });
}

/**
 * `YYYY-MM(-DD)` 를 그 언어의 날짜로. 한국어는 위 두 함수가 직접 조립하고
 * 여기까지 오지 않는다.
 *
 * **`timeZone: "UTC"` 가 이 함수의 존재 이유다** — 빼면 빌드 머신의 시간대에
 * 따라 달이 하나 밀린다. 두 번 적어 두면 한쪽만 고치게 되는 종류의 값이다.
 */
function formatUtcDate(
  parts: string[],
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): string {
  const [year, month, day] = parts;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
    Date.UTC(Number(year), Number(month) - 1, day ? Number(day) : 1),
  );
}

/**
 * 글을 쓰고 고치는 사람이 한국에 있어서 작성·수정 날짜는 한국 날짜로 센다. 빌드
 * 머신은 UTC 라 그대로 자르면 아침 9시 전에 쓴 글이 전날로 찍힌다.
 */
const WRITER_TIME_ZONE = "Asia/Seoul";

/** ISO 시각 → 한국 날짜 "YYYY-MM-DD". `formatFullDate` 에 넘길 모양이다. */
export function writerDate(iso: string): string {
  // en-CA 가 YYYY-MM-DD 로 적는 로케일이다.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: WRITER_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** "2024-08" → "2024년 8월" / "August 2024". 비어 있으면 빈 문자열. */
function formatAirDate(airDate: string, locale: Locale): string {
  const parts = airDate.split("-");
  const [year, month] = parts;
  if (!year || !month) return "";
  if (locale === "ko") return `${year}년 ${Number(month)}월`;

  return formatUtcDate(parts, locale, { year: "numeric", month: "long" });
}

/** "2026-08-18" → "26.08.18" / "Aug 18, 2026" */
export function formatChecked(date: string, locale: Locale): string {
  const parts = date.split("-");
  const [year, month, day] = parts;
  if (!year || !month || !day) return "";
  if (locale === "ko") return `${year.slice(2)}.${month}.${day}`;

  return formatUtcDate(parts, locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** "2022-08-24" → "2022년 8월 24일" / "August 24, 2022" */
export function formatFullDate(date: string, locale: Locale): string {
  const parts = date.split("-");
  const [year, month, day] = parts;
  if (!year || !month || !day) return "";
  if (locale === "ko") return `${year}년 ${Number(month)}월 ${Number(day)}일`;

  return formatUtcDate(parts, locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** 회차 방송일. "2026-08-05" → "8월 5일" / "August 5" — 기수 안이라 연도는 뺀다. */
export function formatEpisodeDate(date: string, locale: Locale): string {
  const parts = date.split("-");
  const [year, month, day] = parts;
  if (!year || !month || !day) return "";
  if (locale === "ko") return `${Number(month)}월 ${Number(day)}일`;

  return formatUtcDate(parts, locale, { month: "long", day: "numeric" });
}

/**
 * "4 / 14 확인". 명단을 아직 못 채운 기수는 개수 대신 그 사실을 적는다 —
 * "0 / 0 확인"은 아무도 못 찾았다는 뜻으로 읽혀서 사실과 다르다.
 */
export function formatCoverage(coverage: Coverage, locale: Locale): string {
  const dict = getDictionary(locale).season;
  if (coverage.total === 0) return dict.coveragePending;
  return fill(dict.coverage, {
    found: coverage.found,
    total: coverage.total,
  });
}

/**
 * 프로그램 화면의 부제 한 줄. "{seasons}개 기수 · {people}명 중 인스타 {found}개 확인".
 *
 * 명단이 한 줄도 없는 프로그램은 개수 대신 그 사실을 적는다 — "0명 중 0개 확인"은
 * 아무도 못 찾았다는 뜻으로 읽혀서 사실과 다르다(`formatCoverage` 와 같은 이유).
 * 화면과 공유 카드가 여기를 함께 봐서 서로 다른 말을 하지 않는다.
 */
export function formatProgramSummary(
  programId: string,
  totals: Totals,
  locale: Locale,
): string {
  const strings = programStrings(programId, locale);
  return fill(
    totals.people === 0 ? strings.summaryPending : strings.summary,
    totals,
  );
}

/**
 * 언어마다 직업이 들어 있는 칸. 직업은 사람마다 한 줄이라 가명처럼 짝 표로
 * 번역하지 않고 출연자에 붙어 있다. `Record<Locale, …>` 라서 언어를 더하면
 * 여기서 컴파일 에러가 난다 — DB 에 칸을 먼저 만들라는 뜻이다.
 */
const OCCUPATION_BY_LOCALE: Record<
  Locale,
  (member: CastMember) => string | undefined
> = {
  ko: (member) => member.occupation,
  en: (member) => member.occupationEn,
  ja: (member) => member.occupationJa,
};

/**
 * 출연자 카드의 직업. 번역이 없으면 한국어 원문 — 가명과 같은 태도다(한 줄짜리
 * 낱말이라 원문이 섞여도 카드는 읽힌다).
 */
export function localizeOccupation(
  member: CastMember,
  locale: Locale,
): string | undefined {
  return OCCUPATION_BY_LOCALE[locale](member) || member.occupation;
}

/**
 * 기수 상세의 검색 결과 설명에 들어가는 출연자 몇 명. "광수(39·이비인후과 의사), …"
 *
 * `25기` 로 검색한 사람이 먼저 궁금한 건 누가 나왔는지라, 사이트 소개 대신
 * 그걸 보여 준다. **카드와 달리 한국어로 떨어뜨리지 않는다** — 그 언어로 된
 * 직업이 있는 사람만 고르고, 한 명도 없으면 `undefined` 라 예전 문구를 쓴다.
 * 영어 문장 한가운데 한국어 직업이 끼면 검색 결과 한 줄이 통째로 안 읽힌다. 데이터가 남자·여자 순으로 쌓여
 * 있어서 앞에서 자르면 한쪽만 나오므로 번갈아 고른다.
 */
export function formatMetaCast(
  cast: CastMember[],
  locale: Locale,
): string | undefined {
  const dict = getDictionary(locale).season;
  const occupationOf = OCCUPATION_BY_LOCALE[locale];
  const listed = cast.filter((member) => occupationOf(member));
  const men = listed.filter((member) => member.gender === "male");
  const women = listed.filter((member) => member.gender === "female");
  const picked = Array.from(
    { length: Math.max(men.length, women.length) },
    (_, i) => [men[i], women[i]],
  )
    .flat()
    .filter((member): member is CastMember => member !== undefined)
    .slice(0, META_CAST_COUNT);
  if (picked.length === 0) return undefined;

  return picked
    .map((member) =>
      fill(
        member.ageAtAiring ? dict.metaCastMember : dict.metaCastMemberNoAge,
        {
          alias: localizeAlias(member.alias, locale),
          age: member.ageAtAiring ?? "",
          occupation: (occupationOf(member) ?? "")
            .replaceAll(OCCUPATION_ASIDE, "")
            .trim(),
        },
      ),
    )
    .join(dict.metaCastSeparator);
}

/**
 * 기수 머리글의 방송 줄. "2022년 8월 24일 ~ 10월 26일 방영 · 10회" / "2026년 10월 7일부터 방영 중".
 *
 * **날짜까지 적는다**(2026-11-16) — `나는솔로 10기` 로 검색한 사람에게 네이버 AI
 * 브리핑이 내는 첫 문장이 방송 기간이고, 월 단위로는 그 문장의 재료가 못 됐다.
 * 날짜는 회차별 정리에서 온다(`getAirPeriod`). 회차가 없는 기수는 예전대로 월이다.
 * 방영 중에는 횟수를 적지 않는다 — 회차 정리가 방송보다 늦게 올라와 틀린 숫자가 된다.
 */
export function formatAirPeriod(season: Season, locale: Locale): string {
  const dict = getDictionary(locale).season;
  const period = getAirPeriod(season);
  if (!period) {
    const date = formatAirDate(season.airDate, locale);
    return date ? fill(dict.aired, { date }) : "";
  }

  const first = formatFullDate(period.first, locale);
  if (season.onAir) return fill(dict.airingSince, { first });

  // 한국어는 같은 해에 끝났으면 끝 날짜의 연도를 뺀다 — 한 줄에 같은 연도가 두 번 찍힌다.
  const sameYear = period.first.slice(0, 4) === period.last.slice(0, 4);
  const last =
    locale === "ko" && sameYear
      ? formatEpisodeDate(period.last, locale)
      : formatFullDate(period.last, locale);
  return fill(dict.airedPeriod, { first, last, count: period.episodes });
}

/**
 * "영철·현숙, 광수·영자". 최종 선택이 방송되지 않았거나 커플이 없으면 `undefined` —
 * 그 둘을 가르는 건 쓰는 쪽이 `getFinalCouples` 로 한다.
 */
export function formatFinalCouples(
  season: Season,
  locale: Locale,
): string | undefined {
  const couples = getFinalCouples(season);
  if (!couples || couples.length === 0) return undefined;

  const dict = getDictionary(locale).season;
  return couples
    .map(([a, b]) =>
      fill(dict.couplePair, {
        a: localizeAlias(a.alias, locale),
        b: localizeAlias(b.alias, locale),
      }),
    )
    .join(dict.coupleSeparator);
}

/** 기수 카드가 쓰는 문구 묶음. 라벨과 특집이 늘 같이 필요해서 함께 만든다. */
export function localizeSeason(season: Season, locale: Locale) {
  return {
    label: localizeSeasonLabel(season.programId, season.number, locale),
    special: season.special ? localizeSpecial(season.special, locale) : "",
    airDate: formatAirDate(season.airDate, locale),
  };
}

/**
 * 기수 소개를 문단 단위로. 관리자에서 빈 줄로 문단을 나눈다.
 *
 * **없는 언어는 빈 배열이다 — 한국어로 떨어뜨리지 않는다.** 이름·특집은 한
 * 낱말이라 원문이 섞여도 읽히지만, 영어 화면 한가운데 한국어 문단은 그 화면을
 * 못 읽게 만든다.
 */
/**
 * 회차별 정리. **지금은 한국어로만 쓰므로 다른 언어는 빈 배열이다** — 기수 소개와
 * 같은 이유다(영어 화면 한가운데 한국어 글 한 편은 그 화면을 못 읽게 만든다).
 * 번역을 붙이면 블록에 언어 칸을 더하고 여기서 고른다.
 */
export function seasonEpisodes(season: Season, locale: Locale): Episode[] {
  return locale === "ko" ? (season.episodes ?? []) : [];
}

export function seasonDescription(season: Season, locale: Locale): string[] {
  return (season.descriptions?.[locale] ?? "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

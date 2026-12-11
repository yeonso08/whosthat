/** 계정 확인 상태. PLANNING.md 의 verified/lastVerified 를 화면에서 쓰는 형태로 좁힌 것. */
export type AccountStatus =
  /** 계정을 찾아서 확인까지 마쳤다. instagramHandle 이 반드시 있다. */
  | "found"
  /** 찾아봤고, 계정이 없다는 것까지 확인했다. */
  | "none"
  /** 아직 못 찾았다. 제보를 받는 상태. */
  | "searching"
  /**
   * 계정을 확인했는데 본인이 비공개로 돌렸다. 핸들은 DB 에 남겨 두지만(다시
   * 공개되면 되살리려고) 화면에는 내지 않는다 — 잠근 건 노출을 원하지 않는다는
   * 뜻이고, 눌러도 아무것도 볼 수 없다.
   */
  | "private";

export type CastMember = {
  id: string;
  /** 실명. 공개된 경우에만 채운다 — 모르면 비워 두고 가명으로만 보여준다. */
  name?: string;
  /** 방송에서 쓰는 가명. 영수·정숙·옥순처럼 기수마다 반복되는 고정 이름. */
  alias: string;
  gender: "male" | "female";
  occupation?: string;
  /**
   * 직업의 영어·일본어. 사람마다 한 줄이라 이름처럼 번역 표가 아니라 출연자에
   * 붙어 있다. 비어 있을 수 있다 — 화면은 `localizeOccupation` 으로 꺼낸다.
   */
  occupationEn?: string;
  occupationJa?: string;
  /** 방영 당시 나이. */
  ageAtAiring?: number;
  /**
   * 같은 사람의 다른 출연과 묶는 열쇠. 관리자 백엔드가 사람(people)과 출연을 나눠
   * 준다(2026-11-13) — 이름·계정·근거·사진은 사람에 붙은 값이라 같은 personId 의
   * 출연은 늘 같은 값이다. 출신 줄·검색 연결이 이걸로 사람을 잇는다.
   */
  personId: number;
  /** /public 아래 경로. 없으면 화면에서 가명 배지가 대신 나온다. */
  profileImageUrl?: string;
  status: AccountStatus;
  /** "found" 면 반드시, "private" 면 다시 확인하려고 남겨 둔다. 화면에 내는 건 "found" 뿐이다. @ 없이 핸들만. */
  instagramHandle?: string;
  /** 마지막으로 확인한 날짜 (YYYY-MM-DD). "searching" 이면 없다. */
  lastVerified?: string;
  /** 어떻게 확인했는지. 직접 검색 / 제보 등. */
  source?: string;
};

/**
 * 카드의 출신 줄 한 칸 — 같은 사람이 먼저 나온 출연. `text` 는 이미 그 화면
 * 언어로 만든 `나는 솔로 16기 상철` 이고, `href` 는 그 기수 화면의 그 사람 카드다.
 */
export type EarlierAppearance = { text: string; href: string };

export type Season = {
  id: string;
  programId: string;
  /**
   * 기수·시즌 번호. 화면에 보이는 라벨("20기"·"시즌 4")은 저장하지 않고
   * 프로그램별로 사전이 만든다 — 프로그램마다 부르는 말이 다르기 때문이다.
   * 정렬도 이 값을 본다.
   */
  number: number;
  /** 예: "2024-08". 확인 못 한 기수는 빈 문자열로 두고 화면에서 생략한다. */
  airDate: string;
  /** 예: "3차 모태솔로 특집". 특집이 아닌 기수는 없다. */
  special?: string;
  onAir: boolean;
  /**
   * 이 기수 화면의 내용(기수·출연자·소개 문단)이 마지막으로 바뀐 때(ISO 8601).
   * DB 트리거가 올리는 값이라 계정이 아닌 변경도 잡힌다 — sitemap 의 lastmod 다.
   */
  updatedAt: string;
  /**
   * 언어 코드 → 기수 소개 문단(방송에 나온 사실만). DB 에서 온 값이고 관리자에서
   * 편집한다. **없는 언어가 있을 수 있고, 그 화면에서는 자리가 통째로 빠진다**
   * (`seasonDescription`).
   */
  descriptions?: Partial<Record<string, string>>;
  /**
   * 출연진 명단. 인원 구성을 확인하지 못한 기수는 빈 배열로 둔다 —
   * 6:6 이 아닌 기수가 있어서 기본 로스터를 찍어 넣으면 없는 사람을 만들게 된다.
   */
  cast: CastMember[];
  /**
   * 회차별 정리 — 방송 날짜순(API 가 정렬한다). 지금은 한국어로만 쓴다
   * (`seasonEpisodes` 가 다른 언어에서 빈 배열을 준다).
   */
  episodes: Episode[];
};

/** 회차별 정리의 한 회차. 방송 날짜마다 하나다. */
export type Episode = {
  id: number;
  /** YYYY-MM-DD */
  airDate: string;
  title: string;
  /** 위에서부터 화면에 나가는 순서다. */
  blocks: EpisodeBlock[];
  /** 이 글을 쓰며 본 방송 뒤 기사. 글 끝에 링크로 나간다. 옛 회차에는 없다. */
  sources?: EpisodeSource[];
  /** 글의 작성·수정 시각(ISO). DB 트리거가 매긴다 — 옛 응답에는 없다. */
  createdAt?: string;
  updatedAt?: string;
};

/** 회차 글의 출처 기사 하나. */
export type EpisodeSource = {
  /** 언론사 — "스포츠경향" */
  outlet: string;
  /** 기사가 나온 날, YYYY-MM-DD */
  published: string;
  url: string;
};

/** 시청자 투표의 후보 한 명 — 투표 상자가 그리는 데 필요한 것만(`EpisodeVote`). */
export type VoteCandidate = {
  id: string;
  alias: string;
  gender: CastMember["gender"];
  profileImageUrl?: string;
};

/**
 * 한 회차의 투표 현황(API `GET /votes/...` 그대로). 득표가 0 인 사람은 `counts` 에
 * 키가 없다 — 후보 명단으로 0 을 채운다(`rankVotes`).
 */
/** 기수 → 방송일 → 출연자 → 표. API `GET /votes/{program}` 그대로다. */
export type ProgramVotes = Record<string, Record<string, Record<string, number>>>;

export type VoteResults = {
  open: boolean;
  /** ISO 시각. 방송 다음 주 같은 요일 밤 10시(KST) — API 가 정한다. */
  closesAt: string;
  counts: Record<string, number>;
};

/**
 * 블록 한 칸. `text` 의 `[영수]` 는 그 사람 카드로 가는 링크가 된다.
 * `quote`·`profile` 은 `memberId` 가, `picks` 는 `round` 가 반드시 있다(DB 제약).
 */
export type EpisodeBlock = {
  kind: "text" | "quote" | "profile" | "picks";
  body: string | null;
  memberId: string | null;
  round: PickRound | null;
};

/**
 * 한 번의 선택. **고른 사람마다 한 줄이고, 줄이 없으면 기록을 못 찾은 것이다.**
 * `chosenId` 가 null 이면 "선택하지 않았다" 는 방송 사실이다 — 둘을 섞지 않는다.
 * 커플은 저장하지 않는다 — 최종 선택에서 서로 고른 짝을 `finalCouples` 가 센다.
 */
export type PickRound = {
  label: string;
  chooser: "female" | "male" | "both";
  isFinal: boolean;
  note: string | null;
  picks: { chooserId: string; chosenId: string | null }[];
};

/**
 * 프로그램마다 언어별로 화면에 쓰는 말 한 벌.
 *
 * **여기 있는 건 사전(코드)이 아니라 DB 에서 온 값이다.** 사전에 두면 관리자
 * 화면에서 프로그램을 만들어도 배포 전까지 화면에 안 나온다 — 프로그램은
 * 콘텐츠고, 그에 딸린 이름·라벨도 콘텐츠라서 함께 움직여야 한다.
 *
 * **문장을 통째로 담는다.** 낱말만 두고 조립하면 어순이 다른 언어에서 깨진다.
 */
export type ProgramStrings = {
  name: string;
  about: string;
  /** "{n}기" / "Season {n}" — 숫자 위치가 언어·프로그램마다 다르다. */
  seasonLabel: string;
  heading: string;
  pastSeasons: string;
  latest: string;
  summary: string;
  summaryPending: string;
  searchPlaceholder: string;
  seasonsHeading: string;
  /**
   * 좁은 자리(홈 포스터 판·방영 중 줄·홈 검색 결과)에 쓰는 짧은 이름 — `나솔사계`.
   * 정식 이름이 포스터 판에서 세 줄로 접히고 방영 중 줄에서 기수 라벨을 밀어내서
   * 더했다(2026-11-12). 비면 `name` 이다(`localizeProgramShortName`). 한국어 기수·회차
   * 페이지 제목(`<title>`·`og:title`)도 이 이름이다 — 정식 이름이면 60자가 넘어
   * 네이버가 불이익으로 적은 "과도한 길이" 였다(2026-12-07, `titleProgramName`). 설명문·머리글·탐색경로·
   * JSON-LD 는 정식 이름 그대로다 — 검색엔진에 정식 이름도 보여야 한다.
   */
  shortName?: string;
};

export type Program = {
  id: string;
  /** 한국어 원문. 화면에 나가는 이름은 아래 `strings` 가 언어별로 갖는다. */
  name: string;
  /**
   * 언어 코드 → 그 언어 문구. **없는 언어가 있을 수 있다** — 관리자에서 만들고
   * 아직 번역을 안 넣은 상태다. 그때는 한국어로 떨어진다(`programStrings`).
   */
  strings?: Partial<Record<string, ProgramStrings>>;
  type: string;
  platform: string;
  /**
   * 홈 격자에 거는 프로그램 포스터. `/public` 아래 경로다(핫링크 금지).
   * 비워 두면 화면이 이름을 활자로 앉힌 판으로 알아서 넘어간다 —
   * `CastMember.profileImageUrl` 과 같은 태도다.
   */
  posterUrl?: string;
  seasons: Season[];
};

/** 한 기수의 계정 확인 현황. 목록·상세 양쪽에서 같은 계산을 쓰려고 뽑아 둔다. */
export type Coverage = Record<AccountStatus, number> & { total: number };

/**
 * 방영 당시 나이·직업이 한 사람이라도 있는지. 둘 다 방송 때 값으로 고정돼 해가 바뀌어도
 * 안 바뀐다 — 기수 상세가 "방영 당시 기준" 줄을 걸지 이걸로 정한다(없는 기수엔 안 건다).
 */
export function hasAiringFacts(cast: CastMember[]): boolean {
  return cast.some((member) => Boolean(member.ageAtAiring || member.occupation));
}

export function getCoverage(cast: CastMember[]): Coverage {
  // AccountStatus 에 상태가 늘면 이 리터럴에서 컴파일 에러가 난다.
  // 새 상태가 어디에도 안 세어진 채 조용히 지나가는 걸 막는 장치다.
  const byStatus: Record<AccountStatus, number> = {
    found: 0,
    none: 0,
    searching: 0,
    private: 0,
  };

  for (const member of cast) {
    byStatus[member.status] += 1;
  }

  return { ...byStatus, total: cast.length };
}

/** 사이트 전체 집계. 키 이름은 사전의 자리표시자(`{seasons}`·`{people}`·`{found}`)와 맞춰 둔다. */
export type Totals = { seasons: number; people: number; found: number };

/**
 * 홈 머리글과 홈 OG 카드가 같은 숫자를 말하게 한다.
 *
 * 두 곳에서 각자 세던 것을 모았다 — 공유 카드는 눌러서 도착할 화면을 미리
 * 보여 주는 것이라, 숫자가 어긋나면 카드가 그 페이지에 대해 거짓말을 한다.
 */
export function getTotals(seasons: Season[]): Totals {
  return seasons.reduce<Totals>(
    (acc, season) => {
      const coverage = getCoverage(season.cast);
      return {
        seasons: acc.seasons + 1,
        people: acc.people + coverage.total,
        found: acc.found + coverage.found,
      };
    },
    { seasons: 0, people: 0, found: 0 },
  );
}

/** 사이트 전체 집계. 키 이름은 홈 사전의 자리표시자(`{programs}`)와 맞춰 둔다. */
export type SiteTotals = { programs: number; people: number; found: number };

/** 홈 머리글과 홈 OG 카드가 같은 숫자를 말하게 한다 — `getTotals` 와 같은 이유다. */
export function getSiteTotals(programs: Program[]): SiteTotals {
  return programs.reduce<SiteTotals>(
    (acc, program) => {
      const totals = getTotals(program.seasons);
      return {
        programs: acc.programs + 1,
        people: acc.people + totals.people,
        found: acc.found + totals.found,
      };
    },
    { programs: 0, people: 0, found: 0 },
  );
}

/**
 * 검색이 훑는 최소 데이터.
 *
 * 이 인덱스는 통째로 클라이언트에 실려 나간다 — 원본 JSON(56KB)을 그대로
 * 내려보내지 않으려고 화면에 쓰는 필드만 남긴 것이다. `source`·`lastVerified`
 * 같은 근거 자료는 기수 상세에서만 필요하므로 여기 넣지 않는다.
 */
export type IndexedMember = {
  id: string;
  alias: string;
  name?: string;
  status: AccountStatus;
  /** CastMember.instagramHandle 과 같은 값. 결과 줄에 핸들을 보여주려고 싣는다. */
  handle?: string;
  /** 화면에 안 나오고 검색만 훑는 글자. 번역된 화면에서 원문(한글)을 받는 자리다. */
  keywords?: string;
};

export type IndexedSeason = {
  id: string;
  /** 결과 줄이 어느 프로그램의 시즌으로 이동할지 정한다. */
  programId: string;
  /**
   * 여러 프로그램을 한 인덱스에 담았을 때만 채운다 — 홈 검색의 결과 줄이
   * 프로그램을 밝히는 자리다. 프로그램 화면의 인덱스는 한 프로그램뿐이라
   * 매 줄에 같은 이름을 반복할 이유가 없어서 비운다.
   */
  programName?: string;
  label: string;
  special?: string;
  /** "4 / 14 확인" 처럼 이미 그 화면 언어로 만들어 둔 문구. 검색은 클라이언트라 사전을 못 본다. */
  coverage: string;
  /** 화면에 안 나오고 검색만 훑는 글자. 번역된 화면에서 원문(한글)을 받는 자리다. */
  keywords?: string;
  cast: IndexedMember[];
};

export type SearchIndex = IndexedSeason[];

/** 사람 결과는 어느 기수인지까지 알아야 이동할 곳이 정해진다. */
export type MemberHit = {
  member: IndexedMember;
  programId: string;
  seasonId: string;
  seasonLabel: string;
};

export type SearchResults = {
  seasons: IndexedSeason[];
  members: MemberHit[];
  /** 사람 결과가 상한에 걸려 잘렸다. 화면에서 좁히는 법을 안내한다. */
  membersTruncated: boolean;
};

/** 최종 선택에서 서로를 고른 짝. 저장하지 않고 선택 줄에서 센다 — 두 곳에 적으면 어긋난다. */
export function finalCouples(round: PickRound): [string, string][] {
  const chose = new Map(round.picks.map((p) => [p.chooserId, p.chosenId]));
  return round.picks.flatMap(({ chooserId, chosenId }) =>
    chosenId && chose.get(chosenId) === chooserId && chooserId < chosenId
      ? [[chooserId, chosenId] as [string, string]]
      : [],
  );
}

/**
 * 최종 커플을 화면에 내는 순서로. 남자를 앞에 두고, 짝은 출연진 격자의 순서로 둔다 —
 * id 순으로 두면 격자와 어긋난다. 회차별 정리의 커플 카드와 기수 머리글이 같은
 * 순서를 말해야 해서 한 곳에서 정한다.
 */
export function orderedFinalCouples(
  round: PickRound,
  cast: CastMember[],
): [CastMember, CastMember][] {
  const byId = new Map(cast.map((member) => [member.id, member]));
  const order = cast.map((member) => member.id);
  return finalCouples(round)
    .flatMap(([a, b]) => {
      const first = byId.get(a);
      const second = byId.get(b);
      if (!first || !second) return [];
      return [
        (first.gender === "male" ? [first, second] : [second, first]) as [
          CastMember,
          CastMember,
        ],
      ];
    })
    .sort((x, y) => order.indexOf(x[0].id) - order.indexOf(y[0].id));
}

/**
 * 기수의 최종 커플. **최종 선택이 아직 방송되지 않았으면(또는 고르는 형식이 아닌
 * 프로그램이면) `undefined`, 방송됐는데 커플이 없으면 빈 배열이다** — 둘은 다른
 * 방송 사실이라 섞지 않는다.
 */
export function getFinalCouples(
  season: Season,
): [CastMember, CastMember][] | undefined {
  const round = season.episodes
    .flatMap((episode) => episode.blocks)
    .find((block) => block.kind === "picks" && block.round?.isFinal)?.round;
  return round ? orderedFinalCouples(round, season.cast) : undefined;
}

/** 방송 기간. 회차별 정리의 첫 방송일·마지막 방송일·방송 횟수다(YYYY-MM-DD). */
/**
 * 회차 글의 소제목 표기. **문단 블록의 글이 이 말로 시작하면 소제목이다**
 * (`## 순자의 2대1 데이트`). 블록 종류를 하나 더 만들지 않고 글머리 약속으로 둔
 * 건, 종류를 늘리면 DB 제약·API 검사·관리자 화면을 함께 고쳐야 해서다 —
 * 관리자에서는 문단 블록에 그대로 적으면 된다.
 */
const EPISODE_HEADING_PREFIX = "## ";

/** 이 블록이 소제목이면 그 글자를, 아니면 undefined 를 준다. */
export function getEpisodeHeading(block: EpisodeBlock): string | undefined {
  return block.kind === "text" && block.body?.startsWith(EPISODE_HEADING_PREFIX)
    ? block.body.slice(EPISODE_HEADING_PREFIX.length).trim()
    : undefined;
}

/**
 * 회차 글의 목록 표기. **문단 블록의 모든 줄이 이 말로 시작하면 목록이다**
 * (`- 첫인상 (10월 7일) — 순자와 현숙이 3표씩`). 지금까지의 흐름이나 회차가 끝난
 * 뒤 마음의 방향처럼 나란한 사실을 한 줄씩 세울 때 쓴다. 소제목과 같은 이유로
 * 블록 종류가 아니라 글머리 약속이다.
 */
const EPISODE_LIST_PREFIX = "- ";

/** 이 블록이 목록이면 줄들을, 아니면 undefined 를 준다. */
export function getEpisodeList(block: EpisodeBlock): string[] | undefined {
  if (block.kind !== "text" || !block.body) return undefined;
  const lines = block.body.split("\n").map((line) => line.trim()).filter(Boolean);
  return lines.length > 0 && lines.every((line) => line.startsWith(EPISODE_LIST_PREFIX))
    ? lines.map((line) => line.slice(EPISODE_LIST_PREFIX.length))
    : undefined;
}

/** 홈의 "최근 방송" 한 줄 — 어느 기수의 어느 회차인지. */
export type LatestEpisode = { season: Season; episode: Episode };

/**
 * 회차를 한두 줄로 보여 줄 때 쓰는 글 — 그 회차의 첫 문단이다. 본문은 출연자
 * 이름을 `[영수]` 로 적어 두는데(기수 화면이 그걸 카드 링크로 바꾼다), 여기서는
 * 링크를 걸 자리가 아니라 괄호만 벗긴다. 문단이 없는 회차는 빈 글이다.
 */
export function getEpisodeExcerpt(episode: Episode): string {
  // 소제목과 목록은 건너뛴다 — 맛보기 자리에 제목 한 줄이나 `- ` 가 붙은 줄이
  // 나오면 글이 없는 것처럼 보인다.
  const first = episode.blocks.find(
    (block) =>
      block.kind === "text" &&
      block.body &&
      getEpisodeHeading(block) === undefined &&
      getEpisodeList(block) === undefined,
  );
  return (first?.body ?? "").replace(/\[([^\]]+)\]/g, "$1");
}

/**
 * 회차 글의 분량 — 문단·인용·자기소개의 글자 수. 선택 상자는 세지 않는다(줄 수가
 * 출연자 수만큼이라 글이 한 줄이어도 길어 보인다). 색인 여부가 이 수를 본다.
 */
export function getEpisodeLength(episode: Episode): number {
  return episode.blocks.reduce((sum, block) => sum + (block.body?.length ?? 0), 0);
}

/**
 * 최종 커플 모음의 한 칸 — 한 기수와 그 기수의 최종 커플. 커플이 없는 기수도
 * 빈 배열로 들어온다(최종 선택은 방송됐는데 아무도 안 맺어진 것이다).
 */
export type SeasonCouples = {
  season: Season;
  couples: [CastMember, CastMember][];
};

/** 최종 커플 모음의 한 묶음 — 프로그램 하나와 최종 선택이 방송된 기수들. */
export type ProgramCouples = {
  program: Program;
  seasons: SeasonCouples[];
};

/**
 * 회차별 정리 모음의 한 묶음 — 프로그램 하나와 회차 글이 있는 기수들(최신 기수부터).
 * 기수의 회차는 `season.episodes` 를 그대로 본다.
 */
export type ProgramEpisodes = {
  program: Program;
  seasons: Season[];
};

/** 묶음들의 회차 글 수. 모음 화면의 머리글·탭과 홈의 판이 같은 셈을 쓴다. */
export function countEpisodes(groups: ProgramEpisodes[]): number {
  return groups.reduce(
    (sum, { seasons }) =>
      sum + seasons.reduce((n, season) => n + (season.episodes?.length ?? 0), 0),
    0,
  );
}

/** 묶음들의 커플 수. 모음 화면의 머리글·탭과 홈의 판이 같은 셈을 쓴다. */
export function countCouples(groups: ProgramCouples[]): number {
  return groups.reduce(
    (sum, { seasons }) =>
      sum + seasons.reduce((n, { couples }) => n + couples.length, 0),
    0,
  );
}

export type AirPeriod = { first: string; last: string; episodes: number };

/**
 * 회차별 정리에서 방송 기간을 뽑는다. 따로 저장하지 않는다 — 회차가 기사로 확인한
 * 방송일을 이미 갖고 있어서, 두 곳에 적으면 한 회를 더할 때 어긋난다.
 * 회차별 정리가 없는 기수(솔로지옥)는 `undefined` 라 화면이 월 단위(`airDate`)로 간다.
 */
export function getAirPeriod(season: Season): AirPeriod | undefined {
  const first = season.episodes[0];
  const last = season.episodes[season.episodes.length - 1];
  if (!first || !last) return undefined;
  return { first: first.airDate, last: last.airDate, episodes: season.episodes.length };
}

/**
 * 솔로나라 기록(숙소와 게임)의 한 줄이 무엇을 정하는 장면인지. 판 안에서 이 순서로
 * 묶어 보인다 — 방송에서 나오는 순서(첫인상 → 데이트 → 랜덤 → 슈퍼 데이트권)다.
 */
export const SOLONARA_ITEM_KINDS = [
  "firstImpression",
  "dateChoice",
  "random",
  "superDate",
] as const;
export type SolonaraItemKind = (typeof SOLONARA_ITEM_KINDS)[number];

/**
 * 게임·방식 하나 — 이름, 따라 할 수 있게 적은 진행 방법, 방송에서 어떻게 됐는지(있으면).
 * `date` 는 그 장면이 나온 방송일로, 출처를 되짚을 때 쓴다(화면에는 안 나온다).
 */
export type SolonaraItem = {
  kind: SolonaraItemKind;
  /** 누가 고르는 판인지 — 첫인상·데이트 선택에만 있다. 랜덤·게임은 다 같이 한다. */
  who?: "male" | "female";
  name: string;
  how: string;
  scene?: string;
  date: string;
};

/**
 * 한 기수의 숙소와 방식들. `stay` 가 없으면 출처가 엇갈려 이름을 못 정한 기수고,
 * `address` 가 없으면 이름만 알려진 곳이다.
 */
export type SolonaraSeason = {
  season: Season;
  stay: { name: string; address: string | null } | null;
  items: SolonaraItem[];
};

/**
 * 게시판 — 프로그램마다 하나(`docs/BOARD.md`). API(`nukko-admin-api` `routers/board.py`)의 응답
 * 모양 그대로다. 사람은 닉네임으로만 보인다 — 사용자 id 는 API 가 내지 않는다.
 */
export type BoardSort = "latest" | "popular";

export type BoardPostSummary = {
  id: number;
  /** 글이 있는 게시판. 게시판 홈(`전체`)이 글마다 프로그램 이름을 달고 글 주소를 만든다. */
  programId: string;
  title: string;
  /** 본문 앞 140자. 목록이 두 줄로 자른다. */
  excerpt: string;
  nickname: string;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  viewCount: number;
  /** 글의 첫 사진. */
  thumbnail: string | null;
};

export type BoardPostPage = {
  items: BoardPostSummary[];
  page: number;
  hasNext: boolean;
};

export type BoardComment = {
  id: number;
  parentId: number | null;
  /** 지운 댓글은 답글이 남아 있을 때만 자리로 온다 — 그때 닉네임·내용이 비어 있다. */
  nickname: string | null;
  isPostAuthor: boolean;
  body: string;
  image: string | null;
  deleted: boolean;
  createdAt: string;
  likeCount: number;
};

export type BoardPost = {
  id: number;
  programId: string;
  title: string;
  body: string;
  images: string[];
  nickname: string;
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  viewCount: number;
  comments: BoardComment[];
};

/** 로그인한 사람의 게시판 이름표. 닉네임이 없으면 아직 가입 전이다. */
export type BoardMe = { nickname: string | null; banned: boolean };

/** 한 글에서 로그인한 사람에게만 다른 것. */
export type BoardMyState = {
  liked: boolean;
  likedComments: number[];
  mine: boolean;
  myComments: number[];
};

export type BoardReportReason = "abuse" | "privacy" | "spam" | "sexual" | "other";

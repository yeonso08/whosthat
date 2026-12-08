"use client";

import { Check, Share, UserRound } from "lucide-react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/lib/i18n";
import { fill } from "@/lib/template";
import type { VoteCandidate, VoteResults } from "@/lib/types";
import { formatVoteDeadline, rankVotes, voteClosesAt } from "@/lib/vote";
import { episodeVotesQuery, postVote, VOTE_QUERY_ROOT } from "@/lib/vote-queries";

type Gender = VoteCandidate["gender"];

type Strings = Dictionary["episodeVote"];

type Props = {
  /** 서버가 그린 머리 — 어느 기수·회차의 투표인지. */
  heading: ReactNode;
  /** 닫혔는데 표가 하나도 없을 때 대신 그릴 것. 없으면 아무것도 안 그린다. */
  fallback?: ReactNode;
  /** `episodeVotesUrl` 이 만든 주소. */
  endpoint: string;
  /** 회차 방송일(`2026-11-18`). API 답 전에 마감을 셈하는 데 쓴다. */
  airDate: string;
  candidates: VoteCandidate[];
  /** 공유할 때 주소와 함께 보낼 한 문장(`나는 솔로 34기 시청자 투표 — …`). */
  shareText: string;
  strings: Strings;
  locale: string;
};

/** 브라우저 하나를 가리키는 무작위 토큰의 저장 키. 로그인이 없어서 이게 "한 사람" 이다. */
const VOTER_KEY = "nukko:voter";
/** 이 브라우저가 그 회차·성별에 누구를 찍었는지. 결과에서 "내 선택" 을 표시한다. */
const PICK_KEY_PREFIX = "nukko:vote:";
const GENDERS: Gender[] = ["male", "female"];

/** 회차 글의 성별 색 — 본문 사람 카드와 같은 짝이다(`season-episodes.tsx` 의 TONE). */
const TONE = {
  male: { text: "text-he", soft: "bg-he-soft", bar: "bg-he", ring: "ring-he", button: "bg-he" },
  female: { text: "text-she", soft: "bg-she-soft", bar: "bg-she", ring: "ring-she", button: "bg-she" },
} as const;

/** 후보 사진 칸. 고르는 격자는 휴대폰 3열 · 넓으면 4열이다. */
const PICK_PHOTO_SIZES = "(min-width: 1024px) 90px, 30vw";
const RESULT_PHOTO_SIZES = "40px";
/** 공유 시트가 없는 브라우저에서 주소를 복사한 뒤 "복사했습니다" 를 보여 주는 시간. 읽을 만큼만 둔다. */
const COPIED_MS = 2000;

// localStorage 는 사생활 보호 창·차단된 사이트 데이터에서 비거나 던진다 — 그래도 투표는 된다.
function pickKey(endpoint: string, gender: Gender): string {
  return `${PICK_KEY_PREFIX}${endpoint}:${gender}`;
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 저장이 안 되면 새로고침 뒤 다시 찍을 수 있다 — 서버의 IP 상한이 남는다.
  }
}

function removeStorage(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // 못 지우면 새로고침 뒤 "내 선택" 이 남는다 — 서버에는 표가 없다.
  }
}

function voterToken(): string {
  const saved = readStorage(VOTER_KEY);
  if (saved) return saved;
  const token = crypto.randomUUID();
  writeStorage(VOTER_KEY, token);
  return token;
}

/** 이 브라우저가 그 회차·성별에 찍은 사람. 정적 HTML 에는 없으니 서버 렌더 값은 없음이다. */
function useStoredPick(endpoint: string, gender: Gender): string | null {
  return useSyncExternalStore(
    subscribeNothing,
    () => readStorage(pickKey(endpoint, gender)),
    () => null,
  );
}

/**
 * 셈한 마감 전인지. 페이지는 빌드 때 구워지므로 서버 값은 "열림" 으로 두고 브라우저가 시계를
 * 본다 — 빌드 시각으로 정하면 마감 뒤 방문자에게 서버 HTML 과 화면이 어긋난다.
 */
function useOpenByClock(closesAt: string): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => Date.now() < new Date(closesAt).getTime(),
    () => true,
  );
}

// 다른 탭의 투표까지 따라갈 이유는 없다 — 저장소 값은 처음 그릴 때 한 번 읽으면 된다.
function subscribeNothing() {
  return () => {};
}

/**
 * 한 회차의 시청자 투표(투표 화면의 "진행 중인 투표"). 현황은 브라우저가 API 에서 읽는다
 * — 페이지는 정적이다.
 *
 * - **API 답을 기다리지 않는다**(2026-11-22). DB 가 멀어서(뭄바이) 답이 늦을 수 있다 — 후보는
 *   페이지에 있고 마감은 방송일로 셈하므로(`voteClosesAt`) 투표함을 바로 그리고, 표 수만 답이
 *   오면 채운다. 투표 버튼도 누르는 순간 "내 선택"·순위를 보여 주고 저장은 뒤에서 한다. 저장이
 *   실패하면 되돌리고 안내한다.
 * - 셈한 마감이 지났으면 API 답을 기다린다 — 닫혔는데 표가 하나도 없는 회차는 `fallback`,
 *   API 가 안 되면 아무것도 안 그린다.
 * - 찍기 전에는 후보만, 찍은 뒤나 닫힌 뒤에는 **전원의 순위를 보여 준다**(0표 포함).
 * - 현황은 TanStack Query 로 읽는다(`vote-queries.ts`). 한 표를 넣으면 같은 화면의 회차별
 *   결과까지 다시 불러 새로고침 없이 바뀐다.
 */
export function EpisodeVote({
  heading,
  fallback = null,
  endpoint,
  airDate,
  candidates,
  shareText,
  strings,
  locale,
}: Props) {
  const queryClient = useQueryClient();
  const query = episodeVotesQuery(endpoint);
  const { data: results, isError } = useQuery(query);
  const [picks, setPicks] = useState<Partial<Record<Gender, string | null>>>({});
  const [failed, setFailed] = useState<Partial<Record<Gender, boolean>>>({});
  const stored = { male: useStoredPick(endpoint, "male"), female: useStoredPick(endpoint, "female") };

  const closesAt = voteClosesAt(airDate);
  const openByClock = useOpenByClock(closesAt);

  const mutation = useMutation({
    mutationFn: ({ memberId }: { gender: Gender; memberId: string }) =>
      postVote(endpoint, memberId, voterToken()),
    // 누르는 순간 "내 선택"·순위를 보인다. 늦게 온 현황(내 표가 빠진)이 덮지 않게 불러오기를 멈춘다.
    onMutate: async ({ gender, memberId }) => {
      await queryClient.cancelQueries({ queryKey: query.queryKey });
      const before = queryClient.getQueryData(query.queryKey);
      const base = before ?? { open: true, closesAt, counts: {} };
      queryClient.setQueryData(query.queryKey, {
        ...base,
        counts: { ...base.counts, [memberId]: (base.counts[memberId] ?? 0) + 1 },
      });
      writeStorage(pickKey(endpoint, gender), memberId);
      setPicks((current) => ({ ...current, [gender]: memberId }));
      setFailed((current) => ({ ...current, [gender]: false }));
      return { before };
    },
    onSuccess: (data) => queryClient.setQueryData(query.queryKey, data),
    // 보내지 못했다 — 찍기 전으로 되돌린다(마감·상한이었으면 다시 읽은 현황이 말한다).
    onError: (_error, { gender }, context) => {
      // 현황을 받기 전이었으면 "없음" 으로 되돌릴 수 없어서(setQueryData 가 undefined 를 무시한다) 비우고 다시 부른다.
      if (context?.before) queryClient.setQueryData(query.queryKey, context.before);
      else void queryClient.resetQueries({ queryKey: query.queryKey });
      removeStorage(pickKey(endpoint, gender));
      setPicks((current) => ({ ...current, [gender]: null }));
      setFailed((current) => ({ ...current, [gender]: true }));
    },
    // 같은 화면의 회차별 결과·칩까지 새 현황으로(새로고침 없이).
    // 기다리지 않는다 — 기다리면 그동안 투표가 "보내는 중" 으로 남아 숫자가 비어 있다.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: [VOTE_QUERY_ROOT] }),
  });

  // 답이 오기 전에는 셈한 값으로 그린다. 셈한 마감이 지났거나 API 가 안 되면 그릴 것을 모른다.
  if (!results && (isError || !openByClock)) return null;
  const shown: VoteResults = results ?? { open: true, closesAt, counts: {} };
  // 표 수가 서버에서 왔는지 — 내 표만 더한 숫자(`1표 · 100%`)는 진짜 현황이 아니라 비운다.
  const loaded = results !== undefined && !mutation.isPending;
  const total = Object.values(shown.counts).reduce((sum, n) => sum + n, 0);
  if (loaded && !shown.open && total === 0) return fallback;
  // 이번에 찍었거나 되돌렸으면 그 값, 아니면 저장소에 남은 지난 선택이다.
  const pickOf = (gender: Gender) => (gender in picks ? picks[gender] : stored[gender]);
  const voted = GENDERS.some((gender) => pickOf(gender));

  return (
    <section className="flex flex-col gap-4">
      {heading}
      <p className="text-[14px] leading-[1.6] text-muted-foreground break-keep">
        {shown.open
          ? fill(strings.deadline, { date: formatVoteDeadline(shown.closesAt, locale) })
          : strings.closed}
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {GENDERS.map((gender) => {
          const group = candidates.filter((c) => c.gender === gender);
          if (group.length === 0) return null;
          const pick = pickOf(gender);
          return (
            <GenderPanel
              key={gender}
              gender={gender}
              candidates={group}
              results={shown}
              loaded={loaded}
              pick={pick ?? undefined}
              failed={Boolean(failed[gender])}
              strings={strings}
              onVote={(memberId) => mutation.mutate({ gender, memberId })}
            />
          );
        })}
      </div>
      {shown.open && voted && <ShareButton text={shareText} strings={strings} />}
      <p className="text-[12px] leading-[1.7] text-muted-foreground break-keep">{strings.note}</p>
    </section>
  );
}

/**
 * 투표한 뒤에만 나오는 공유 버튼(2026-12-08). 휴대폰은 기기 공유 시트(카카오톡 등)를 열고,
 * 시트가 없는 브라우저는 문장과 주소를 복사한다. 투표 화면 주소를 보낸다 — 회차 글이 아니라
 * 받은 사람이 바로 고를 수 있는 곳이다.
 */
function ShareButton({ text, strings }: { text: string; strings: Strings }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {
        // 시트를 닫았거나 막혔다 — 할 일이 없다.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // 복사도 막힌 브라우저 — 주소창이 남아 있다.
    }
  }

  const Icon = copied ? Check : Share;
  return (
    <button
      type="button"
      onClick={share}
      className="focus-ring press inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-6 py-3 text-[15px] font-bold text-background sm:w-auto sm:self-start"
    >
      <Icon aria-hidden className="size-4" />
      <span aria-live="polite">{copied ? strings.shareCopied : strings.share}</span>
    </button>
  );
}

function GenderPanel({
  gender,
  candidates,
  results,
  loaded,
  pick,
  failed,
  strings,
  onVote,
}: {
  gender: Gender;
  candidates: VoteCandidate[];
  results: VoteResults;
  /** 표 수가 API 에서 왔는지. 오기 전에는 숫자 자리를 비운다(0표로 보이면 거짓말이다). */
  loaded: boolean;
  pick?: string;
  failed: boolean;
  strings: Strings;
  onVote: (memberId: string) => void;
}) {
  const tone = TONE[gender];
  const { total, ranked } = rankVotes(candidates, results.counts);
  const showResults = Boolean(pick) || !results.open;

  return (
    <div className="overflow-hidden rounded-[22px] bg-card shadow-soft">
      <header className={`flex items-baseline justify-between px-5 pt-4 pb-3.5 ${tone.soft}`}>
        <h3 className={`text-[17px] font-bold tracking-[-0.02em] ${tone.text}`}>
          {gender === "male" ? strings.male : strings.female}
        </h3>
        <span className="font-lat text-[13px] font-semibold text-foreground/55">
          {loaded ? fill(strings.votes, { count: total }) : null}
        </span>
      </header>
      {showResults ? (
        <ResultList ranked={ranked} pick={pick} gender={gender} loaded={loaded} strings={strings} />
      ) : (
        <PickGrid candidates={candidates} gender={gender} failed={failed} strings={strings} onVote={onVote} />
      )}
    </div>
  );
}

function PickGrid({
  candidates,
  gender,
  failed,
  strings,
  onVote,
}: {
  candidates: VoteCandidate[];
  gender: Gender;
  failed: boolean;
  strings: Strings;
  onVote: (memberId: string) => void;
}) {
  const tone = TONE[gender];
  const [selected, setSelected] = useState<string>();
  const chosen = candidates.find((c) => c.id === selected);

  return (
    <div className="px-5 pt-4 pb-5">
      <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
        {candidates.map((c) => {
          const active = c.id === selected;
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(c.id)}
                className="focus-ring press flex w-full flex-col items-center gap-1.5 rounded-xl"
              >
                <span
                  className={`relative block aspect-square w-full overflow-hidden rounded-xl bg-elevated text-[22px] transition-shadow duration-200 ${
                    active ? `ring-3 ${tone.ring}` : "ring-1 ring-border"
                  }`}
                >
                  <Photo candidate={c} sizes={PICK_PHOTO_SIZES} />
                </span>
                <span className={`text-[14px] font-semibold ${active ? tone.text : "text-foreground/85"}`}>
                  {c.alias}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={!chosen}
        onClick={() => selected && onVote(selected)}
        className={`focus-ring press mt-5 w-full rounded-xl py-3 text-[15px] font-bold text-background transition-opacity duration-200 disabled:opacity-35 ${tone.button}`}
      >
        {chosen ? fill(strings.submit, { name: chosen.alias }) : strings.choose}
      </button>
      {failed && (
        <p role="alert" className="mt-2 text-[13px] text-muted-foreground">
          {strings.error}
        </p>
      )}
    </div>
  );
}

function ResultList({
  ranked,
  pick,
  gender,
  loaded,
  strings,
}: {
  ranked: ReturnType<typeof rankVotes>["ranked"];
  pick?: string;
  gender: Gender;
  loaded: boolean;
  strings: Strings;
}) {
  const tone = TONE[gender];
  return (
    <ol className="divide-y divide-border px-5 py-1.5">
      {ranked.map((c) => (
        <li key={c.id} className="flex items-center gap-3 py-2.5">
          <span
            className={`font-lat w-8 shrink-0 text-[13px] font-bold ${c.rank === 1 ? tone.text : "text-muted-foreground"}`}
          >
            {fill(strings.rank, { rank: c.rank })}
          </span>
          <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-elevated text-[13px]">
            <Photo candidate={c} sizes={RESULT_PHOTO_SIZES} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[15px] font-semibold">
                {c.alias}
                {c.id === pick && (
                  <span className={`ml-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${tone.soft} ${tone.text}`}>
                    {strings.mine}
                  </span>
                )}
              </span>
              <span className="font-lat shrink-0 text-[13px] font-semibold text-foreground/70">
                {loaded ? `${c.percent}% · ${fill(strings.votes, { count: c.count })}` : "·"}
              </span>
            </div>
            <div className={`mt-1.5 h-1.5 overflow-hidden rounded-full ${tone.soft}`}>
              <div
                className={`h-full rounded-full ${tone.bar} transition-[width] duration-500 ease-soft`}
                style={{ width: `${loaded ? c.percent : 0}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Photo({ candidate, sizes }: { candidate: VoteCandidate; sizes: string }) {
  // 사진이 없으면 옅은 사람 모양 — 출연진 카드와 같은 태도다(이름은 바로 옆에 있다).
  if (!candidate.profileImageUrl) {
    return <UserRound aria-hidden className="absolute inset-0 m-auto size-1/2 text-muted-foreground/40" />;
  }
  return <Image src={candidate.profileImageUrl} alt="" fill sizes={sizes} className="object-cover object-top" />;
}

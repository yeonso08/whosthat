"use client";

import { UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { fill } from "@/lib/template";
import type { VoteCandidate } from "@/lib/types";
import { voteLeaders } from "@/lib/vote";
import { episodeVotesQuery } from "@/lib/vote-queries";

type Props = {
  /** 아래 고정 버튼(`VoteBar`)이 이 판이 화면에 있는지 지켜보는 표식. */
  id: string;
  href: string;
  /** `episodeVotesUrl` 이 만든 그 회차의 투표 주소. */
  endpoint: string;
  /** `이번 회 누가 좋았나요?` */
  title: string;
  /** `현재 1위 {names}` */
  leaderTemplate: string;
  /** 표가 아직 없거나 현황을 받기 전의 둘째 줄. */
  summary: string;
  /** `투표하기` */
  action: string;
  candidates: VoteCandidate[];
};

/** 1위 사진 지름. 판 높이(두 줄 글)와 맞춘다. */
const PHOTO_SIZES = "40px";

/**
 * 방영 중 기수 화면 머리글의 시청자 투표 판(2026-12-08, 사용자가 고른 A 안). 그전의 회색 칩
 * 한 줄은 안내 글자처럼 읽혀 지나쳤다(7일 투표 화면 방문 61회). 지금 1위 두 사람 사진 + 질문 +
 * 검은 버튼이고, 판 전체가 투표 화면으로 간다. 명단이 판 높이만큼 내려가는 건 받아들였다.
 *
 * 칩과 같이 처음부터 그려 두고(나중에 나타나면 머리글이 밀린다), 받아 보니 닫혔으면 감춘다.
 */
export function VoteCard({ id, href, endpoint, title, leaderTemplate, summary, action, candidates }: Props) {
  const { data: results } = useQuery(episodeVotesQuery(endpoint));

  if (results && !results.open) return null;

  const leaders = results ? voteLeaders(candidates, results.counts) : [];
  const names = leaders
    .map((group) => group.map((c) => c.alias).join("·"))
    .filter(Boolean)
    .join(", ");
  // 성별마다 1위 한 사람씩 — 공동 1위면 명단 순서가 앞인 사람이다.
  const faces = leaders.flatMap((group) => group.slice(0, 1));

  return (
    <Link
      id={id}
      href={href}
      className="focus-ring press flex items-center gap-3 rounded-[18px] bg-card p-3.5 shadow-soft"
    >
      {faces.length > 0 && (
        <span className="flex shrink-0">
          {faces.map((c, index) => (
            <span
              key={c.id}
              className={`relative size-10 overflow-hidden rounded-full bg-elevated ring-2 ring-card ${index > 0 ? "-ml-3" : ""}`}
            >
              {c.profileImageUrl ? (
                <Image src={c.profileImageUrl} alt="" fill sizes={PHOTO_SIZES} className="object-cover object-top" />
              ) : (
                <UserRound aria-hidden className="absolute inset-0 m-auto size-1/2 text-muted-foreground/40" />
              )}
            </span>
          ))}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold tracking-[-0.02em] break-keep">{title}</span>
        <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">
          {names ? fill(leaderTemplate, { names }) : summary}
        </span>
      </span>
      <span className="shrink-0 rounded-xl bg-foreground px-3.5 py-2 text-[14px] font-bold text-background">
        {action}
      </span>
    </Link>
  );
}

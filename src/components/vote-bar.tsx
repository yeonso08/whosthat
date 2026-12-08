"use client";

import { ChevronRight, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { VoteCandidate } from "@/lib/types";
import { voteLeaders } from "@/lib/vote";
import { episodeVotesQuery } from "@/lib/vote-queries";

type Props = {
  /** 머리글의 투표 판·칩 `id`. 그게 화면에 있는 동안은 버튼을 숨긴다(같은 말이 둘). */
  watchId: string;
  href: string;
  endpoint: string;
  /** `34기 이번 회 투표하기` */
  label: string;
  candidates: VoteCandidate[];
};

/** 화면 아래에서 띄우는 거리(px). 휴대폰 홈 표시줄은 `env(safe-area-inset-bottom)` 이 따로 더한다. */
const BOTTOM_GAP = 16;
const PHOTO_SIZES = "28px";

/**
 * 머리글 판·칩이 화면 위로 지나간 뒤에야 `true`. 처음 화면에 판이 보이는데 버튼까지 뜨면 같은
 * 말이 둘이다. 판이 아직 아래에 있는 경우(화면이 짧아 판이 안 보이는 처음)도 숨긴다.
 */
function usePassed(watchId: string): boolean {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      setPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchId]);
  return passed;
}

/**
 * 애드센스 자동 광고의 아래 고정 광고 높이. 그 광고도 화면 아래에 붙어 버튼을 가린다 —
 * 광고가 뜨고 닫힐 때(`data-anchor-status`) 높이를 다시 잰다. 위에 붙은 광고는 0 이다.
 */
function useBottomAnchorAd(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const measure = () => {
      const ad = document.querySelector<HTMLElement>('ins.adsbygoogle[data-anchor-status="displayed"]');
      const rect = ad?.getBoundingClientRect();
      setHeight(rect && rect.top > window.innerHeight / 2 ? rect.height : 0);
    };
    const observer = new MutationObserver(measure);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-anchor-status", "style"],
    });
    measure();
    return () => observer.disconnect();
  }, []);
  return height;
}

/**
 * 시청자 투표로 가는 아래 고정 버튼(2026-12-08, 사용자가 고른 B 안). 방문자는 휴대폰으로
 * 기수 화면에 착지해 명단을 쭉 내린다 — 머리글 판을 지나친 뒤에도 투표가 보이게 한다.
 * 방영 중 기수 화면과 투표가 열린 회차 글에 건다. 흑백이다(기수 화면은 유채색을 안 쓴다).
 *
 * 숨어 있을 때도 DOM 에 두고 `inert` 로 탭 순서에서 뺀다 — 나타날 때 미끄러져 올라온다.
 */
export function VoteBar({ watchId, href, endpoint, label, candidates }: Props) {
  const { data: results } = useQuery(episodeVotesQuery(endpoint));
  const passed = usePassed(watchId);
  const adHeight = useBottomAnchorAd();

  if (results && !results.open) return null;

  const faces = results
    ? voteLeaders(candidates, results.counts).flatMap((group) => group.slice(0, 1))
    : [];

  return (
    <div
      inert={!passed}
      className={`fixed inset-x-0 z-40 flex justify-center px-4 transition-[translate,opacity] duration-200 ease-soft motion-reduce:transition-none ${
        passed ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
      style={{ bottom: `calc(${BOTTOM_GAP + adHeight}px + env(safe-area-inset-bottom))` }}
    >
      <Link
        href={href}
        className="focus-ring press flex max-w-full items-center gap-2.5 rounded-full bg-foreground py-2 pr-4 pl-2.5 text-background shadow-lifted"
      >
        {faces.length > 0 && (
          <span className="flex shrink-0">
            {faces.map((c, index) => (
              <span
                key={c.id}
                className={`relative size-7 overflow-hidden rounded-full bg-background/20 ring-2 ring-foreground ${index > 0 ? "-ml-2.5" : ""}`}
              >
                {c.profileImageUrl ? (
                  <Image src={c.profileImageUrl} alt="" fill sizes={PHOTO_SIZES} className="object-cover object-top" />
                ) : (
                  <UserRound aria-hidden className="absolute inset-0 m-auto size-1/2 text-background/60" />
                )}
              </span>
            ))}
          </span>
        )}
        <span className="truncate text-[15px] font-bold tracking-[-0.02em]">{label}</span>
        <ChevronRight aria-hidden className="size-4 shrink-0 opacity-60" />
      </Link>
    </div>
  );
}

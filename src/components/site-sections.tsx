"use client";

import { House, MessageCircle, SquareCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { boardHomeHref, hidesTabBar, homeHref, navSection, voteHref, type NavSection } from "@/lib/links";
import type { Locale } from "@/lib/locales";

/** 세 자리의 이름(사전 `nav.home`·`nav.board`·`nav.vote`). */
export type SectionLabels = Record<NavSection, string>;

type Props = {
  locale: Locale;
  labels: SectionLabels;
  /** 투표가 열려 있을 수 있으면 `투표` 옆에 점(`votableEpisode` 기준 — 실제 마감은 API 가 정한다). */
  voteOpen: boolean;
};

const SECTIONS: { key: NavSection; icon: LucideIcon; href: (locale: Locale) => string }[] = [
  { key: "home", icon: House, href: homeHref },
  { key: "board", icon: MessageCircle, href: boardHomeHref },
  { key: "vote", icon: SquareCheck, href: voteHref },
];

/** 투표가 열려 있다는 점. 방영 중 점과 같은 빨강(`--live`)이다 — 탭 바 시안(`tab-flow.png`)대로. */
function OpenDot() {
  return <span aria-hidden className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-live" />;
}

/**
 * 넓은 화면 상단 바의 `홈 · 게시판 · 투표`(2026-12-12, 사용자가 고른 안 — 워드마크 옆 왼쪽,
 * `docs/mockups/board/desktop-entry-chosen.png`). 휴대폰은 같은 셋이 아래 탭 바(`SiteTabBar`)다.
 * 한국어 화면에만 건다 — 게시판·투표가 한국어만 있다.
 */
export function SiteNavLinks({ locale, labels, voteOpen }: Props) {
  const current = navSection(usePathname());
  return (
    <nav className="hidden items-center gap-6 lg:flex">
      {SECTIONS.map(({ key, href }) => (
        <Link
          key={key}
          href={href(locale)}
          aria-current={current === key ? "page" : undefined}
          className={`focus-ring relative rounded-md text-[15px] tracking-[-0.02em] transition-colors ${
            current === key ? "font-bold text-foreground" : "font-semibold text-muted-foreground hover:text-foreground"
          }`}
        >
          {labels[key]}
          {key === "vote" && voteOpen && <OpenDot />}
        </Link>
      ))}
    </nav>
  );
}

/** 탭 바 높이(px, 홈 표시줄 여백 빼고). 게시판의 떠 있는 글쓰기가 이만큼 위로 올라선다. */
export const TAB_BAR_HEIGHT = 58;

/**
 * 애드센스 자동 광고의 아래 고정 광고 높이. 그 광고도 화면 아래에 붙어 탭 바를 가린다 —
 * 광고가 뜨고 닫힐 때(`data-anchor-status`) 높이를 다시 재서 탭 바를 그만큼 올린다. 위에 붙은
 * 광고는 0 이다.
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
 * 휴대폰 화면 아래 탭 바 `홈 · 게시판 · 투표`(2026-12-11 사용자 확정, `docs/mockups/board/tab-flow.png`).
 * **탭은 언제 눌러도 같은 화면이다** — 보던 프로그램을 따라가지 않는다(처음 홈으로 온 사람에게는
 * 프로그램이 없다). 글·글쓰기 화면은 맨 아래가 입력창이라 걷는다. 넓은 화면은 상단 바가 같은
 * 일을 한다(`SiteNavLinks`).
 *
 * 바가 내용을 가리지 않도록 같은 높이의 빈 칸을 흐름에 남긴다(푸터 아래).
 */
export function SiteTabBar({ locale, labels, voteOpen }: Props) {
  const pathname = usePathname();
  const adHeight = useBottomAnchorAd();
  if (hidesTabBar(pathname)) return null;
  const current = navSection(pathname);

  return (
    <>
      <div aria-hidden className="lg:hidden" style={{ height: `calc(${TAB_BAR_HEIGHT}px + env(safe-area-inset-bottom))` }} />
      <nav
        className="fixed inset-x-0 z-40 border-t border-border/60 bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        style={{ bottom: adHeight }}
      >
        <ul className="mx-auto grid max-w-[480px] grid-cols-3" style={{ height: TAB_BAR_HEIGHT }}>
          {SECTIONS.map(({ key, icon: Icon, href }) => {
            const active = current === key;
            return (
              <li key={key}>
                <Link
                  href={href(locale)}
                  aria-current={active ? "page" : undefined}
                  className={`focus-ring-cover flex h-full flex-col items-center justify-center gap-1 text-[11px] tracking-[-0.01em] ${
                    active ? "font-bold text-foreground" : "font-medium text-muted-foreground"
                  }`}
                >
                  <span className="relative">
                    <Icon aria-hidden className="size-[22px]" strokeWidth={active ? 2.2 : 1.8} />
                    {key === "vote" && voteOpen && <OpenDot />}
                  </span>
                  {labels[key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

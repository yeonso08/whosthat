import Link from "next/link";
import { boardHomeHref, boardHref } from "@/lib/links";
import type { Locale } from "@/lib/locales";

type Props = {
  locale: Locale;
  /** `전체` 칩 이름. */
  allLabel: string;
  programs: { id: string; name: string }[];
  /** 켜진 칩 — `null` 이면 `전체`. */
  current: string | null;
};

/**
 * 게시판 위 칩 줄 `전체 · 나는 솔로 · 나솔사계 …`(탭 바 시안 ②). 게시판 홈과 각 프로그램 게시판
 * 위에 똑같이 둔다 — 칩이 곧 게시판 사이를 오가는 길이다. 넘치면 가로로 민다.
 */
export function BoardChips({ locale, allLabel, programs, current }: Props) {
  const chips = [
    { key: "all", label: allLabel, href: boardHomeHref(locale), active: current === null },
    ...programs.map((program) => ({
      key: program.id,
      label: program.name,
      href: boardHref(locale, program.id),
      active: current === program.id,
    })),
  ];
  return (
    <nav className="gutter -mb-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.href}
          aria-current={chip.active ? "page" : undefined}
          className={`focus-ring press flex-none rounded-full px-3.5 py-1.5 text-[14px] font-bold tracking-[-0.02em] whitespace-nowrap transition-colors ${
            chip.active ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          {chip.label}
        </Link>
      ))}
    </nav>
  );
}

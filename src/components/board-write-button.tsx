"use client";

import { PenLine } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactElement } from "react";
import { useBoardAuth, type BoardStrings } from "@/components/board-auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { boardWriteHref } from "@/lib/links";
import type { Locale } from "@/lib/locales";

type Props = {
  locale: Locale;
  strings: Pick<BoardStrings, "write" | "chooseBoard">;
  /** 쓸 게시판. 없으면(게시판 홈 `전체`) 누를 때 게시판을 고르는 목록이 열린다. */
  programId?: string;
  programs: { id: string; name: string }[];
  className: string;
};

/**
 * 글쓰기 버튼 — 휴대폰의 떠 있는 버튼과 넓은 화면 사이드바 버튼이 같이 쓴다. 로그인·닉네임이
 * 없으면 그 창부터 연다(`requireMember`).
 */
export function BoardWriteButton({ locale, strings, programId, programs, className }: Props) {
  const router = useRouter();
  const { requireMember } = useBoardAuth();

  function write(target: string) {
    if (requireMember()) router.push(boardWriteHref(locale, target));
  }

  const button = (props: { onClick?: () => void }): ReactElement => (
    <Button {...props} className={className}>
      <PenLine aria-hidden />
      {strings.write}
    </Button>
  );

  if (programId) return button({ onClick: () => write(programId) });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={button({})} />
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{strings.chooseBoard}</DropdownMenuLabel>
          {programs.map((program) => (
            <DropdownMenuItem key={program.id} onClick={() => write(program.id)} className="py-2 text-[14px]">
              {program.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

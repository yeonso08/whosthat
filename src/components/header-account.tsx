"use client";

import { ChevronDown } from "lucide-react";
import { useBoardAuth, type BoardStrings } from "@/components/board-auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fill } from "@/lib/template";

type Props = {
  strings: Pick<BoardStrings, "login" | "signedInAs" | "nicknameChange" | "logout">;
};

/**
 * 넓은 화면 상단 바 오른쪽의 `로그인`(2026-12-12 시안). 로그인하고 닉네임을 정하면 `○○ 님` 이 되고,
 * 누르면 닉네임 바꾸기·로그아웃. 한국어 화면에만 건다. 휴대폰은 게시판 머리글의 `BoardAccount`
 * 와 글쓰기 버튼이 로그인 창을 연다.
 */
export function HeaderAccount({ strings }: Props) {
  const { me, requireMember, openNickname, signOut } = useBoardAuth();

  if (me?.nickname) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" className="hidden h-9 gap-1 rounded-full px-3.5 text-[14px] font-bold lg:inline-flex">
              {fill(strings.signedInAs, { name: me.nickname })}
              <ChevronDown aria-hidden className="text-muted-foreground" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={openNickname}>{strings.nicknameChange}</DropdownMenuItem>
          <DropdownMenuItem onClick={signOut}>{strings.logout}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={requireMember}
      className="mr-1 hidden h-9 rounded-full px-4 text-[14px] font-bold lg:inline-flex"
    >
      {strings.login}
    </Button>
  );
}

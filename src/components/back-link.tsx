"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { Button } from "@/components/ui/button";

/**
 * 한 단계 위로 돌아가는 화살표. 프로그램 화면·기수 상세·정책 페이지가 같은 걸 쓴다.
 *
 * **목적지는 쓰는 쪽이 준다.** 화면이 세 단계(홈 › 프로그램 › 기수)가 되면서
 * 위가 어디인지 이 컴포넌트가 알 수 없게 됐다 — 기수 상세는 프로그램 목록으로,
 * 나머지는 홈으로 간다.
 *
 * **`preferHistory` 는 위가 하나로 정해지지 않는 화면용이다**(투표 — 홈·기수 상세·회차 글
 * 어디서든 들어온다). 사이트 안에서 왔으면 브라우저 뒤로가기처럼 그 화면으로 돌아가고,
 * 바깥(검색·공유 링크)에서 바로 들어왔으면 `href` 로 간다 — 남의 사이트로 내보내지 않는다.
 *
 * 바깥 여백도 두지 않는다 — 지금은 세 화면 다 제목 위에 한 줄로 세우지만(기수
 * 상세도 2026-11-20 부터), 자리는 여전히 쓰는 쪽이 정한다.
 */
type Props = { href: string; label: string; preferHistory?: boolean };

/**
 * 바로 앞 기록이 이 사이트인가. Navigation API 의 `canGoBack` 은 같은 출처 기록만 세서
 * 꼭 맞는 답이다. 없는 브라우저는 referrer 로 본다 — 하드 내비게이션으로 온 경우만 잡고,
 * 못 잡으면 `href` 로 가니 지금보다 나빠지지는 않는다.
 */
function cameFromThisSite() {
  const navigation = (window as { navigation?: { canGoBack: boolean } }).navigation;
  if (navigation) return navigation.canGoBack;
  return document.referrer !== "" && new URL(document.referrer).origin === location.origin;
}

export function BackLink({ href, label, preferHistory = false }: Props) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!preferHistory || !cameFromThisSite()) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      // 44px 은 탭 영역이고, 화살표 자체는 옆에 서는 30px 제목에 맞춰 24px 이다.
      // -mt-1 은 44px 상자를 제목 첫 줄(36px)의 중심에 맞추는 값이다 — 제목이
      // 두 줄로 접혀도 화살표가 첫 줄에 붙어 있게 한다.
      className="-mt-1 size-11 shrink-0 rounded-full [&_svg]:size-6"
      // Link 는 <a> 라 native button 이 아니라고 알려 줘야 한다.
      nativeButton={false}
      render={<Link href={href} onClick={handleClick} />}
    >
      <ChevronLeft />
    </Button>
  );
}

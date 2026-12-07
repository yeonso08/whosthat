import Link from "next/link";
import { PageTitle } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { currentLocale, getDictionary } from "@/lib/i18n";
import { homeHref } from "@/lib/links";

/**
 * 누꼬의 404 — 제목·한 문장·홈 버튼 셋이다. 빈 출연진 카드에 `404` 명찰을 단 그림을
 * 위에 세웠다가 "이상하다" 로 뺐다(2026-12-07).
 *
 * 여기로 오는 길은 셋이다(`docs/ARCHITECTURE.md` "언어").
 * - 없는 프로그램·기수·회차의 `notFound()` (`/ko/i-am-solo/seasons/s35`)
 * - 언어는 맞는데 어느 화면에도 안 맞는 주소 — `[...rest]` 가 받는다
 * - 언어가 없는 주소 — `proxy.ts` 가 브라우저 언어를 붙여 보낸 뒤 위 둘 중 하나가 된다
 *
 * 데이터를 읽지 않는다 — 없는 기수 주소는 요청 때 그려지므로 여기서 목록을 부르면
 * 404 마다 데이터를 받게 된다. 갈 곳은 홈 하나다(프로그램·기수·검색이 다 거기 있다).
 */
export default async function NotFound() {
  const locale = await currentLocale();
  const dict = getDictionary(locale).notFound;

  return (
    <main className="gutter flex flex-col items-center py-24 text-center lg:py-32">
      <PageTitle>{dict.title}</PageTitle>
      <p className="mt-3 max-w-[34ch] text-[14.5px] leading-relaxed text-balance break-keep text-muted-foreground lg:text-[15.5px]">
        {dict.body}
      </p>
      {/* 이 화면에서 누르는 건 이것 하나라 손가락 자리(48px)까지 키운다 — 삭제 요청
          화면의 메일 버튼과 같은 크기·반경이다. */}
      <Button
        className="mt-7 h-12 rounded-2xl px-7 text-[15px] font-bold"
        nativeButton={false}
        render={<Link href={homeHref(locale)} />}
      >
        {dict.home}
      </Button>
    </main>
  );
}

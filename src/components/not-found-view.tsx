import { UserRound } from "lucide-react";
import Link from "next/link";
import { NAME_TAG, NAME_TAG_TEXT, PHOTO_ASPECT } from "@/components/cast-card";
import { InstagramIcon } from "@/components/icons";
import { DARK_PANEL } from "@/components/list-card";
import { PageTitle } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { getDictionary, type Locale } from "@/lib/i18n";

type Props = { locale: Locale; homeHref: string };

/** 명찰의 가명 자리에 다는 값. 말이 아니라 기호라 언어를 타지 않는다. */
const STATUS_CODE = "404";

/**
 * 없는 주소의 화면. 사이트의 단 하나의 장식인 출연진 카드를 빈 채로 세운다 — 사진
 * 칸은 비었고, 명찰에는 가명 대신 `404`, 계정 줄은 "계정 없음" 과 같은 옅은 줄이다.
 * 이 사이트가 사람마다 "찾아봤는데 없다" 를 적는 그 문법으로 "이 주소에는 없다" 를
 * 말한다. 카드는 그림이라 스크린리더에는 숨기고, 무슨 일인지는 제목과 문장이 말한다.
 *
 * 데이터를 읽지 않는다 — 없는 기수 주소는 요청 때 그려지므로(`dynamicParams`) 여기서
 * 목록을 부르면 404 마다 데이터를 받게 된다. 갈 곳은 홈 하나다(프로그램·기수·검색이
 * 다 거기 있다).
 *
 * `[lang]/not-found.tsx` 와 `global-not-found.tsx` 가 함께 쓴다 — 뒤쪽은 언어를
 * 모르는 주소라 `locale`·`homeHref` 를 밖에서 받는다.
 */
export function NotFoundView({ locale, homeHref }: Props) {
  const dict = getDictionary(locale).notFound;

  return (
    <main className="gutter flex flex-col items-center py-16 text-center lg:py-24">
      {/* 출연진 카드(`CastCard`)와 같은 판·명찰·계정 줄이다. 누를 수 없는 판이라
          `DARK_PANEL` 의 hover 밝기를 되돌린다. */}
      <div
        aria-hidden
        className={`flex w-[176px] flex-col overflow-hidden rounded-2xl bg-card text-left shadow-soft lg:w-[200px] ${DARK_PANEL} dark:hover:from-[#1d1d23] dark:hover:to-[#16161b]`}
      >
        <div className="relative">
          <div className={`flex ${PHOTO_ASPECT} items-center justify-center bg-elevated`}>
            <UserRound strokeWidth={1.25} className="size-1/3 text-foreground/[0.12]" />
          </div>
          <span className={NAME_TAG}>
            <span className={`font-lat ${NAME_TAG_TEXT}`}>{STATUS_CODE}</span>
          </span>
        </div>
        <div className="px-3.5 pt-10 pb-3 lg:px-4">
          <div className="flex items-center gap-1.5 border-t border-border/70 pt-2.5">
            <InstagramIcon className="size-3.5 shrink-0 text-foreground/25" />
            <span className="truncate text-[12px] font-semibold text-muted-foreground">
              {dict.status}
            </span>
          </div>
        </div>
      </div>

      <PageTitle className="mt-10">{dict.title}</PageTitle>
      <p className="mt-3 max-w-[34ch] text-[14.5px] leading-relaxed text-balance break-keep text-muted-foreground lg:text-[15.5px]">
        {dict.body}
      </p>
      {/* 이 화면에서 누르는 건 이것 하나라 손가락 자리(48px)까지 키운다 — 삭제 요청
          화면의 메일 버튼과 같은 크기·반경이다. */}
      <Button
        className="mt-7 h-12 rounded-2xl px-7 text-[15px] font-bold"
        nativeButton={false}
        render={<Link href={homeHref} />}
      >
        {dict.home}
      </Button>
    </main>
  );
}

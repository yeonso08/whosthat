import { NotFoundView } from "@/components/not-found-view";
import { currentLocale } from "@/lib/i18n";
import { homeHref } from "@/lib/links";

/**
 * 언어가 맞는 주소 안에서 `notFound()` 가 불렸을 때 — 없는 프로그램·기수·회차
 * (`/ko/i-am-solo/seasons/s35`). 레이아웃 안이라 상단 바·푸터가 그대로 있다.
 * 언어부터 틀린 주소는 레이아웃이 그려지지 않아 `global-not-found.tsx` 가 받는다.
 */
export default async function NotFound() {
  const locale = await currentLocale();
  return <NotFoundView locale={locale} homeHref={homeHref(locale)} />;
}

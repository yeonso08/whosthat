import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/locales";

/**
 * 언어가 없는 주소를 그 사람의 브라우저 언어로 보낸다 — `/` 는 `/ko`, `/dzdzd` 는
 * `/ko/dzdzd`, 언어 없이 공유된 `/i-am-solo/seasons/s34` 는 `/ko/i-am-solo/seasons/s34`.
 * 맞는 화면이 있으면 그 화면이, 없으면 그 언어의 404(`[lang]/not-found.tsx`)가 열린다
 * (2026-12-07 — 그전엔 `/` 하나만 봤고, 언어 자리가 틀린 주소는 `[lang]` 레이아웃이
 * 그리다 멈춰 Next 기본 404 가 나갔다).
 *
 * `/ko`·`/en` 처럼 언어가 박힌 주소는 건드리지 않는다 — 공유받은 링크가 읽는
 * 사람 브라우저 설정에 따라 다른 언어로 튀면 그게 더 이상하다. 언어 선택을
 * 쿠키로 기억하지도 않는다: 처리방침에 "쿠키를 쓰지 않는다"고 적어 뒀고, 전환
 * 버튼이 주소를 바꾸므로 기억할 것도 없다.
 */

/**
 * 아는 언어가 하나도 안 걸렸을 때. 기본 언어(한국어)가 아니라 영어다 —
 * 한국어를 안 쓰는 사람에게 한국어를 보여 줄 이유가 없고, 이 사이트를 찾아온
 * 이상 영어가 그나마 읽힐 확률이 높다.
 */
const UNMATCHED_LOCALE: Locale = "en";

export function proxy(request: NextRequest) {
  const locale = pickLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  // `/` 뒤에 그대로 붙이면 `/ko/` 가 되어 주소가 하나 더 생긴다.
  url.pathname = url.pathname === "/" ? `/${locale}` : `/${locale}${url.pathname}`;

  // 307 이다. 301 로 굳히면 브라우저가 언어까지 캐시해 버려서, 나중에 언어를
  // 바꿔도 `/` 가 계속 옛 언어로 간다.
  return NextResponse.redirect(url);
}

/**
 * `Accept-Language: de,en-US;q=0.9,en;q=0.8` → "en".
 *
 * negotiator 같은 라이브러리를 넣지 않는다 — 규칙은 q 값 순으로 훑으며 아는
 * 언어를 먼저 만나면 그걸 쓰는 게 전부라, 언어가 늘어도 이대로 굴러간다.
 */
function pickLocale(header: string | null): Locale {
  if (!header) return DEFAULT_LOCALE;

  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params.find((p) => p.trim().startsWith("q="));
      return {
        // "en-US" 의 지역은 버린다. 지금은 지역별 판이 없다.
        tag: tag.trim().toLowerCase().split("-")[0],
        quality: quality ? Number(quality.trim().slice(2)) : 1,
      };
    })
    .filter((entry) => entry.tag && !Number.isNaN(entry.quality))
    .sort((a, b) => b.quality - a.quality);

  // 태그를 먼저 꺼내고 나서 거른다 — `.find()` 안에서 좁히면 그 결과가 콜백
  // 밖으로 안 나와서 캐스트를 붙이게 된다.
  const hit = ranked.map((entry) => entry.tag).find(isLocale);
  if (hit) return hit;

  // 여기까지 왔으면 아는 언어가 하나도 안 걸린 것이다.
  return UNMATCHED_LOCALE;
}

/**
 * 문지기가 보는 주소 — **언어가 없는 화면 주소만**이다. 정상 방문(`/ko/...`)은 여기를
 * 안 거치고 정적으로 나간다. `matcher` 는 빌드가 글자 그대로 읽어야 해서 `LOCALES` 를
 * 못 쓴다 — 언어를 더하면 아래 `ko|en|ja` 에도 더한다.
 *
 * 건너뛰는 것:
 * - `ko`·`en`·`ja` 로 시작하는 주소 — 이미 언어가 있다
 * - **점(`.`)이 든 주소 전부** — `robots.txt`·`sitemap.xml`·`llms.txt`·`rss.xml`·
 *   `ads.txt`·IndexNow 키·`/cast/*.jpg` 같은 파일이다. 언어를 붙이면 `/ko/robots.txt` 가
 *   되어 깨진다. 이름을 하나씩 적지 않는 건 새 파일을 목록에 안 적으면 조용히 깨지기
 *   때문이다 — 점 규칙은 잊어도 안전하다. 대신 없는 파일(`/robotss.txt`)은 Next 기본
 *   404 그대로다.
 * - 점 없는 특수 주소 — `icon`·`apple-icon`(파비콘·앱 아이콘), `_next`(화면 파일),
 *   `_vercel`(분석 스크립트), `__nextjs`(dev 서버). `src/app` 바로 아래에 점 없는
 *   주소를 새로 만들면 여기에 더한다.
 * - **16자리 16진수로 시작하는 주소** — 운영에서 Vercel Web Analytics·Speed Insights 는
 *   `/_vercel/` 이 아니라 프로젝트마다 정해진 무작위 경로로 수집한다
 *   (`NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH`, 2026-12-07 에는
 *   `/9751f114f33e5aac/view`·`/bc23a42a0c227d6d/vitals` — 일주일 2만 건). 점이 없어서
 *   이걸 빼지 않으면 `/ko/…/view` 로 보내 방문자 집계가 끊긴다. 값이 바뀔 수 있어
 *   모양으로 뺀다.
 */
export const config = {
  matcher: [
    "/((?!(?:ko|en|ja)(?:/|$)|(?:icon|apple-icon)$|_next/|_vercel/|__nextjs|[0-9a-f]{16}/|.*\\..*).*)",
  ],
};

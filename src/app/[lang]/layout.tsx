import type { Metadata } from "next";
import {
  Gothic_A1,
  IBM_Plex_Mono,
  Manrope,
  Zen_Kaku_Gothic_New,
} from "next/font/google";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { BoardAuthProvider } from "@/components/board-auth";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { SiteTabBar } from "@/components/site-sections";
import { QueryProvider } from "@/components/query-provider";
import { boardApiUrl, getPrograms } from "@/lib/data";
import { ThemeProvider } from "@/components/theme-provider";
import {
  getDictionary,
  isLocale,
  languageAlternates,
  LOCALES,
  type Locale,
} from "@/lib/i18n";
import { BRAND_WORDMARK } from "@/lib/brand";
import { homeHref, privacyHref, termsHref } from "@/lib/links";
import { DEFAULT_LOCALE } from "@/lib/locales";
import { openGraphBase } from "@/lib/seo";
import { NAVER_SITE_VERIFICATION, SITE_URL } from "@/lib/site";
import { hasOpenVote } from "@/lib/vote";
import "../globals.css";

/**
 * **한글·일본어 서체는 미리 받지 않는다**(`preload: false`). 구글이 CJK 서체를
 * 글자 범위별로 100여 조각씩 쪼개 주는데 `subsets` 로는 그 조각을 못 고르므로,
 * 켜 두면 굵기 4개 × 조각 전부가 `<link rel="preload">` 로 붙는다 — 페이지마다
 * 641개, 6.5MB 였다(2026-10-14 실측). 화면에 쓰인 글자의 조각만 `unicode-range`
 * 로 알아서 받으므로 끄는 게 맞다. 라틴 서체(Manrope·Plex Mono)는 조각이 적어
 * 그대로 둔다.
 */
const gothic = Gothic_A1({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "500", "700", "900"],
  preload: false,
});

/**
 * 일본어 화면의 본문 서체. **Gothic A1 은 한글·라틴 전용이라 가나·한자
 * 글리프가 아예 없다** — 그대로 두면 일본어 화면이 통째로 시스템 폰트로
 * 떨어진다.
 *
 * 기하학적 산세리프라 Gothic A1·Manrope 와 형태 언어가 같다. 다른 언어
 * 화면에서는 이 클래스를 안 걸어서 받지도 않는다(아래 `SANS_FONT`).
 */
const zenKaku = Zen_Kaku_Gothic_New({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "500", "700", "900"],
  // 한국어 화면에서도 preload 로 딸려 왔다 — 위 `gothic` 주석과 같은 이유다.
  preload: false,
});

/**
 * 인스타 핸들 전용 서체.
 *
 * **핸들은 문장이 아니라 식별자다** — 방문자가 이 사이트에서 실제로 가져가는
 * 유일한 값이고, 한 글자만 달라도 다른 사람이 된다. 본문과 같은 활자로 적어
 * 두면 설명글에 섞여 흘러가는데, 고정폭이면 눈이 글자 단위로 짚는다.
 * 언어를 안 탄다 — 핸들은 어느 화면에서나 라틴이다.
 */
const plexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const manrope = Manrope({
  variable: "--font-lat",
  subsets: ["latin"],
  // 800 은 워드마크(`nukko`) 전용이다. 본문에는 쓰지 않는다.
  weight: ["500", "600", "700", "800"],
});

/** 둘 다 `--font-sans` 를 채우므로 화면에는 한 번에 하나만 걸린다. */
const SANS_FONT: Record<Locale, { variable: string }> = {
  ko: gothic,
  en: gothic,
  ja: zenKaku,
};

/** 언어를 하나 더하면 전 화면이 그 언어로 한 벌 더 프리렌더된다. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);
  const home = homeHref(lang);

  return {
    // 이게 있어야 canonical·OG 이미지가 절대 URL 로 나간다. 없으면 상대경로로
    // 새어 나가서 카카오톡·X 미리보기가 통째로 깨진다.
    metadataBase: new URL(SITE_URL),
    title: {
      default: dict.site.name,
      // 자기 제목만 주는 페이지(소개·FAQ·정책) 뒤에 사이트 이름이 붙는다.
      template: `%s · ${BRAND_WORDMARK[lang]}`,
    },
    description: dict.site.description,
    alternates: { canonical: home, languages: languageAlternates("") },
    openGraph: {
      ...openGraphBase(lang),
      type: "website",
      title: dict.site.name,
      description: dict.site.description,
      url: home,
    },
    twitter: { card: "summary_large_image" },
    // 구글은 DNS TXT 로 확인해서 여기 없다. 네이버만 태그를 요구한다.
    verification: {
      other: { "naver-site-verification": NAVER_SITE_VERIFICATION },
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const korean = lang === DEFAULT_LOCALE;
  const voteOpen = korean && hasOpenVote(await getPrograms());

  return (
    <html
      lang={lang}
      // next-themes 가 마운트 시점에 <html> 클래스를 다크/라이트로 고쳐 쓴다 —
      // 서버가 모르는 값이라 하이드레이션 경고가 나므로 여기서만 억제한다.
      suppressHydrationWarning
      className={`${SANS_FONT[lang].variable} ${manrope.variable} ${plexMono.variable} h-full antialiased`}
    >
            {/* 상단 바는 화면 폭을 다 쓰고 본문만 컨테이너에 맞춘다 — 그래야 경계선이
          화면을 가로지르고 바가 화면의 일부로 읽힌다. */}
      <body className="flex min-h-full w-full flex-col">
        {/* 처음 온 사람은 기기 설정(라이트·다크)을 따른다 — 전환 버튼을 누르면 그 선택이 이긴다. */}
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* 본문이 남은 높이를 먹어 푸터를 화면 바닥까지 민다 — 홈처럼 짧은
              화면에서 푸터가 콘텐츠에 바로 붙으면 그 아래 빈 화면이 "덜 그려진
              페이지" 로 읽힌다. */}
          <QueryProvider>
            {/* 한국어 화면은 통째로 게시판 로그인 안에 있다 — 상단 바의 로그인과 게시판이 같은
                상태를 본다. 로그인 모듈은 로그인한 흔적이 있을 때만 받는다(`board-auth.tsx`). */}
            <MaybeBoardAuth korean={korean} strings={dict.board} lang={lang}>
              <SiteNav voteOpen={voteOpen} />
              {/* 본문이 남은 높이를 먹어 푸터를 화면 바닥까지 민다 — 짧은 화면에서
                  푸터가 콘텐츠에 바로 붙으면 그 아래 빈 화면이 "덜 그려진 페이지" 로
                  읽힌다. 폭은 여기서 묶는다(상단 바는 안 묶인다). */}
              <div className="mx-auto w-full max-w-[1280px] flex-1">{children}</div>
              {/* 레이아웃에 두면 기수를 아무리 늘려도 삭제 창구가 빠지는 화면이 없다. */}
              <SiteFooter />
              {/* 휴대폰 아래 탭 바 — 게시판·투표가 한국어만 있어 한국어 화면에만 건다. */}
              {korean && <SiteTabBar locale={lang} labels={{ home: dict.nav.home, board: dict.nav.board, vote: dict.nav.vote }} voteOpen={voteOpen} />}
            </MaybeBoardAuth>
          </QueryProvider>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
        {/* 광고는 여기 없다. 콘텐츠가 있는 화면만 `<AutoAds />` 를 직접 건다 —
            이유는 `components/ads.tsx` 에 적어 뒀다. */}
      </body>
    </html>
  );
}

function MaybeBoardAuth({
  korean,
  strings,
  lang,
  children,
}: {
  korean: boolean;
  strings: ReturnType<typeof getDictionary>["board"];
  lang: Locale;
  children: React.ReactNode;
}) {
  if (!korean) return children;
  return (
    <BoardAuthProvider api={boardApiUrl()} strings={strings} termsHref={termsHref(lang)} privacyHref={privacyHref(lang)}>
      {children}
    </BoardAuthProvider>
  );
}

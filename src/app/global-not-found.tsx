import type { Metadata } from "next";
import { Gothic_A1, Manrope } from "next/font/google";
import { NotFoundView } from "@/components/not-found-view";
import { ThemeProvider } from "@/components/theme-provider";
import { getDictionary } from "@/lib/i18n";
import { DEFAULT_LOCALE } from "@/lib/locales";
import "./globals.css";

/**
 * 어느 경로에도 안 맞는 주소의 404 — 언어 자리부터 틀린 주소(`/koㄹㄹ`,
 * `/xmlrpc.php`)다. `[lang]` 레이아웃이 그려지지 않으므로 이 파일이 문서 전체를
 * 그린다(`next.config.ts` 의 `experimental.globalNotFound`). 언어가 맞는 주소 안의
 * 404 는 `[lang]/not-found.tsx` 다.
 *
 * - 언어를 모르니 기본 언어(한국어)로 그린다. 홈 링크는 `/` 라서 누르면 `proxy` 가
 *   브라우저 언어로 보낸다.
 * - 서체는 `[lang]/layout.tsx` 와 같은 값이다(그쪽 주석). 이 화면은 한국어뿐이라
 *   일본어 서체·핸들 서체는 안 받는다.
 * - 상단 바·푸터는 없다 — 둘 다 주소의 언어를 읽는다.
 */
const gothic = Gothic_A1({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "500", "700", "900"],
  preload: false,
});

const manrope = Manrope({
  variable: "--font-lat",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: getDictionary(DEFAULT_LOCALE).notFound.title,
};

export default function GlobalNotFound() {
  return (
    <html
      lang={DEFAULT_LOCALE}
      suppressHydrationWarning
      className={`${gothic.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="flex min-h-full w-full flex-col justify-center">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <NotFoundView locale={DEFAULT_LOCALE} homeHref="/" />
        </ThemeProvider>
      </body>
    </html>
  );
}

import { HeaderAccount } from "@/components/header-account";
import { LocaleToggle } from "@/components/locale-toggle";
import { ModeToggle } from "@/components/mode-toggle";
import { SiteNavLinks } from "@/components/site-sections";
import { Wordmark } from "@/components/wordmark";
import { currentLocale, getDictionary } from "@/lib/i18n";
import { DEFAULT_LOCALE } from "@/lib/locales";

type Props = {
  /** 투표가 열려 있을 수 있으면 `투표` 옆에 점. */
  voteOpen: boolean;
};

/**
 * 화면 맨 위에 늘 붙어 있는 바. 워드마크 · (한국어 넓은 화면만) `홈 · 게시판 · 투표` ·
 * (한국어 넓은 화면만) 로그인 · 언어 · 라이트다크.
 *
 * **`홈 · 게시판 · 투표` 는 2026-12-12 에 들였다** — 게시판 입구를 넓은 화면에 둘 자리로
 * 시안 아홉 개 중 사용자가 골랐다(`docs/mockups/board/desktop-entry-chosen.png`). 휴대폰의 아래
 * 탭 바와 같은 셋이고 영어·일본어 화면엔 없다(게시판·투표가 한국어만 있다).
 *
 * **프로그램 링크는 여전히 두지 않는다**(2026-08-31 에 뺐다). 프로그램은 계속 늘어 이름을
 * 하나씩 붙이는 자리는 어느 개수에서 반드시 넘친다 — 위 셋은 늘지 않는 자리다. 프로그램
 * 목록은 홈이, 게시판 사이는 게시판 위 칩 줄이 진다.
 *
 * **바깥은 화면 폭을 다 쓰고 안쪽만 컨테이너에 맞춘다.** 아래로 스크롤해도
 * 경계선이 화면을 가로지르는 게 이 바가 화면의 일부로 읽히게 하는 부분이다.
 */
export async function SiteNav({ voteOpen }: Props) {
  const locale = await currentLocale();
  const dict = getDictionary(locale);
  const korean = locale === DEFAULT_LOCALE;

  return (
    // 경계선을 반투명으로 내리고 블러를 키웠다 — 실선 한 줄이 바를 화면에
    // 얹은 자막처럼 보이게 했다. 아래 내용이 비쳐 흐르는 편이 바가 화면의
    // 일부로 읽힌다.
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="gutter mx-auto flex h-15 w-full max-w-[1280px] items-center gap-6 lg:h-[68px] lg:gap-9">
        <Wordmark />
        {korean && <SiteNavLinks locale={locale} labels={{ home: dict.nav.home, board: dict.nav.board, vote: dict.nav.vote }} voteOpen={voteOpen} />}

        <div className="ml-auto flex items-center gap-1">
          {korean && (
            <HeaderAccount
              strings={{
                login: dict.board.login,
                signedInAs: dict.board.signedInAs,
                nicknameChange: dict.board.nicknameChange,
                logout: dict.board.logout,
              }}
            />
          )}
          <LocaleToggle current={locale} label={dict.nav.language} />
          <ModeToggle label={dict.nav.theme} />
        </div>
      </div>
    </header>
  );
}

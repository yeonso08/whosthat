"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { BOARD_QUERY_ROOT, BoardError, boardMeQuery, setNickname } from "@/lib/board-queries";
import type { Dictionary } from "@/lib/i18n";
import type { LoginProvider } from "@/lib/supabase";
import { fill } from "@/lib/template";
import type { BoardMe } from "@/lib/types";

export type BoardStrings = Dictionary["board"];

type BoardAuth = {
  /** 로그인했으면 API 에 실어 보낼 토큰. */
  token?: string;
  me?: BoardMe;
  /**
   * 쓰기 전에 부른다. 쓸 수 있으면 true, 아니면 필요한 창(로그인·닉네임)을 열고 false.
   * 화면은 false 면 아무것도 하지 않는다 — 창을 마치고 다시 누르면 된다.
   */
  requireMember: () => boolean;
  openNickname: () => void;
  signOut: () => Promise<void>;
};

const BoardAuthContext = createContext<BoardAuth | null>(null);

export function useBoardAuth(): BoardAuth {
  const auth = useContext(BoardAuthContext);
  if (!auth) throw new Error("BoardAuthProvider 밖에서 useBoardAuth 를 불렀습니다");
  return auth;
}

/**
 * 로그인 창을 거쳐 돌아온 탭인지. 돌아온 직후 닉네임이 없으면 닉네임 창을 바로 연다 —
 * 글쓰기를 누르고 로그인했는데 아무 일도 안 일어나면 "로그인이 안 됐다" 로 읽힌다.
 * 탭 안에서만 살아 있는 sessionStorage 라 다른 탭·다음 방문에 새지 않는다.
 */
const RETURNING_KEY = "board-login-returning";

/**
 * 이 브라우저에 로그인 흔적이 있는지 — Supabase 가 localStorage 에 두는 세션·PKCE 열쇠
 * (`sb-<프로젝트>-auth-token…`). **로그인 모듈(`lib/supabase.ts`, supabase-js)은 흔적이 있을 때만
 * 받는다** — 이 Provider 가 한국어 화면 전체(상단 바의 로그인)를 감싸서, 로그인한 적 없는
 * 방문자 대부분에게 그 무게를 싣지 않으려는 것이다. 로그인 창의 버튼을 누를 때는 그때 받는다.
 */
function hasAuthTrace(): boolean {
  return Object.keys(localStorage).some((key) => key.startsWith("sb-") && key.includes("-auth-token"));
}

const loadSupabase = () => import("@/lib/supabase");

type Props = {
  api: string;
  strings: BoardStrings;
  termsHref: string;
  privacyHref: string;
  children: ReactNode;
};

/**
 * 한국어 화면 전체를 감싸(`app/[lang]/layout.tsx`) 로그인 상태와 두 창(로그인·닉네임)을 둔다 —
 * 상단 바의 로그인과 게시판이 같은 상태를 본다. 세션은 Supabase 가 브라우저에
 * 들고 있고(`lib/supabase.ts`), 게시판 이름표(닉네임·차단)는 API 에서 읽는다.
 */
export function BoardAuthProvider({ api, strings, termsHref, privacyHref, children }: Props) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string>();
  const [dialog, setDialog] = useState<"login" | "nickname" | null>(null);

  useEffect(() => {
    if (!hasAuthTrace()) return;
    let unsubscribe = () => {};
    let cancelled = false;
    loadSupabase().then(({ supabase }) => {
      if (cancelled) return;
      const auth = supabase().auth;
      auth.getSession().then(({ data }) => setToken(data.session?.access_token));
      const { data } = auth.onAuthStateChange((_event, session) => setToken(session?.access_token));
      unsubscribe = () => data.subscription.unsubscribe();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const me = useQuery(boardMeQuery(api, token)).data;
  const [returning, setReturning] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(RETURNING_KEY) !== null,
  );

  // 돌아온 표시는 이름표를 한 번 읽으면 지운다 — 다시 고침해도 창이 또 뜨지 않게.
  useEffect(() => {
    if (me) sessionStorage.removeItem(RETURNING_KEY);
  }, [me]);
  const nicknameOpen = dialog === "nickname" || (returning && me?.nickname === null);

  const requireMember = useCallback(() => {
    if (!token) {
      setDialog("login");
      return false;
    }
    if (!me) return false;
    if (me.nickname === null) {
      setDialog("nickname");
      return false;
    }
    if (me.banned) {
      window.alert(strings.banned);
      return false;
    }
    return true;
  }, [token, me, strings.banned]);

  const value = useMemo<BoardAuth>(
    () => ({
      token,
      me,
      requireMember,
      openNickname: () => setDialog("nickname"),
      signOut: async () => {
        const { supabase } = await loadSupabase();
        await supabase().auth.signOut();
        queryClient.removeQueries({ queryKey: [BOARD_QUERY_ROOT, "me"] });
      },
    }),
    [token, me, requireMember, queryClient],
  );

  return (
    <BoardAuthContext.Provider value={value}>
      {children}
      <LoginDialog
        open={dialog === "login"}
        onClose={() => setDialog(null)}
        strings={strings}
        termsHref={termsHref}
        privacyHref={privacyHref}
      />
      {token && (
        <NicknameDialog
          open={nicknameOpen}
          onClose={() => {
            setDialog(null);
            setReturning(false);
          }}
          api={api}
          token={token}
          current={me?.nickname ?? null}
          strings={strings}
        />
      )}
    </BoardAuthContext.Provider>
  );
}

/**
 * 휴대폰에서는 아래에서 올라오는 판, 넓은 화면에서는 가운데 창. 방문자 대부분이 휴대폰이라
 * 엄지가 닿는 아래쪽에 버튼을 둔다.
 */
const SHEET =
  "gap-0 p-6 max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-8 sm:max-w-[400px]";

/**
 * 로그인 수단의 버튼 색. **사이트의 흑백 원칙의 예외다** — 카카오·네이버는 로그인 버튼의 색을
 * 자기 디자인 가이드로 정해 두었고, 사람들은 그 색으로 버튼을 알아본다(`docs/DESIGN.md`).
 */
const PROVIDER_BUTTON: Record<LoginProvider, string> = {
  kakao: "bg-[#FEE500] text-[#191919] hover:bg-[#FEE500]/90",
  "custom:naver": "bg-[#03C75A] text-white hover:bg-[#03C75A]/90",
  google: "border border-[#dadce0] bg-white text-[#1f1f1f] hover:bg-white/90",
};

const PROVIDER_LABEL: Record<LoginProvider, keyof BoardStrings> = {
  kakao: "kakao",
  "custom:naver": "naver",
  google: "google",
};

function LoginDialog({
  open,
  onClose,
  strings,
  termsHref,
  privacyHref,
}: {
  open: boolean;
  onClose: () => void;
  strings: BoardStrings;
  termsHref: string;
  privacyHref: string;
}) {
  const [pending, setPending] = useState<LoginProvider>();

  async function start(provider: LoginProvider) {
    setPending(provider);
    sessionStorage.setItem(RETURNING_KEY, "1");
    const { signIn } = await loadSupabase();
    await signIn(provider);
  }

  const [beforeTerms, rest] = strings.loginFine.split("{terms}");
  const [between, afterPrivacy] = rest.split("{privacy}");

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={SHEET}>
        <DialogTitle className="text-[20px] font-bold tracking-[-0.03em]">{strings.loginTitle}</DialogTitle>
        <DialogDescription className="mt-1.5 mb-5 text-[14px] leading-[1.6] break-keep">
          {strings.loginLead}
        </DialogDescription>
        <div className="grid gap-2.5">
          {(["kakao", "custom:naver", "google"] as const).map((provider) => (
            <Button
              key={provider}
              onClick={() => start(provider)}
              disabled={pending !== undefined}
              className={`h-12 rounded-xl text-[15px] font-bold ${PROVIDER_BUTTON[provider]}`}
            >
              {strings[PROVIDER_LABEL[provider]] as string}
            </Button>
          ))}
        </div>
        <p className="mt-4 text-center text-[12px] leading-[1.6] break-keep text-muted-foreground">
          {beforeTerms}
          <Link href={termsHref} className="underline underline-offset-2">
            {strings.termsLink}
          </Link>
          {between}
          <Link href={privacyHref} className="underline underline-offset-2">
            {strings.privacyLink}
          </Link>
          {afterPrivacy}
        </p>
      </DialogContent>
    </Dialog>
  );
}

function NicknameDialog({
  open,
  onClose,
  api,
  token,
  current,
  strings,
}: {
  open: boolean;
  onClose: () => void;
  api: string;
  token: string;
  current: string | null;
  strings: BoardStrings;
}) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(current ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const me = await setNickname(api, token, value.trim());
      queryClient.setQueryData(boardMeQuery(api, token).queryKey, me);
      onClose();
    } catch (failure) {
      setError(failure instanceof BoardError && failure.message ? failure.message : strings.error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={SHEET}>
        <DialogTitle className="text-[20px] font-bold tracking-[-0.03em]">{strings.nicknameTitle}</DialogTitle>
        <DialogDescription className="mt-1.5 text-[14px] leading-[1.6] break-keep">
          {strings.nicknameLead}
        </DialogDescription>
        <form onSubmit={submit} className="mt-5">
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={strings.nicknamePlaceholder}
            maxLength={12}
            autoFocus
            aria-invalid={error !== "" || undefined}
            aria-describedby="nickname-rule"
            className="h-12 rounded-xl px-4 text-[16px]"
          />
          <p
            id="nickname-rule"
            className={`mt-2 text-[12.5px] ${error ? "text-destructive" : "text-muted-foreground"}`}
            role={error ? "alert" : undefined}
          >
            {error || strings.nicknameRule}
          </p>
          <Button
            type="submit"
            disabled={saving || value.trim().length < 2}
            className="mt-5 h-12 w-full rounded-xl text-[15px] font-bold"
          >
            {strings.nicknameSubmit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** 게시판 머리 오른쪽의 내 이름. 누르면 닉네임 바꾸기·로그아웃. 로그인 전에는 안 보인다. */
export function BoardAccount({ strings }: { strings: BoardStrings }) {
  const { me, openNickname, signOut } = useBoardAuth();
  if (!me?.nickname) return null;
  return (
    <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
      <button type="button" onClick={openNickname} className="focus-ring rounded-md font-bold text-foreground">
        {fill(strings.signedInAs, { name: me.nickname })}
      </button>
      <button type="button" onClick={signOut} className="focus-ring rounded-md">
        {strings.logout}
      </button>
    </div>
  );
}

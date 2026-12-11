/**
 * 게시판 로그인(Supabase Auth). 브라우저에서만 쓴다.
 *
 * **두 값 다 공개 값이다** — 프로젝트 주소와 publishable 키는 원래 브라우저에 나가는 것이고,
 * 이 키로는 DB 의 어떤 표도 못 읽는다(전부 RLS + API 거침). 그래서 환경 변수가 아니라 여기
 * 둔다. 서울 프로젝트로 옮긴 경위는 `docs/history/2026-12.md` §76.
 *
 * 세션은 브라우저 localStorage 에 둔다 — 쿠키를 쓰지 않는다(`/privacy`).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://zxvibhpdpuswzsgaeijk.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_p5TjEr3ipZ6N1b0j2sYGzA_F-QHAGW3";

/**
 * 로그인 수단. 네이버는 Supabase 에 기본 공급자가 없어 사용자 정의(OIDC) 공급자로 붙였다 —
 * 그래서 `custom:` 이 붙는다. API(`auth.BOARD_PROVIDERS`)가 받는 목록과 같아야 한다.
 */
export const LOGIN_PROVIDERS = ["kakao", "custom:naver", "google"] as const;
export type LoginProvider = (typeof LOGIN_PROVIDERS)[number];

let client: SupabaseClient | undefined;

export function supabase(): SupabaseClient {
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    // PKCE — 로그인 뒤 돌아온 주소의 `?code=` 를 이 클라이언트가 바로 세션으로 바꾼다.
    auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true },
  });
  return client;
}

/** 로그인 창으로 보낸다. 끝나면 지금 보던 주소로 돌아온다. */
export async function signIn(provider: LoginProvider): Promise<void> {
  await supabase().auth.signInWithOAuth({
    // 타입이 기본 공급자 이름만 알아서 사용자 정의 공급자는 넓혀 준다.
    provider: provider as "kakao",
    options: { redirectTo: window.location.href },
  });
}

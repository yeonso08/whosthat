import { buildRss } from "@/lib/rss";

// sitemap 처럼 빌드 때 한 번 굽는다 — 회차 글이 붙으면 "사이트에 반영" 빌드가 다시 만든다.
export const dynamic = "force-static";

export async function GET() {
  return new Response(await buildRss(), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}

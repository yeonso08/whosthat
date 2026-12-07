import { notFound } from "next/navigation";

/**
 * 언어는 맞는데 어느 화면에도 안 맞는 주소(`/ko/vote/x`, `/en/i-am-solo/foo`)를 받는다.
 * 이 경로가 없으면 그런 주소는 `[lang]` 밖에서 Next 기본 404 가 되어 상단 바도 언어도
 * 잃는다. 여기서 `notFound()` 를 던져 `[lang]/not-found.tsx` 가 그 언어로 그리게 한다.
 * 더 구체적인 경로(`[program]`·`vote` 등)가 언제나 먼저 잡으므로 다른 화면을 가리지 않는다.
 */
export default function CatchAll() {
  notFound();
}

/**
 * 사전 문구의 `{ }` 자리표시자를 채운다. 사전을 안 읽는 순수 함수라 클라이언트 컴포넌트도
 * 쓸 수 있다(투표 상자) — `i18n.ts` 를 import 하면 사전 세 벌이 번들에 딸려 가서 따로 뺐다.
 * 서버 쪽은 지금처럼 `i18n.ts` 에서 가져다 쓴다(거기서 다시 내보낸다).
 */

/** "{found} / {total} 확인" + { found: 4, total: 14 } → "4 / 14 확인". */
export function fill(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replaceAll(/\{(\w+)\}/g, (whole, key: string) =>
    key in values ? String(values[key]) : whole,
  );
}

/**
 * 숫자와 바로 뒤 한글 단위(`1기`·`40대`) 사이에 단어 결합자(U+2060)를 넣어 그 사이에서
 * 줄이 안 바뀌게 한다. `break-keep` 은 문단 전체를 어절 단위로 바꿔 다른 줄까지 밀어서
 * 반려됐다(2026-12-04) — 나머지 줄바꿈은 그대로 두고 "1 / 기부터" 만 막는다.
 * 화면에 그릴 때만 쓴다(메타·JSON-LD 에 보이지 않는 글자가 섞이지 않게).
 */
export function keepNumberWithUnit(text: string): string {
  return text.replaceAll(/(\d)(?=[가-힣])/g, "$1\u2060");
}

import { ImageResponse } from "next/og";
import { BrandTile } from "@/components/icons";

// 네이버 검색 결과가 이 파비콘을 키워서 보여 준다 — 서치어드바이저는 96px 이상을
// 권한다(최소 16px). 32px 이면 결과 화면에서 흐려진다. 브라우저 탭은 줄여 쓴다.
// **크기별로 여러 장을 내지 않는다** — 네이버는 같은 `rel` 이 둘 이상이면 반영이 안
// 될 수 있다고 적었다(2026-12-07, `docs/SEO.md`).
export const size = { width: 96, height: 96 };
export const contentType = "image/png";

/** 타일 폭 대비 마크 폭. 남는 폭이 안쪽 여백이 된다. */
const MARK_WIDTH_RATIO = 0.62;

export default function Icon() {
  return new ImageResponse(
    <BrandTile tileSize={size.width} markWidthRatio={MARK_WIDTH_RATIO} />,
    size,
  );
}

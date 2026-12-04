# 코드 규칙

- 2026-12-04 에 `CLAUDE.md` 에서 그대로 옮겨 왔다 — `CLAUDE.md` 가 매 세션 통째로 읽혀서 긴 절을 떼어 냈다(`DESIGN.md`·`SEO.md`·`OPERATIONS.md` 와 같은 방식). 어기면 안 되는 몇 줄은 `CLAUDE.md` 의 "꼭 지킬 것" 에 요약이 남아 있다.
- 화면 모양의 규칙은 [`DESIGN.md`](DESIGN.md), 구조(의존 방향이 왜 그런지, 데이터 흐름)는 [`ARCHITECTURE.md`](ARCHITECTURE.md).

원론이 아니라 이 코드베이스에 걸리는 형태로만 적는다. 새 코드는 아래를 만족해야 한다.

### 컴포넌트는 shadcn/ui 에 있는지 먼저 본다

- **손으로 짜기 전에 레지스트리를 먼저 확인한다.** 있으면 그걸 쓴다. 받는 건 로컬 CLI 로 — `pnpm exec shadcn add <name>`. `dlx shadcn@latest` 는 설치된 버전(4.18.0)·스타일(`base-nova`)과 어긋날 수 있으니 쓰지 않는다.
- **접근성이 걸린 것은 특히 직접 만들지 않는다.** dialog, dropdown, popover, tooltip, tabs, sheet, command, form, input. 포커스 트랩·키보드 이동·ARIA 를 손으로 다시 짜면 반드시 빠뜨린다. 제보 폼은 `form` + `input` 부터 본다.
- 아이콘도 같다. `lucide-react` 가 이미 깔려 있다(`components.json` 의 `iconLibrary: lucide`). 새 아이콘은 lucide 에서 가져오고, `components/icons.tsx` 에는 **lucide 에 없는 것만** 둔다(인스타그램 같은 브랜드 마크).
- **`shadcn add` 가 받은 파일의 `cn` import 를 본다.** `tabs` 를 받을 때 `import { cn } from "cn"` 으로 들어오고 `cn` 이라는 엉뚱한 패키지가 의존성에 추가됐다(2026-11-17) — `@/lib/utils` 로 고치고 패키지는 지웠다.
- 받은 뒤에는 **시안 D 에 맞춰 고쳐 쓴다.** 들어온 순간 우리 코드라 수정해도 된다 — 다만 기본 스타일이 디자인 규칙(흑백, 유채색은 `searching` 전용, 반경 12~16px)을 이기게 두지 않는다.
- **`components/ui/` 는 shadcn 자리, `components/` 바로 아래는 우리 자리.** 섞지 않아야 나중에 `add` 로 덮어써도 안전하다. 다만 **레지스트리가 빠뜨린 부품은 그 파일에 채워 넣는다** — `dropdown-menu.tsx` 의 `DropdownMenuLinkItem` 이 그렇다(Base UI 의 `Menu.LinkItem` 껍데기). 도메인이 아니라 그 부품의 형제라서 여기가 맞고, `add` 로 덮어쓸 때 같이 날아가니 그때 다시 넣어야 한다.
- 직접 만드는 건 레지스트리에 없거나 **도메인이 들어갈 때**다. `CastCard` 는 `found/none/searching` 3상태를 아는 컴포넌트라 우리 것이 맞다.

### 의존 방향은 한 쪽으로만 (결합도)

- `page → components → lib → data(JSON)`. 역방향 import 는 없다. `lib` 은 컴포넌트를 모르고, 컴포넌트는 JSON 을 모른다.
- **데이터를 읽는 파일은 `lib/data.ts` 하나뿐이다.** 예전에는 `@/data/*.json` 을 직접 import 했고 지금은 백엔드를 부른다 — **그 규칙을 지켜 둔 덕분에 DB 로 옮기는 비용이 이 파일 하나와 호출부 8곳의 `await` 로 끝났다**(2026-09-07). 새 데이터가 필요하면 여기 함수를 하나 더 만든다. (사전 JSON 은 별개다 — `i18n.ts` 가 읽는다. 옮길 대상이 아니라 코드에 가까운 자원이다.)
- 컴포넌트는 **그리는 데 필요한 최소 타입만** props 로 받는다. `SeasonTile` 은 `Season`, `CastCard` 는 `CastMember` 다. 편하다고 `Program` 을 통째로 내려보내면 그 컴포넌트는 프로그램 구조가 바뀔 때마다 같이 깨진다.

### 한 파일에 한 역할 (단일 책임)

- 카드를 그리는 건 `CastCard`, 상태 한 줄은 `CardStatus`, 가명 이니셜 배지는 `CastAvatar`. 역할이 갈리면 **같은 파일 안의 작은 컴포넌트로 먼저 쪼갠다** — 파일이나 폴더부터 만들지 않는다. 두 번째 사용처가 생기면 그때 파일로 뽑는다.
- **포맷팅은 컴포넌트가 하지 않는다.** `formatAirDate`, `formatChecked`, `formatCoverage` 처럼 `lib/i18n.ts` 에 두고 불러 쓴다 — 전부 언어를 받는다. JSX 안에 `.split("-")` 이나 `.slice(2)` 가 보이면 자리를 잘못 잡은 것이다.
- 데이터 정렬·집계도 마찬가지다. 기수 정렬은 `getSeasons`, 현황 집계는 `getCoverage` 가 한다. 페이지에서 `.sort()` 를 다시 부르지 않는다.

### 같이 바뀌는 것을 같이 둔다 (응집성)

- `AccountStatus` 와 `getCoverage` 가 `types.ts` 에 함께 있는 이유: 상태가 하나 늘면 둘 다 손대야 한다. 반대로 함께 바뀌지 않는 것은 같은 파일에 두지 않는다.
- **파생값은 저장하지 않고 계산한다.** 확인 개수를 JSON 에 적어 두지 않고 `getCoverage` 로 세는 게 그 이유다. 두 군데 적힌 숫자는 반드시 어긋난다.

### status 가 분기의 유일한 근원

- `found / none / searching` 분기는 **`member.status` 로만** 한다. `instagramHandle` 이 있는지로 "찾았다"를 유추하지 말 것 — 애써 셋으로 나눈 상태가 그렇게 다시 둘로 무너진다.
- 상태를 하나 추가하면 네 곳을 함께 고친다: `types.ts` 의 유니온, `CastCard` 의 `CardStatus`, `getCoverage`, 그리고 사전의 `status` 묶음(언어마다). **유니온만 늘리면 나머지 두 곳에서 컴파일 에러가 난다** — `CardStatus` 는 반환 타입을 못 박은 `switch`, `getCoverage` 는 `Record<AccountStatus, number>` 리터럴이라 그렇다. 새 분기를 추가할 때도 이 장치를 없애지 말 것.

### 추상화는 늦게

- 두 번째 사용처까지는 복붙이 낫다. 반대로 **쓰임이 줄면 플래그를 도로 뺀다** — `CastAvatar` 의 `variant` 는 사진이 돌아오면서 세 크기(카드·히어로 원·목록 원)로 늘 뻔했지만, 크기와 모양을 감싸는 쪽에 맡기고 플래그를 통째로 없앴다. 배지는 글자 크기를 상속만 받는다.
- 쓰이지 않는 옵션·설정·확장 포인트는 만들지 않는다.

### 값은 상수로 뽑는다

- **코드 안에 그냥 박힌 숫자·문자열을 두지 않는다.** 파일 상단에 `SCREAMING_SNAKE_CASE` 상수로 올리고, **왜 그 값인지** 한 줄 주석을 단다. `FACE_COUNT`(더 넣으면 기수 이름이 밀린다), `CARD_SIZES` 가 그 형태다.
- 기준은 "의미가 있는가"지 "몇 번 쓰였는가"가 아니다. 한 번만 쓰여도 그 값이 왜 4인지 설명이 필요하면 상수다. 반대로 `flex gap-3` 같은 Tailwind 클래스 문자열은 그대로 둔다 — 상수로 빼면 오히려 안 읽힌다.
- **다만 그 클래스 뭉치가 화면에서 이름을 가진 자리면 컴포넌트로 뽑는다.** `PageTitle`·`PageEyebrow`·`GroupHeading`(`components/page-heading.tsx`), `EmptyCard`, 정책 문서의 `POLICY_HEADING`·`POLICY_BODY`·`POLICY_LINK` 가 그 형태다 — 넷 화면이 같은 크기의 제목을 쓴다는 게 우연이 아니라 규칙이라, 손으로 네 번 적으면 한 곳만 어긋난다. **자리(바깥 여백)는 여전히 쓰는 쪽이 정한다** — `BackLink` 와 같은 태도다.
- **여백·포커스 링·눌림처럼 여러 화면이 공유하는 값은 `globals.css` 의 `@utility` 다** — `gutter`(화면 좌우 여백, `docs/DESIGN.md` 의 "화면 폭"), `focus-ring`, 그리고 `lift`·`press`(`docs/DESIGN.md` 의 "면·활자·움직임")가 그것이다.
- **포커스 링은 `focus-ring` 유틸리티다**(`globals.css` 의 `@utility`). 네 자리가 같은 `focus-visible:outline-*` 세 줄을 각자 적고 있었다. 키보드로만 보이는 것이라 한 자리에서 빠져도 눈으로는 안 걸린다 — 새로 누를 수 있는 것을 만들면 이 클래스를 건다.
- **두 파일 이상에서 쓰이는 값은 파일 상단이 아니라 `lib` 으로 올린다.** 외부 URL(`https://instagram.com/`)과 내부 라우트(`/{lang}/seasons/{id}`)가 `lib/links.ts` 에 모여 있는 게 그 형태다 — 언어가 붙으면서 경로 규칙이 바뀌었을 때 고칠 곳이 한 파일이었다.
- 화면에 보이는 문구도 같은 자리에서 반복되면 상수로 뺀다. 특히 `"찾는 중"`, `"계정 없음"` 처럼 **상태와 짝이 되는 문구**는 흩어지면 상태를 추가할 때 빠뜨린다.

### 타입은 컴포넌트 파일에 두지 않는다

- **도메인 타입과 공유 타입은 전부 `src/lib/types.ts` 에 있다.** 컴포넌트 파일에서 `CastMember` 같은 타입을 새로 정의하거나 부분 복제(`{ alias: string; status: string }`)하지 않는다 — 데이터 모델이 두 군데로 갈라지는 순간 한쪽만 고치게 된다.
- 컴포넌트 파일이 타입을 쓸 때는 **`import type` 으로 가져다 쓰기만 한다.** 정의는 `types.ts`, 사용은 컴포넌트다.
- 그 컴포넌트만 쓰는 Props 는 파일에 둬도 되지만, **`type Props` 로 이름 붙여 파일 상단 한 곳에** 선언한다. 함수 시그니처 안에 인라인으로 흩뿌리지 않는다(`cast-avatar.tsx` 가 이 형태다).
- **그 Props 를 다른 파일이 참조하는 순간 `types.ts` 로 옮긴다.** 두 번째 사용처가 분리 기준이다.
- 타입만 모아 두는 파일은 `types.ts` 하나로 충분하다. 프로그램이 늘어 이 파일이 커지면 도메인 단위(`types/cast.ts`, `types/season.ts`)로 나누고, 컴포넌트별로 쪼개지 않는다.

### 화면 문구는 존댓말, 코드는 평서체

- **사용자에게 보이는 글은 전부 `합니다`체다.** 본문, 빈 상태, 안내, 버튼, 그리고 `metadata` 의 description(검색 결과·공유 카드에 그대로 나간다)까지 포함이다. `찾는 게 없다` 가 아니라 `찾는 항목이 없습니다`.
- 방문자 입장에서 적는 문장(삭제 요청 페이지의 요청 예시 목록)은 그 사람 말투인 `~해 주세요` / `~있어요` 로 둔다. 사이트가 하는 말과 방문자가 하는 말을 섞지 않는다.
- **반대로 코드 주석·`CLAUDE.md`·`PLANNING.md`·`src/data/README.md` 는 평서체다.** 읽는 사람이 다르다 — 이쪽은 짧고 단정한 쪽이 낫다. 화면 문구를 고칠 때 주석까지 같이 존댓말로 바꾸지 말 것.
- 상태 라벨처럼 문장이 아닌 것(`찾는 중`, `계정 없음`, `명단 정리 중`, `4 / 14 확인`)은 그대로 명사구로 둔다. 억지로 `~습니다` 를 붙이지 않는다.
- **영어도 같은 태도다**: 꾸미지 않은 평서문, 마케팅 어투 금지(`Discover`·`Explore` 류를 쓰지 않는다). 한국어 문구의 단정함을 그대로 옮긴다 — `We only list accounts that were made public…` 처럼.
- **문구는 코드가 아니라 사전에 있다.** 화면 글자를 고칠 때 `.tsx` 를 열고 있으면 자리를 잘못 잡은 것이다([`ARCHITECTURE.md`](ARCHITECTURE.md) "언어" 절).

### 이름은 도메인 용어 그대로

- 기수는 `season`, 방송 가명은 `alias`, 실명은 `name`. `title` 이나 `label` 같은 일반 명사로 바꾸지 않는다 — 가명과 실명이 섞이는 순간 데이터 규칙(공개된 실명만)을 지키기 어려워진다.


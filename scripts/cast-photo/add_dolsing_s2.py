"""돌싱N모솔 2기를 넣었던 스크립트(일회성, 2026-12-09 실행 끝). 드라이런 → --apply.

nukko-admin-api 폴더에서: PYTHONPATH=. venv/bin/python <이 파일> [--apply]

기록·본보기로 둔다 — 다시 돌리지 않는다(프로그램이 이미 있어 멈춘다). 여기 값은 넣은 날의 것이고,
그 뒤 어깨·마시멜로 직업(사용자 확인)·럭키황소 직업(자막)·뉴욕쥐 계정은 DB 에서 고쳤다(HISTORY §65).
1기를 넣을 때는 이걸 본떠 Program·ProgramStrings 를 빼고 Season(s1, on_air=False)부터 넣는다.
"""

import asyncio
import sys

from sqlalchemy import select

from app.database import SessionLocal
from app.models import AliasTranslation, CastMember, Person, Program, ProgramStrings, Season, SeasonDescription
from app.publish import mark_unpublished

PROGRAM_ID = "dolsing-n-mosol"

PROGRAM = dict(id=PROGRAM_ID, name="돌싱N모솔", type="예능", platform="MBC every1 · E채널", sort_order=4)

STRINGS = {
    "ko": dict(
        name="돌싱N모솔",
        about="MBC every1·E채널 의 연애 예능 ‘연애기숙학교: 돌싱N모솔’ 입니다. 이혼을 겪은 돌싱녀와 연애를 한 번도 해 보지 않은 모솔남이 ‘연애기숙학교’ 에서 함께 지내며 짝을 찾고, 출연자는 실명 대신 꽃사슴·선장처럼 스스로 지은 닉네임으로 불립니다. 기수별 출연진 명단과, 직접 확인한 인스타그램 계정을 모아 뒀습니다.",
        season_label="{n}기",
        heading="전체 기수",
        past_seasons="지난 기수",
        latest="최신 기수",
        summary="{seasons}개 기수 · {people}명 중 인스타 {found}개 확인",
        summary_pending="{seasons}개 기수 · 명단 정리 중",
        search_placeholder="기수 · 닉네임 검색",
        seasons_heading="기수",
        short_name="",
    ),
    "en": dict(
        name="Romance School: First & Again",
        about="A Korean dating show on MBC every1 and E Channel, known in Korea as “Dolsing N Mosol”. Divorced women and men who have never dated live together at a “romance boarding school” to find a match, and the cast go by nicknames they chose themselves, such as Flower Deer and Captain, rather than their real names. This page collects each season's cast along with the Instagram accounts that have been verified.",
        season_label="Season {n}",
        heading="All seasons",
        past_seasons="Past seasons",
        latest="Latest season",
        summary="{seasons} seasons · {found} of {people} Instagram accounts found",
        summary_pending="{seasons} seasons · cast list pending",
        search_placeholder="Search by season or nickname",
        seasons_heading="Seasons",
        short_name="Romance School",
    ),
    "ja": dict(
        name="恋愛寄宿学校：バツイチN恋愛未経験",
        about="MBC every1・E채널(Eチャンネル)で放送されている恋愛バラエティ『恋愛寄宿学校：ドルシンNモソル』です。離婚を経験した女性と、恋愛経験のない男性が「恋愛寄宿学校」で一緒に過ごしながら相手を探し、出演者は実名ではなく「花鹿」「船長」のように自分で付けたニックネームで呼ばれます。期ごとの出演者名簿と、直接確認したInstagramアカウントをまとめています。",
        season_label="第{n}期",
        heading="全ての期",
        past_seasons="これまでの期",
        latest="最新の期",
        summary="{seasons}期・{people}人中 インスタ{found}件確認",
        summary_pending="{seasons}期・出演者リスト整理中",
        search_placeholder="期・ニックネームで検索",
        seasons_heading="期",
        short_name="バツイチN恋愛未経験",
    ),
}

SEASON = dict(program_id=PROGRAM_ID, id="s2", number=2, air_date="2026-11", special=None, on_air=True)

DESCRIPTIONS = {
    "ko": "돌싱N모솔 2기는 2026년 11월 3일 MBC every1·E채널 에서 시작해 매주 화요일 밤 10시에 방송하고 있습니다(정식 이름 ‘연애기숙학교 2기-돌싱N모솔’). 진행은 1기에 이어 채정안·김풍·넉살이 맡았습니다.\n\n돌싱녀 여섯(꽃사슴·럭키황소·앙큼캣·뉴욕쥐·까망콩·사월)과 모솔남 여섯(투플러스·온달·어깨·마시멜로·루팡·선장)이 입학했습니다. 출연자는 스스로 지은 닉네임으로 불리고, 나이·직업은 2·3회 자기소개에서 공개됐습니다 — 럭키황소는 출생 연도를 끝내 밝히지 않았습니다. 1기는 2026년 4월 14일부터 6월 2일까지 8회 방송됐습니다.",
    "en": "Season 2 of Romance School: First & Again premiered on November 3, 2026 on MBC every1 and E Channel, and airs on Tuesdays at 10 p.m. (in Korea the full title is “Romance Boarding School Season 2 – Dolsing N Mosol”). Chae Jung-an, Kim Poong and Nucksal return as hosts from the first season.\n\nSix divorced women (Flower Deer, Lucky Bull, Sly Cat, New York Mouse, Black Bean and April) and six men who have never dated (Two Plus, Ondal, Shoulders, Marshmallow, Lupin and Captain) enrolled. The cast go by nicknames they chose themselves, and their ages and jobs were revealed in the self-introductions of episodes 2 and 3 — Lucky Bull never gave her year of birth. The first season aired eight episodes from April 14 to June 2, 2026.",
    "ja": "『恋愛寄宿学校：バツイチN恋愛未経験』第2期は2026年11月3日にMBC every1・E채널で始まり、毎週火曜の夜10時に放送されています(韓国での正式名は『恋愛寄宿学校2期－ドルシンNモソル』)。司会は第1期に続きチェ・ジョンアン、キム・プン、ノクサルが務めています。\n\nバツイチ女性6人(花鹿・ラッキー雄牛・小悪魔ネコ・ニューヨークネズミ・黒豆・四月)と恋愛未経験の男性6人(ツープラス・オンダル・肩・マシュマロ・ルパン・船長)が入学しました。出演者は自分で付けたニックネームで呼ばれ、年齢と職業は第2・3話の自己紹介で明かされました — ラッキー雄牛は最後まで生まれ年を明かしませんでした。第1期は2026年4月14日から6月2日まで全8話が放送されました。",
}

# (id, 닉네임, en, ja, 성별, 직업, 직업 en, 직업 ja, 나이(2026 − 출생 연도), 출처)
CAST = [
    ("s2-two-plus", "투플러스", "Two Plus", "ツープラス", "male",
     "사회복지 공무원", "Social welfare civil servant", "社会福祉公務員", 39,
     "1987년생, 경남 창원 사회복지 공무원 — 비즈엔터(2026-11-18)·아주경제(2026-11-26)."),
    ("s2-ondal", "온달", "Ondal", "オンダル", "male",
     "농산물 유통업", "Agricultural produce distributor", "農産物流通業", 38,
     "1988년생, 전남 해남 농산물 유통업 — 비즈엔터(2026-11-18)·아티브뉴스(2026-11-18), iMBC(2026-11-18)도 해남."),
    ("s2-eokkae", "어깨", "Shoulders", "肩", "male",
     "음료 회사 거래처 관리·배송", "Account management and delivery at a beverage company", "飲料会社の取引先管理・配送", 36,
     "1990년생 — 비즈엔터(2026-11-18)·아티브뉴스(2026-11-18). 직업은 비즈엔터·아티브뉴스가 회사 이름(롯데칠성음료)까지, iMBC·재경일보는 '음료 유통' — 방송 자막 확인 전이라 회사 이름은 뺐다."),
    ("s2-marshmallow", "마시멜로", "Marshmallow", "マシュマロ", "male",
     "파주 대기업 12년 차 직장인", "Office worker at a large company in Paju (12 years)", "坡州の大企業に勤めて12年目の会社員", 36,
     "1990년생, 파주 대기업 12년째 — iMBC(2026-11-11)·조이뉴스24(2026-11-11). 아티브뉴스·블로그는 회사 이름(LG디스플레이)까지 적었다 — 방송 자막 확인 전이라 뺐다."),
    ("s2-lupin", "루팡", "Lupin", "ルパン", "male",
     "제약회사 과립 공정 담당", "Granulation process staff at a pharmaceutical company", "製薬会社の顆粒工程担当", 35,
     "1991년생, 제약회사 — iMBC(2026-11-11)·조이뉴스24(2026-11-11)·톱스타뉴스(2026-11-18)."),
    ("s2-captain", "선장", "Captain", "船長", "male",
     "한식당 매니저", "Korean restaurant manager", "韓国料理店のマネージャー", 34,
     "1992년생, 한식당 매니저(직업군인 8년 출신) — iMBC(2026-11-11)·아티브뉴스(2026-11-18), 조이뉴스24(2026-11-11)도 1992년생."),
    ("s2-flower-deer", "꽃사슴", "Flower Deer", "花鹿", "female",
     "제조업 스타트업 대표", "CEO of a manufacturing startup", "製造業スタートアップ代表", 42,
     "제조업 기반 스타트업 대표 — iMBC(2026-11-18)·재경일보(2026-11-18). 1984년생은 아티브뉴스(2026-11-18), 비즈엔터(2026-11-18)는 이름 없이 '1984년생 … 제조업 기반 스타트업 대표'."),
    ("s2-lucky-bull", "럭키황소", "Lucky Bull", "ラッキー雄牛", "female",
     "외국계 스타트업 컨설턴트", "Consultant at a foreign startup", "外資系スタートアップのコンサルタント", None,
     "외국계 스타트업 컨설턴트(영국 금융업 출신) — iMBC(2026-11-11)·톱스타뉴스(2026-11-18). 방송에서 출생 연도를 밝히지 않아 나이는 비웠다."),
    ("s2-sly-cat", "앙큼캣", "Sly Cat", "小悪魔ネコ", "female",
     "병원 경영본부장", "Head of hospital management", "病院の経営本部長", 38,
     "1988년생, 병원 경영본부장 — 비즈엔터(2026-11-18)·아티브뉴스(2026-11-18), iMBC(2026-11-18)도 경영 본부장."),
    ("s2-new-york-mouse", "뉴욕쥐", "New York Mouse", "ニューヨークネズミ", "female",
     "명리심리 상담사·타로 크리에이터", "Saju counselor and tarot creator", "四柱推命カウンセラー・タロットクリエイター", 37,
     "1989년생, 명리심리 상담사 겸 타로 크리에이터 — 비즈엔터(2026-11-18)·아티브뉴스(2026-11-18), iMBC(2026-11-18)도 명리심리 상담 크리에이터."),
    ("s2-black-bean", "까망콩", "Black Bean", "黒豆", "female",
     "기름 온라인 판매", "Sells pressed oil online", "搾った油のオンライン販売", 34,
     "1992년생, 부모님 농사를 도우며 기름을 짜 온라인 판매 — iMBC(2026-11-11)·조이뉴스24(2026-11-11)·아티브뉴스(2026-11-18)."),
    ("s2-april", "사월", "April", "四月", "female",
     "인천 식당 운영", "Runs a restaurant in Incheon", "仁川で飲食店を経営", 29,
     "1997년생, 인천에서 식당 운영 — iMBC(2026-11-11)·조이뉴스24(2026-11-11)·아티브뉴스(2026-11-18, 일식당)."),
]


async def run(apply: bool) -> None:
    async with SessionLocal() as db:
        if await db.get(Program, PROGRAM_ID) is not None:
            sys.exit(f"이미 있다: {PROGRAM_ID}")
        existing = set((await db.execute(select(AliasTranslation.ko))).scalars())
        en_taken = set((await db.execute(select(AliasTranslation.en))).scalars())
        for _, ko, en, ja, *_ in CAST:
            assert ko not in existing, f"번역 이미 있음: {ko}"
            assert en not in en_taken, f"영어 번역이 겹침: {en}"
        print(f"프로그램 {PROGRAM_ID} · 문구 {len(STRINGS)} · 기수 s2 · 소개 {len(DESCRIPTIONS)} · 출연자 {len(CAST)} · 번역 {len(CAST)}")
        for row in CAST:
            print("  ", row[1], row[5], row[8])
        if not apply:
            print("--apply 를 붙이면 넣는다")
            return

        db.add(Program(**PROGRAM))
        await db.flush()
        for locale, s in STRINGS.items():
            db.add(ProgramStrings(program_id=PROGRAM_ID, locale=locale, **s))
        db.add(Season(**SEASON))
        await db.flush()
        for locale, body in DESCRIPTIONS.items():
            db.add(SeasonDescription(program_id=PROGRAM_ID, season_id="s2", locale=locale, body=body))
        for order, (cid, ko, en, ja, gender, occ, occ_en, occ_ja, age, source) in enumerate(CAST):
            db.add(AliasTranslation(ko=ko, en=en, ja=ja))
            person = Person(name=None, gender=gender, status="searching", source=f"[돌싱N모솔 2기 {ko}] {source}")
            db.add(person)
            await db.flush()
            db.add(CastMember(
                program_id=PROGRAM_ID, season_id="s2", id=cid, person_id=person.id, alias=ko,
                occupation=occ, occupation_en=occ_en, occupation_ja=occ_ja,
                age_at_airing=age, sort_order=order,
            ))
        await db.commit()
        await mark_unpublished(program_id=PROGRAM_ID, season_id="s2")
        print("넣었다")


if __name__ == "__main__":
    asyncio.run(run(apply="--apply" in sys.argv))

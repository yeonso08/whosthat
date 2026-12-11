"""돌싱N모솔 1기를 넣는 스크립트(일회성, 2026-12-11). 드라이런 → --apply.

nukko-admin-api 폴더에서: PYTHONPATH=. venv/bin/python <이 파일> <사진 폴더> [--apply]

`add_dolsing_s2.py` 를 본떴다 — 프로그램·문구는 이미 있어 기수(s1, 종영)부터 넣는다.
직업·나이는 자기소개 이름표 자막(MBC every1 자기소개 모음 `jT7MvIA5b0g`, EP.3 `JxLZT67mphc`,
연애기숙학교 채널 `O9Ae6ANLnJ0`)이다. 자막 `N세` 는 한국 나이라 넣는 값은 `2026 − 출생 연도`.
사진은 같은 영상의 자기소개 컷 600×600 — <사진 폴더>/<member.id>.jpg 를 Storage `cast/` 에 올린다.
계정은 공개 프로필의 소개란이 프로그램·닉네임을 밝힌 다섯만 `found`, 나머지는 `searching`.
"""

import asyncio
import sys
from datetime import date
from pathlib import Path

from sqlalchemy import select

from app.database import SessionLocal
from app.models import AliasTranslation, CastMember, Person, Season, SeasonDescription
from app.publish import mark_unpublished
from app.storage import upload_image

PROGRAM_ID = "dolsing-n-mosol"
SEASON_ID = "s1"
VERIFIED = date(2026, 12, 11)

SEASON = dict(program_id=PROGRAM_ID, id=SEASON_ID, number=1, air_date="2026-04", special=None, on_air=False)

DESCRIPTIONS = {
    "ko": "돌싱N모솔 1기는 2026년 4월 14일부터 6월 2일까지 MBC every1·E채널 에서 8회 방송됐습니다. 진행은 채정안·김풍·넉살이 맡았습니다.\n\n남자 여섯(조지·현무·루키·낙화유수·맹꽁이·수금지화)과 여자 여섯(두쫀쿠·핑퐁·서울쥐·불나방·카멜리아·순무)이 입학했고, 출연자는 스스로 지은 닉네임으로 불렸습니다. 마지막 회에서 수금지화와 두쫀쿠, 루키와 불나방, 조지와 순무 세 커플이 이어졌습니다.",
    "en": "Season 1 of Romance School: First & Again aired eight episodes on MBC every1 and E Channel from April 14 to June 2, 2026, hosted by Chae Jung-an, Kim Poong and Nucksal.\n\nSix men (George, Hyunmu, Rookie, Falling Blossoms, Toad and Planets) and six women (Dubai Cookie, Ping Pong, Seoul Mouse, Fire Moth, Camellia and Turnip) enrolled, going by nicknames they chose themselves. Three couples formed in the final episode: Planets and Dubai Cookie, Rookie and Fire Moth, and George and Turnip.",
    "ja": "『恋愛寄宿学校：バツイチN恋愛未経験』第1期は2026年4月14日から6月2日までMBC every1・E채널で全8話が放送されました。司会はチェ・ジョンアン、キム・プン、ノクサルが務めました。\n\n男性6人(ジョージ・ヒョンム・ルーキー・落花流水・マンコンイ・水金地火)と女性6人(ドバイもちクッキー・ピンポン・ソウルネズミ・火取り蛾・カメリア・カブ)が入学し、出演者は自分で付けたニックネームで呼ばれました。最終話では水金地火とドバイもちクッキー、ルーキーと火取り蛾、ジョージとカブの3組のカップルが誕生しました。",
}

INTRO = "자기소개 이름표 자막"
A, B, C = "MBC every1 자기소개 모음(jT7MvIA5b0g)", "MBC every1 EP.3(JxLZT67mphc)", "연애기숙학교 3~4회 요약(O9Ae6ANLnJ0)"

# (id, 닉네임, en, ja, 성별, 직업, 직업 en, 직업 ja, 나이(2026 − 출생 연도), 출처, (인스타, 확인 근거) | None)
CAST = [
    ("s1-george", "조지", "George", "ジョージ", "male",
     "박사 과정, 가업 승계 중", "PhD student taking over the family business", "博士課程・家業を継承中", 38,
     f"1988년생 — {INTRO} '박사 과정, 가업 승계 중', {A}. 기사: 한약재 유통 가업.",
     ("minjekil", "인스타 소개란 '돌싱 N 모솔 조지 …'")),
    ("s1-hyunmu", "현무", "Hyunmu", "ヒョンム", "male",
     "R&D 연구 기획 및 전략 기획자", "R&D research and strategy planner", "R&D研究企画・戦略企画担当", 38,
     f"1988년생 — {INTRO} 'R&D 연구 기획 및 전략 기획자', {A}.", None),
    ("s1-rookie", "루키", "Rookie", "ルーキー", "male",
     "제조 회사 회계팀 회사원", "Accountant at a manufacturing company", "製造会社の経理部社員", 30,
     f"1996년생 — {INTRO} '회사원', 내레이션 '제조 회사 회계팀', {A}. 기사도 제조업체 회계팀.", None),
    ("s1-falling-blossoms", "낙화유수", "Falling Blossoms", "落花流水", "male",
     "소방관(구조대원)", "Firefighter (rescue team)", "消防士(救助隊員)", 43,
     f"1983년생 — {INTRO} '소방관(구조대원)', {C}.", None),
    ("s1-toad", "맹꽁이", "Toad", "マンコンイ", "male",
     "크레인 기사", "Crane operator", "クレーン運転手", 36,
     f"1990년생 — {INTRO} '크레인 기사', {B}.", None),
    ("s1-planets", "수금지화", "Planets", "水金地火", "male",
     "요식업 종사자", "Works in the restaurant business", "飲食業", 32,
     f"1994년생 — {INTRO} '요식업', 내레이션 '요식업 종사자, 현재 창업 준비 중', {B}.", None),
    ("s1-dujjonku", "두쫀쿠", "Dubai Cookie", "ドバイもちクッキー", "female",
     "미용실 운영", "Runs a hair salon", "美容室経営", 31,
     f"1995년생 — {INTRO} '미용실 운영', {A}. 기사: 경남 진주 미용실 두 곳.",
     ("i_am_ayoon", "인스타 소개란 '돌싱N모솔 두쫀쿠'")),
    ("s1-pingpong", "핑퐁", "Ping Pong", "ピンポン", "female",
     "영어학원 원장", "English academy director", "英語塾の院長", 38,
     f"1988년생 — {INTRO} '영어학원 원장', {A}. 기사: 양산 영어학원.",
     ("re92_redoit", "인스타 소개란 '돌싱N모솔 1기 핑퐁'")),
    ("s1-seoul-mouse", "서울쥐", "Seoul Mouse", "ソウルネズミ", "female",
     "뷰티숍 운영", "Runs a beauty shop", "ビューティーショップ経営", 32,
     f"1994년생 — {INTRO} '뷰티숍 운영', {A}. 기사: 강남 뷰티숍.",
     ("seoul_juhee", "인스타 프로필 이름 '서울쥐', 분류 건강/뷰티")),
    ("s1-moth", "불나방", "Fire Moth", "火取り蛾", "female",
     "간호사", "Nurse", "看護師", 31,
     f"1995년생 — {INTRO} '간호사', {A}. 기사: 군산 응급실 간호사.", None),
    ("s1-camellia", "카멜리아", "Camellia", "カメリア", "female",
     "쇼호스트", "Shopping host", "ショッピングホスト", 37,
     f"1989년생 — {INTRO} '쇼호스트', {A}. 기사: 7년 차 쇼호스트(전 LA 패션 디자이너).",
     ("chaewoon_p", "인스타 소개란 '돌싱N모솔 카멜리아'")),
    ("s1-turnip", "순무", "Turnip", "カブ", "female",
     "편집 디자이너", "Editorial designer", "エディトリアルデザイナー", 36,
     f"1990년생 — {INTRO} '편집 디자이너', {A}.", None),
]


async def run(photos: Path, apply: bool) -> None:
    async with SessionLocal() as db:
        if await db.get(Season, (PROGRAM_ID, SEASON_ID)) is not None:
            sys.exit(f"이미 있다: {PROGRAM_ID}/{SEASON_ID}")
        existing = set((await db.execute(select(AliasTranslation.ko))).scalars())
        taken_ids = set((await db.execute(select(CastMember.id))).scalars())
        for cid, ko, en, ja, *_ in CAST:
            assert ko not in existing, f"번역 이미 있음: {ko}"
            assert cid not in taken_ids, f"id 가 다른 프로그램과 겹친다(사진 경로 cast/<id>.jpg): {cid}"
            assert (photos / f"{cid}.jpg").is_file(), f"사진 없음: {cid}"
        for field in (2, 3):
            assert len({row[field] for row in CAST}) == len(CAST), "기수 안에서 번역 이름이 겹친다"
        print(f"기수 {SEASON_ID} · 소개 {len(DESCRIPTIONS)} · 출연자 {len(CAST)} · 번역 {len(CAST)} · 사진 {len(CAST)}")
        for row in CAST:
            print("  ", row[1], row[5], row[8], row[10][0] if row[10] else "searching")
        if not apply:
            print("--apply 를 붙이면 넣는다")
            return

        db.add(Season(**SEASON))
        await db.flush()
        for locale, body in DESCRIPTIONS.items():
            db.add(SeasonDescription(program_id=PROGRAM_ID, season_id=SEASON_ID, locale=locale, body=body))
        for order, (cid, ko, en, ja, gender, occ, occ_en, occ_ja, age, source, ig) in enumerate(CAST):
            db.add(AliasTranslation(ko=ko, en=en, ja=ja))
            url = upload_image(path=f"cast/{cid}.jpg", data=(photos / f"{cid}.jpg").read_bytes(), content_type="image/jpeg")
            text = f"[돌싱N모솔 1기 {ko}] {source}"
            if ig:
                text += f" 계정: {ig[1]}({VERIFIED.isoformat()} 확인)."
            person = Person(
                name=None, gender=gender, profile_image_url=url,
                status="found" if ig else "searching",
                instagram_handle=ig[0] if ig else None,
                last_verified=VERIFIED if ig else None,
                source=text,
            )
            db.add(person)
            await db.flush()
            db.add(CastMember(
                program_id=PROGRAM_ID, season_id=SEASON_ID, id=cid, person_id=person.id, alias=ko,
                occupation=occ, occupation_en=occ_en, occupation_ja=occ_ja,
                age_at_airing=age, sort_order=order,
            ))
        await db.commit()
        await mark_unpublished(program_id=PROGRAM_ID, season_id=SEASON_ID)
        print("넣었다")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--apply"]
    asyncio.run(run(Path(args[0]), apply="--apply" in sys.argv))

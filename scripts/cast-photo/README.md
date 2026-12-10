# 출연자 사진 · 자막 도구

방송 영상(공식 유튜브 클립)에서 출연자 사진을 자르고 자기소개 자막(이름 · 나이 / 직업)을 읽는 일회용 도구다.
2026-12-09 돌싱N모솔 2기 사진 12장을 이걸로 만들었다(HISTORY §65). 규칙은 `src/data/README.md` "사진을 올릴 때".

## 준비 (노트북마다 한 번)

```bash
brew install ffmpeg uv
uv venv -p 3.12 ~/.venvs/castphoto          # yt-dlp 는 Python 3.9 에서 안 돈다
~/.venvs/castphoto/bin/pip install yt-dlp pillow "opencv-python-headless==4.10.0.84" "numpy<2.3"
#   최신 opencv-headless 는 CascadeClassifier 가 빠져 있다 — 4.10 고정
```

작업 폴더(저장소 밖, 예: `~/tmp/castphoto`)에서 돌린다 — 영상·프레임 캐시(`frames_*/`, `full/`)가 거기 쌓인다.
영상은 1920×1080 을 전제로 한다(`crop.py`·`caps.py` 의 좌표).

## 순서

```bash
PY=~/.venvs/castphoto/bin/python; T=<저장소>/scripts/cast-photo
~/.venvs/castphoto/bin/yt-dlp -f "bv*[height<=1080]" -o "clips/intro1.%(ext)s" "<유튜브 주소>"
#   긴 영상의 일부만: --download-sections "*1770-1975"
$PY $T/sheet.py clips/intro1.mp4 0 500 8 s1a.jpg        # 8초 간격 접촉 시트 — 누가 몇 초에 나오는지 찾는다
$PY $T/caps.py 80,504,628 caps.jpg clips/intro1.mp4     # 그 시각들의 화면 아래(자막)만 모아 본다
VID=clips/intro1.mp4 $PY $T/crop.py '{"george":[40,168]}' crops   # 얼굴 폭 ×2.7 로 600×600, crops_sheet.jpg 로 비교
```

- 얼굴 검출(haar)이 안경 쓴 사람을 놓치거나 배경 얼굴을 잡으면 시각을 바꾸거나 PIL 로 손으로 자른다.
- 고른 사진은 Storage `cast-photos/cast/<member.id>.jpg` 에 올리고 `people.profile_image_url` 에 건다
  (nukko-admin-api 의 `app.storage.upload_image`). 받은 영상은 다 쓰면 지운다.
- `add_dolsing_s2.py` 는 프로그램·기수·출연자를 넣는 스크립트의 본보기다 — 파일 머리 주석을 본다.

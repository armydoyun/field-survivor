"""게임의 글꼴을 만든다: Gaegu Bold에서 게임에 나오는 글자를 모두 잘라, 윤곽을 조금씩 다르게 흔든 석 벌을
assets/fonts/에 둔다. 화면의 글을 바꿔 새 글자가 생겼을 때만 돌린다(빠진 글자는 tests/lettering.test.ts가 잡는다).
빌드는 받아 둔 파일만 쓴다.

  pip install fonttools==4.59.0 brotli==1.1.0
  python3 tools/font.py
"""

import io
import math
import re
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "assets" / "fonts"
SOURCE = "https://raw.githubusercontent.com/google/fonts/main/ofl/gaegu/"

# OFL: 고친 글꼴은 원래 이름을 쓰지 않는다.
FAMILY = "Yeobaek Pen"
FRAMES = 3
# 손글씨는 같은 크기에서 작아 보여 모든 글자를 이만큼 키운다(em을 줄인다).
GROW = 1.1
# 줄의 높이(em). 예전 본문 글꼴의 normal 줄 높이(1.2)와 같아 화면의 자리가 그대로다.
ASCENT, DESCENT = 0.95, 0.25
# 윤곽이 흔들리는 폭과 물결의 길이(원본의 1000분의 1 em). 글이 작을수록 px로는 덜 움직인다.
AMP, WAVE = 16, 420
# 흔든 좌표를 이 눈금에 맞춘다. 자잘한 차이가 없어져 압축이 잘 된다(26px 글에서 0.1px).
GRID = 4


def characters():
    """게임에 나올 수 있는 글자: src의 글(주석은 뺀다)과 ASCII. tests/lettering.test.ts와 같은 방법이다."""
    found = {chr(code) for code in range(0x20, 0x7F)} - {"`"}
    for path in (ROOT / "src").rglob("*"):
        if path.suffix not in (".ts", ".html", ".css"):
            continue
        text = path.read_text(encoding="utf-8")
        text = re.sub(r"/\*.*?\*/|<!--.*?-->", "", text, flags=re.S)
        text = re.sub(r"(^|\s)//.*", r"\1", text)
        found |= {letter for letter in text if letter > "\x7f"}
    return "".join(sorted(found))


def polygon(pen, points):
    pen.moveTo(points[0])
    for point in points[1:]:
        pen.lineTo(point)
    pen.closePath()


def circle(pen, x, y, radius, hole=False):
    """2차 곡선 여덟 개로 그린 원. 구멍은 반대로 돈다."""
    turn = 1 if hole else -1
    out = radius / math.cos(math.pi / 8)
    at = lambda step, reach: (
        round(x + reach * math.cos(turn * step * math.pi / 8)),
        round(y + reach * math.sin(turn * step * math.pi / 8)),
    )
    pen.moveTo(at(0, radius))
    for index in range(8):
        pen.qCurveTo(at(index * 2 + 1, out), at(index * 2 + 2, radius))
    pen.closePath()


# Gaegu에 없는 기호: (폭, 그리는 법). 좌표는 원본의 1000분의 1 em.
def drawn(font):
    glyphs = font.getGlyphSet()
    names = font.getBestCmap()

    def middot(pen):
        glyphs[names[ord(".")]].draw(TransformPen(pen, (1, 0, 0, 1, 0, 230)))

    def ring(pen):
        circle(pen, 280, 300, 210)
        circle(pen, 280, 300, 140, hole=True)

    def degree(pen):
        circle(pen, 160, 540, 120)
        circle(pen, 160, 540, 58, hole=True)

    def arrow(pen):
        polygon(pen, [(60, 270), (60, 345), (440, 345), (370, 450), (440, 490), (620, 305),
                      (440, 130), (370, 170), (440, 270)])

    def open_mark(pen):
        polygon(pen, [(130, 250), (130, 690), (330, 690), (330, 615), (210, 615), (210, 250)])

    def close_mark(pen):
        polygon(pen, [(40, -20), (40, 55), (160, 55), (160, 420), (240, 420), (240, -20)])

    return {
        "·": (glyphs[names[ord(".")]].width, middot),
        "●": (560, lambda pen: circle(pen, 280, 300, 210)),
        "○": (560, ring),
        "°": (320, degree),
        "→": (680, arrow),
        "「": (370, open_mark),
        "」": (370, close_mark),
    }


def add_glyph(font, letter, width, draw):
    pen = TTGlyphPen(None)
    draw(pen)
    name = f"uni{ord(letter):04X}"
    font.setGlyphOrder(font.getGlyphOrder() + [name])
    font["glyf"].glyphs[name] = pen.glyph()
    font["glyf"].glyphOrder = font.getGlyphOrder()
    font["hmtx"][name] = (width, 0)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[ord(letter)] = name


def even_digits(font):
    """숫자의 폭을 같게 해, 흐르는 시각과 골드가 좌우로 떨지 않게 한다."""
    names = [font.getBestCmap()[ord(digit)] for digit in "0123456789"]
    metrics, glyf = font["hmtx"], font["glyf"]
    widest = max(metrics[name][0] for name in names)
    for name in names:
        width, bearing = metrics[name]
        shift = (widest - width) // 2
        glyph = glyf[name]
        glyph.coordinates.translate((shift, 0))
        metrics[name] = (widest, bearing + shift)


def shake(font, frame):
    """윤곽을 물결로 흔든다. 획의 양쪽이 함께 움직여 굵기는 그대로고, 폭(advance)은 건드리지 않는다."""
    glyf = font["glyf"]
    wave = 2 * math.pi / WAVE
    for code, name in sorted(font.getBestCmap().items()):
        glyph = glyf[name]
        if glyph.isComposite() or glyph.numberOfContours <= 0:
            continue
        # 글자마다 물결이 달라 한 줄이 같은 쪽으로 쏠리지 않는다.
        phase = frame * 2 * math.pi / FRAMES + code * 0.7
        points = glyph.coordinates
        for index, (x, y) in enumerate(points):
            points[index] = (
                round((x + AMP * math.sin(y * wave + phase)) / GRID) * GRID,
                round((y + AMP * math.sin(x * wave + phase + 1.7)) / GRID) * GRID,
            )
        glyph.recalcBounds(glyf)
        width, _ = font["hmtx"][name]
        font["hmtx"][name] = (width, glyph.xMin)


def rename(font, family):
    table = font["name"]
    kept = [record for record in table.names if record.nameID in (0, 13)]
    table.names = kept
    for name_id, value in ((1, family), (2, "Bold"), (4, family), (6, family.replace(" ", ""))):
        table.setName(value, name_id, 3, 1, 0x409)


def resize(font):
    em = round(font["head"].unitsPerEm / GROW)
    font["head"].unitsPerEm = em
    ascent, descent = round(ASCENT * em), round(DESCENT * em)
    head, os2 = font["hhea"], font["OS/2"]
    head.ascent, head.descent, head.lineGap = ascent, -descent, 0
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = ascent, -descent, 0
    os2.usWinAscent, os2.usWinDescent = ascent, descent


def cut(source, text):
    options = subset.Options()
    options.hinting = False
    options.layout_features = []
    options.name_IDs = [0, 13]
    font = TTFont(io.BytesIO(source))
    cutter = subset.Subsetter(options)
    cutter.populate(text=text + ".")
    cutter.subset(font)
    return font


def get(name):
    with urllib.request.urlopen(SOURCE + name) as answer:
        return answer.read()


def main():
    text = characters()
    source = get("Gaegu-Bold.ttf")
    for frame in range(FRAMES):
        font = cut(source, text)
        for letter, (width, draw) in drawn(font).items():
            if letter in text:
                add_glyph(font, letter, width, draw)
        even_digits(font)
        shake(font, frame)
        resize(font)
        rename(font, f"{FAMILY} {frame}")
        missing = [letter for letter in text if ord(letter) not in font.getBestCmap()]
        if missing:
            raise SystemExit(f"글꼴에 없는 글자: {missing}. drawn()에 더한다.")
        font.flavor = "woff2"
        path = FOLDER / f"yeobaek-pen-{frame}.woff2"
        font.save(path)
        print(f"{path.name} {len(text)}자 {path.stat().st_size / 1024:.1f}KB")
    (FOLDER / "OFL.txt").write_bytes(get("OFL.txt"))


main()

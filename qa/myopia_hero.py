"""근시억제렌즈 카드 대표 이미지 — 스텔리스트 H.A.L.T. 도해(카탈로그 수치 그대로).

카탈로그(IMG_8633): 중심부 단초점 약 9mm, 근시억제존 약 57.1mm, 마이크로렌즈 1,021개, 11개 링.
"""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 2  # 2배로 그린 뒤 줄여서 테두리를 부드럽게
W, H = 1600, 1200
w, h = W * S, H * S

FONT = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'


def f(size, *args, **kw):
    return ImageFont.truetype(FONT, int(size * S))


# ---------- 배경 ----------
bg = Image.new('RGB', (w, h), '#071216')
d = ImageDraw.Draw(bg)
top = (13, 34, 40)
bottom = (5, 14, 17)
for y in range(h):
    t = y / h
    d.line([(0, y), (w, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))

# 렌즈 뒤 은은한 빛
glow = Image.new('RGB', (w, h), '#000000')
gd = ImageDraw.Draw(glow)
cx, cy, R = 1120, 1120, 780
gd.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(18, 74, 74))
glow = glow.filter(ImageFilter.GaussianBlur(160 * S))
bg = Image.blend(bg, Image.blend(bg, glow, 0.85), 0.55)

layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
d = ImageDraw.Draw(layer)

# ---------- 렌즈 ----------
cx, cy = 1120, 1130
zone_r = 700            # 근시억제존 반지름 (57.1mm)
center_r = 130          # 중심부 단초점 영역 (9mm)

# 렌즈 유리
d.ellipse([cx - 760, cy - 760, cx + 760, cy + 760], fill=(255, 255, 255, 12),
          outline=(214, 238, 255, 120), width=int(2.4 * S))
d.ellipse([cx - 740, cy - 740, cx + 740, cy + 740], fill=None,
          outline=(214, 238, 255, 40), width=int(1.2 * S))

# 11개 링
rings = 11
for i in range(rings):
    r = center_r + 45 * S / 2 + i * (zone_r - center_r - 30) / (rings - 1)
    n = max(18, int(2 * math.pi * r / (26 * S)))
    for k in range(n):
        a = 2 * math.pi * k / n + i * 0.18
        x = cx + r * math.cos(a)
        y = cy + r * math.sin(a)
        rr = 6.4 * S
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(127, 216, 189, 205),
                  outline=(200, 245, 228, 90), width=int(0.6 * S))

# 중심부 단초점 영역
d.ellipse([cx - center_r, cy - center_r, cx + center_r, cy + center_r],
          fill=(214, 238, 255, 60), outline=(255, 255, 255, 220), width=int(2.2 * S))

# 근시억제존 경계
d.ellipse([cx - zone_r, cy - zone_r, cx + zone_r, cy + zone_r],
          outline=(127, 216, 189, 90), width=int(1.4 * S))

# ---------- 치수 표시 ----------
annot = (234, 246, 255, 235)
# 근시억제존 지름
y0 = cy - zone_r - 54 * S
d.line([(cx - zone_r, y0), (cx + zone_r, y0)], fill=annot, width=int(1.6 * S))
for sx in (-1, 1):
    d.line([(cx + sx * zone_r, y0 - 12 * S), (cx + sx * zone_r, y0 + 12 * S)], fill=annot, width=int(1.6 * S))
label = '근시억제존 약 57.1mm · 11개 링'
fb = f(24)
tw = d.textlength(label, font=fb)
d.rounded_rectangle([cx - tw / 2 - 24 * S, y0 - 62 * S, cx + tw / 2 + 24 * S, y0 - 14 * S], radius=10 * S, fill=(7, 20, 24, 200))
d.text((cx - tw / 2, y0 - 53 * S), label, font=fb, fill=annot)

# 중심부 단초점 지름 — 원 안쪽에 작게 표시(카드 하단 제목과 겹치지 않도록)
y1 = cy + center_r + 26 * S
d.line([(cx - center_r * 0.62, y1), (cx + center_r * 0.62, y1)], fill=(255, 255, 255, 225), width=int(1.5 * S))
for sx in (-1, 1):
    d.line([(cx + sx * center_r * 0.62, y1 - 9 * S), (cx + sx * center_r * 0.62, y1 + 9 * S)], fill=(255, 255, 255, 225), width=int(1.5 * S))
label2 = '중심 9mm'
fb2 = f(20)
tw2 = d.textlength(label2, font=fb2)
d.rounded_rectangle([cx - tw2 / 2 - 14 * S, y1 + 16 * S, cx + tw2 / 2 + 14 * S, y1 + 56 * S], radius=8 * S, fill=(7, 20, 24, 170))
d.text((cx - tw2 / 2, y1 + 22 * S), label2, font=fb2, fill=(255, 255, 255, 230))

# ---------- 오른쪽 글 ----------
tx = 1960
d.text((tx, 300 * S), 'H.A.L.T.', font=f(112), fill=(255, 255, 255, 245), stroke_width=int(1.2 * S), stroke_fill=(255, 255, 255, 245))
d.text((tx + 4 * S, 452 * S), 'Highly Aspherical Lens Target', font=f(23), fill=(160, 200, 205, 220))
d.line([(tx, 508 * S), (tx + 96 * S, 508 * S)], fill=(127, 216, 189, 230), width=int(3 * S))
d.text((tx, 540 * S), '바리락스 스텔리스트', font=f(40), fill=(200, 242, 228, 240))

bullets = [
    '고도화 비구면 마이크로렌즈 1,021개',
    '11개 링으로 구성된 근시억제존',
    '망막 앞 자극 신호 · 안축장 성장 억제',
]
by = 690 * S
for b in bullets:
    d.ellipse([tx, by + 9 * S, tx + 9 * S * 2 * 0.5 + 4 * S, by + 9 * S + 9 * S], fill=(127, 216, 189, 220))
    d.text((tx + 26 * S, by - 2 * S), b, font=f(22), fill=(206, 224, 228, 215))
    by += 62 * S

d.text((tx, 940 * S), '중심 9mm는 단초점으로 선명하게', font=f(20), fill=(150, 178, 184, 200))
d.text((tx, 994 * S), '주변 11개 링이 탈초점 신호를 만듭니다', font=f(20), fill=(150, 178, 184, 200))

out = Image.alpha_composite(bg.convert('RGBA'), layer).convert('RGB')
out = out.resize((W, H), Image.LANCZOS)
out.save('/workspace/projects/eyerecipe-consult/public/images/myopia-halt-hero.jpg', quality=92, optimize=True)
print('saved')

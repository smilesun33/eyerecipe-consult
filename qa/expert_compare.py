"""모눈종이 구면 vs 개인맞춤 비교 이미지 (상담용 1장)."""
from PIL import Image, ImageDraw, ImageFont

FONT = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
BOLD = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'

CROP = (880, 122, 1680, 922)  # 렌즈 원 (중심 1280,522 · 반지름 376) + 여백
a = Image.open('/workspace/tmp/erec/grid-150.png').convert('RGB').crop(CROP)
b = Image.open('/workspace/tmp/erec/grid-174.png').convert('RGB').crop(CROP)

W, H = a.size
PAD, GAP, TOP, BOT = 28, 24, 78, 92
canvas = Image.new('RGB', (W * 2 + GAP + PAD * 2, H + TOP + BOT), '#f3f5f9')
canvas.paste(a, (PAD, TOP))
canvas.paste(b, (PAD + W + GAP, TOP))
d = ImageDraw.Draw(canvas)

f_title = ImageFont.truetype(FONT, 34)
f_body = ImageFont.truetype(FONT, 25)
f_small = ImageFont.truetype(FONT, 21)

d.text((PAD, 22), '아이레시피 전문가 모드 — 모눈종이로 본 설계 차이 (Sph −4.50)', font=f_title, fill='#16233b')
d.text((PAD, TOP + H + 14), '1.50 / 구면', font=f_body, fill='#b23a2c')
d.text((PAD + W + GAP, TOP + H + 14), '1.74 / 개인맞춤', font=f_body, fill='#176b3a')
d.text((PAD, TOP + H + 48), '선명 시야 45% · 가장자리 두께 7.6mm · 주변 왜곡 매우 많음', font=f_small, fill='#42506b')
d.text((PAD + W + GAP, TOP + H + 48), '선명 시야 93% · 가장자리 두께 4.5mm · 주변 왜곡 거의 없음', font=f_small, fill='#42506b')

# 가운데 구분선
x = PAD + W + GAP // 2
d.line([(x, TOP), (x, TOP + H)], fill='#c9d3e2', width=2)

canvas.save('/workspace/downloads/eyerecipe-expert-grid-compare.png')
print(canvas.size)

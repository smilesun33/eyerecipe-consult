"""최종 검증 — 세 보기 캡처(합성), 콘솔 오류 0, 가로 넘침 0, 탭 왕복 후 재렌더 확인."""
import asyncio
from PIL import Image, ImageDraw, ImageFont

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
errs = []
SHOTS = []


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1400, 'height': 1000}, device_scale_factor=2)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        page.on('requestfailed', lambda r: errs.append(f'requestfailed: {r.url}'))

        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(1000)
        await page.get_by_role('tab', name='두께').first.click()
        await page.wait_for_timeout(2600)
        stage = page.locator('[data-view]').first

        # 재구성 비용
        timing = await page.evaluate(
            """async () => {
              const e = window.__lens3d;
              if (!e) return -1;
              const t0 = performance.now();
              for (let i = 0; i < 5; i++) { e.build(e.sideL, {...e.specs.L, sph: -3 - i * 0.25}); e.build(e.sideR, {...e.specs.R}); }
              return (performance.now() - t0) / 5;
            }"""
        )
        print('rebuild ms (both lenses):', round(timing, 1))

        await stage.screenshot(path='/workspace/downloads/f3-front.png')
        SHOTS.append(('정면  ·  두 렌즈를 정면에서 비교', '/workspace/downloads/f3-front.png'))

        await page.get_by_role('button', name='입체(회전)').first.click()
        await page.wait_for_timeout(1700)
        await stage.screenshot(path='/workspace/downloads/f3-tilt.png')
        SHOTS.append(('입체(회전)  ·  드래그로 360° 회전, 더블탭 복귀', '/workspace/downloads/f3-tilt.png'))

        await page.get_by_role('button', name='단면 비교').first.click()
        await page.wait_for_timeout(1700)
        await stage.screenshot(path='/workspace/downloads/f3-section.png')
        SHOTS.append(('단면 비교  ·  기준 대비 몇 % 얇은지 배지로 표시', '/workspace/downloads/f3-section.png'))

        # 탭 왕복 후에도 그려지는지
        await page.get_by_role('button', name='정면', exact=True).first.click()
        await page.wait_for_timeout(800)
        for _ in range(3):
            await page.get_by_role('button', name='가격표').first.click()
            await page.wait_for_timeout(500)
            await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
            await page.wait_for_timeout(700)
            await page.get_by_role('tab', name='두께').first.click()
            await page.wait_for_timeout(1200)
        await page.wait_for_timeout(800)
        px = await page.evaluate(
            """() => {
              const cv = document.querySelector('[data-view] canvas');
              const gl = cv.getContext('webgl2') || cv.getContext('webgl');
              return {lost: gl ? gl.isContextLost() : 'no-ctx', w: cv.width, h: cv.height};
            }"""
        )
        print('after tab round-trip:', px)
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/f3-after.png')

        over = await page.evaluate(
            """() => {
              const de = document.documentElement;
              const bad = [];
              document.querySelectorAll('body *').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && (r.right > de.clientWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed') bad.push(el.tagName + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
              });
              return {client: de.clientWidth, scroll: de.scrollWidth, bad: bad.slice(0, 8)};
            }"""
        )
        print('overflow:', over)
        print('ERRORS:', errs)
        await b.close()

    # 합성 이미지
    ims = [Image.open(p).convert('RGB') for _, p in SHOTS]
    scale = 0.72
    w = int(ims[0].width * scale)
    h = int(ims[0].height * scale)
    pad = 34
    head = 96
    KR = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
    KR_B = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.ttf'
    import os
    bold = KR_B if os.path.exists(KR_B) else KR
    font = ImageFont.truetype(bold, 25)
    font2 = ImageFont.truetype(KR, 20)
    font3 = ImageFont.truetype(bold, 38)
    sheet = Image.new('RGB', (w + pad * 2, head + len(ims) * (h + 46) + pad), (12, 15, 19))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 26), '아이레시피 3D 유리 렌즈 두께 시뮬레이터', font=font3, fill=(255, 255, 255))
    d.text((pad, 70), 'LENS THICKNESS SIMULATOR  ·  굴절률·설계·도수로 계산한 실제 곡률의 3D 유리 렌즈', font=font2, fill=(150, 165, 180))
    y = head
    for i, (cap, path) in enumerate(SHOTS):
        img = Image.open(path).convert('RGB').resize((w, h))
        sheet.paste(img, (pad, y))
        d.text((pad + 4, y + h + 10), cap, font=font, fill=(210, 225, 240))
        y += h + 46
    sheet.save('/workspace/downloads/eyerecipe-thickness-3d.png')
    print('saved composite', sheet.size)


asyncio.run(main())

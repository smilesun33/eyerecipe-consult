"""드래그·더블탭·스와이프 충돌·슬라이더 극단값 확인 (터치 기기 흉내)."""
import asyncio
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/?lensdebug=1#/guide/surface'
errs = []

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1024, 'height': 768}, device_scale_factor=2, has_touch=True, is_mobile=True)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        page.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_timeout(800)
        await page.get_by_role('tab', name='두께').first.click()
        await page.wait_for_timeout(2200)

        st = await page.locator('[data-view]').first.bounding_box()
        cx, cy = st['x'] + st['width'] / 2, st['y'] + st['height'] / 2
        hash0 = await page.evaluate("() => location.hash")

        # 1) 스와이프(왼쪽으로 220px) — 탭이 넘어가면 안 됩니다
        await page.touchscreen.tap(cx, cy) if False else None
        await page.mouse.move(cx + 150, cy)
        await page.mouse.down()
        for i in range(12):
            await page.mouse.move(cx + 150 - i * 20, cy + 2)
            await page.wait_for_timeout(16)
        await page.mouse.up()
        await page.wait_for_timeout(600)
        print('hash after horizontal drag:', await page.evaluate("() => location.hash"), '(start', hash0, ')')
        rot = await page.evaluate("() => [window.__lens3d.cur.yaw, window.__lens3d.cur.pitch]")
        print('angles after drag:', rot)
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/int-drag.png')

        # 2) 세로 드래그도 화면 스크롤 대신 회전이어야 합니다
        await page.mouse.move(cx, cy)
        await page.mouse.down()
        for i in range(10):
            await page.mouse.move(cx, cy + i * 12)
            await page.wait_for_timeout(16)
        await page.mouse.up()
        await page.wait_for_timeout(400)
        print('angles after vertical drag:', await page.evaluate("() => [window.__lens3d.cur.yaw, window.__lens3d.cur.pitch]"))
        print('scrollY:', await page.evaluate("() => window.scrollY"))

        # 3) 더블탭 → 기준 각도
        await page.mouse.click(cx, cy)
        await page.wait_for_timeout(90)
        await page.mouse.click(cx, cy)
        await page.wait_for_timeout(900)
        print('angles after double tap:', await page.evaluate("() => [window.__lens3d.cur.yaw, window.__lens3d.cur.pitch]"))

        # 4) 왼쪽 렌즈를 1.74 · 양면으로, 도수를 +6.00 으로
        left_card = page.locator('.sim-shell-dep .grid.px-2 > div').first
        await left_card.get_by_role('button', name='1.74').click()
        await left_card.get_by_role('button', name='양면').click()
        await page.locator('input[aria-label="SPH"]').fill('6')
        await page.locator('input[aria-label="SPH"]').dispatch_event('input')
        await page.wait_for_timeout(900)
        txt = await page.locator('.sim-shell-dep').first.inner_text()
        print('plus lens text has:', [k for k in ['중심', '+6.00', '1.74', '양면'] if k in txt])
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/int-plus.png')
        await page.get_by_role('button', name='단면 비교').first.click()
        await page.wait_for_timeout(1200)
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/int-plus-section.png')
        await page.get_by_role('button', name='입체(회전)').first.click()
        await page.wait_for_timeout(1200)
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/int-plus-tilt.png')

        print('ERRORS:', errs)
        await b.close()

asyncio.run(main())

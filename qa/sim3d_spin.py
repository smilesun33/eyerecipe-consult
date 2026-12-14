"""360도 회전·뒷면 확인."""
import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1180, 'height': 900}, device_scale_factor=2)
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: errs.append(f'{m.type}: {m.text}'))
        await page.goto('http://127.0.0.1:8099/eyerecipe-consult/?lensdebug=1#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(700)
        await page.get_by_role('tab', name='두께').first.click()
        await page.wait_for_timeout(2400)
        st = await page.locator('[data-view]').first.bounding_box()
        cx, cy = st['x'] + st['width'] * 0.3, st['y'] + st['height'] / 2
        # 오른쪽으로 크게 드래그 (뒷면까지)
        await page.mouse.move(cx, cy)
        await page.mouse.down()
        for i in range(30):
            await page.mouse.move(cx + i * 18, cy)
            await page.wait_for_timeout(8)
        await page.mouse.up()
        await page.wait_for_timeout(900)
        print('yaw:', await page.evaluate("() => window.__lens3d.cur.yaw"))
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/spin-1.png')
        for i in range(30):
            pass
        # 한 번 더
        await page.mouse.move(cx, cy)
        await page.mouse.down()
        for i in range(30):
            await page.mouse.move(cx + i * 18, cy)
            await page.wait_for_timeout(8)
        await page.mouse.up()
        await page.wait_for_timeout(900)
        print('yaw2:', await page.evaluate("() => window.__lens3d.cur.yaw"))
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/spin-2.png')
        print('ERRORS:', errs)
        await b.close()
asyncio.run(main())

import asyncio
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
SIZES = [('ipad', 1024, 768, 2), ('phone', 390, 844, 3), ('wide', 1400, 900, 1)]

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, w, h, dpr in SIZES:
            page = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
            page.on('pageerror', lambda e: errs.append(f'{name} pageerror: {e}'))
            page.on('console', lambda m: errs.append(f'{name} console {m.type}: {m.text}') if m.type == 'error' else None)
            await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
            await page.wait_for_timeout(900)
            await page.get_by_role('tab', name='두께').first.click()
            await page.wait_for_timeout(2200)
            stage = page.locator('[data-view]').first
            await stage.screenshot(path=f'/workspace/downloads/resp-{name}-front.png')
            await page.get_by_role('button', name='단면 비교').first.click()
            await page.wait_for_timeout(1500)
            await stage.screenshot(path=f'/workspace/downloads/resp-{name}-section.png')
            await page.get_by_role('button', name='입체(회전)').first.click()
            await page.wait_for_timeout(1500)
            await stage.screenshot(path=f'/workspace/downloads/resp-{name}-tilt.png')
            over = await page.evaluate("() => ({c: document.documentElement.clientWidth, s: document.documentElement.scrollWidth})")
            box = await page.locator('.sim-shell-dep').first.bounding_box()
            print(name, 'overflow', over, 'card', {k: round(v) for k, v in box.items()})
            await page.close()
        await b.close()
    print('ERRORS:', errs)

asyncio.run(main())

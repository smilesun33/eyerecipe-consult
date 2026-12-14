"""배포본 확인."""
import asyncio
from playwright.async_api import async_playwright

LIVE = 'https://smilesun33.github.io/eyerecipe-consult/?v=3d1#/guide/surface'
errs = []

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1180, 'height': 900}, device_scale_factor=2)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        page.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('requestfailed', lambda r: errs.append(f'requestfailed: {r.url}'))
        await page.goto(LIVE, wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.get_by_role('tab', name='두께').first.click()
        await page.wait_for_timeout(3000)
        print('canvas:', await page.locator('[data-view] canvas').count(), 'svg:', await page.locator('[data-view] svg').count())
        info = await page.evaluate("""() => {
          const cv = document.querySelector('[data-view] canvas');
          const gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl'));
          return gl ? {ok: true, lost: gl.isContextLost()} : {ok: false};
        }""")
        print('webgl:', info)
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/live-3d-front.png')
        await page.get_by_role('button', name='입체(회전)').first.click()
        await page.wait_for_timeout(1800)
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/live-3d-tilt.png')
        await page.get_by_role('button', name='단면 비교').first.click()
        await page.wait_for_timeout(1800)
        await page.locator('[data-view]').first.screenshot(path='/workspace/downloads/live-3d-section.png')
        await page.locator('.sim-shell-dep').first.screenshot(path='/workspace/downloads/live-3d-card.png')
        print('ERRORS:', errs)
        await b.close()
asyncio.run(main())

import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1180, 'height': 900}, device_scale_factor=2)
        # 3D 청크 요청을 막아 WebGL 폴백을 확인합니다
        await page.route('**/assets/lensScene-*.js', lambda route: asyncio.ensure_future(route.abort()))
        errs = []
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await page.goto('http://127.0.0.1:8099/eyerecipe-consult/#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(800)
        await page.get_by_role('tab', name='두께').first.click()
        await page.wait_for_timeout(1800)
        print('svg count:', await page.locator('[data-view] svg').count())
        stage = page.locator('[data-view]').first
        await stage.screenshot(path='/workspace/downloads/fb-front.png')
        await page.get_by_role('button', name='단면 비교').first.click()
        await page.wait_for_timeout(800)
        await stage.screenshot(path='/workspace/downloads/fb-section.png')
        print('pageerror:', errs)
        await b.close()
asyncio.run(main())

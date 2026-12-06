"""모바일(390px) 레이아웃과 전체 가이드 콘솔 오류 점검."""
import asyncio

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
OUT = 'qa/out'

GUIDES = ['photochromic', 'surface', 'progressive', 'blue', 'drive', 'polar', 'office', 'night', 'myopia']


async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(2200)
        await page.locator('.media-stage').first.screenshot(path=f'{OUT}/m-photo.png')
        await page.get_by_role('button', name='야외').first.click()
        await page.wait_for_timeout(1400)
        await page.locator('.media-stage').first.screenshot(path=f'{OUT}/m-photo-out.png')

        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(2000)
        await page.get_by_role('tab', name='눈 크기').first.click()
        await page.wait_for_timeout(1800)
        await page.screenshot(path=f'{OUT}/m-surface-eye.png')

        # 전체 가이드 오류 점검
        for g in GUIDES:
            await page.goto(BASE + f'#/guide/{g}', wait_until='networkidle')
            await page.wait_for_timeout(900)
        print('errors', errors)
        await b.close()


asyncio.run(main())

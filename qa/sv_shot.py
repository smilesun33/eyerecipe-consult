"""표면 설계(양면비구면) 가이드 — 주변부 왜곡 / 격자 왜곡 / 눈 크기 화면 확인."""
import asyncio

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
OUT = 'qa/out'


async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(2500)

        stage = page.locator('.media-stage').first
        await stage.screenshot(path=f'{OUT}/sv-edge.png')

        await page.get_by_role('tab', name='격자 왜곡').first.click()
        await page.wait_for_timeout(1600)
        await page.locator('.media-stage').first.screenshot(path=f'{OUT}/sv-grid.png')

        await page.get_by_role('tab', name='눈 크기').first.click()
        await page.wait_for_timeout(1800)
        await page.screenshot(path=f'{OUT}/sv-eye.png')

        await page.get_by_role('tab', name='3단 비교').first.click()
        await page.wait_for_timeout(1600)
        await page.screenshot(path=f'{OUT}/sv-triple.png', full_page=False)

        # 전체 페이지(컨트롤 포함) 모습
        await page.get_by_role('tab', name='눈 크기').first.click()
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{OUT}/sv-eye-page.png')

        print('errors', errors)
        await b.close()


asyncio.run(main())

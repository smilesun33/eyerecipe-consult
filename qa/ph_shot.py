"""변색 가이드 — 실내/야외/컬러 전환과 렌즈 테 경계를 확인합니다."""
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
        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(2200)
        stage = page.locator('.media-stage').first
        box = await stage.bounding_box()
        print('stage', box)

        await page.get_by_role('button', name='실내').first.click()
        await page.wait_for_timeout(1500)
        await stage.screenshot(path=f'{OUT}/ph-indoor.png')

        await page.get_by_role('button', name='야외').first.click()
        await page.wait_for_timeout(1500)
        await stage.screenshot(path=f'{OUT}/ph-out-gray.png')

        # 브라운
        await page.get_by_role('button', name='브라운 렌즈').first.click()
        await page.wait_for_timeout(900)
        await stage.screenshot(path=f'{OUT}/ph-out-brown.png')

        # 렌즈 확대 (2배 크롭)
        cx = box['x'] + box['width'] * 0.5
        cy = box['y'] + box['height'] * 0.42
        w = box['width'] * 0.42
        h = box['height'] * 0.34
        await page.screenshot(path=f'{OUT}/ph-zoom-brown.png', clip={'x': cx - w / 2, 'y': cy - h / 2, 'width': w, 'height': h})
        await page.get_by_role('button', name='실내').first.click()
        await page.wait_for_timeout(1400)
        await page.screenshot(path=f'{OUT}/ph-zoom-indoor.png', clip={'x': cx - w / 2, 'y': cy - h / 2, 'width': w, 'height': h})
        print('errors', errors)
        await b.close()


asyncio.run(main())

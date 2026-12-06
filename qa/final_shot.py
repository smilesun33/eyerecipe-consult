"""최종 검증용 스크린샷 — docs/screenshots 에 저장합니다."""
import asyncio
import os

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
OUT = 'docs/screenshots'
os.makedirs(OUT, exist_ok=True)


async def shot_stage(page, path, clip_scale=1.0):
    stage = page.locator('.media-stage').first
    await stage.screenshot(path=path)


async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()

        # --- 태블릿 가로 ---
        page = await b.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(2400)
        stage = page.locator('.media-stage').first
        await page.get_by_role('button', name='실내').first.click()
        await page.wait_for_timeout(1500)
        await stage.screenshot(path=f'{OUT}/92-photo-indoor.jpg', type='jpeg', quality=92)

        await page.get_by_role('button', name='야외').first.click()
        await page.wait_for_timeout(1600)
        await stage.screenshot(path=f'{OUT}/93-photo-outdoor-gray.jpg', type='jpeg', quality=92)

        await page.get_by_role('button', name='브라운 렌즈').first.click()
        await page.wait_for_timeout(1000)
        await stage.screenshot(path=f'{OUT}/94-photo-outdoor-brown.jpg', type='jpeg', quality=92)

        await page.screenshot(path=f'{OUT}/95-photo-page.jpg', type='jpeg', quality=90)

        # --- 표면 설계 ---
        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(2400)
        await page.locator('.media-stage').first.screenshot(path=f'{OUT}/96-surface-edge.jpg', type='jpeg', quality=92)
        await page.get_by_role('tab', name='격자 왜곡').first.click()
        await page.wait_for_timeout(1800)
        await page.locator('.media-stage').first.screenshot(path=f'{OUT}/97-surface-grid.jpg', type='jpeg', quality=92)
        await page.get_by_role('tab', name='눈 크기').first.click()
        await page.wait_for_timeout(2000)
        await page.screenshot(path=f'{OUT}/98-surface-eye.jpg', type='jpeg', quality=90)
        await page.get_by_role('tab', name='3단 비교').first.click()
        await page.wait_for_timeout(1600)
        await page.screenshot(path=f'{OUT}/99-surface-triple.jpg', type='jpeg', quality=90)
        await page.close()

        # --- 태블릿 세로 ---
        page = await b.new_page(viewport={'width': 768, 'height': 1024}, device_scale_factor=2)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(2400)
        await page.screenshot(path=f'{OUT}/100-photo-portrait.jpg', type='jpeg', quality=90)
        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(2200)
        await page.get_by_role('tab', name='눈 크기').first.click()
        await page.wait_for_timeout(2000)
        await page.screenshot(path=f'{OUT}/101-surface-eye-portrait.jpg', type='jpeg', quality=90)
        await page.close()
        print('errors', errors)
        await b.close()


asyncio.run(main())

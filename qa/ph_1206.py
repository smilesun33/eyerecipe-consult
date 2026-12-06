"""변색렌즈 안경 모습 QA — 실내/야외 전환 정렬, 렌즈 착색 경계 확대 확인."""
import asyncio

from PIL import Image
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'


async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=3)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(1500)

        stage = page.locator('.media-stage').first
        box = await stage.bounding_box()
        print('stage', box)

        async def shot(name):
            await page.wait_for_timeout(1300)
            await stage.screenshot(path=f'qa/out/ph-{name}.png')
            im = Image.open(f'qa/out/ph-{name}.png')
            W, H = im.size
            # 두 렌즈 주변만 크롭해서 4배로
            x0, x1 = int(W * 0.32), int(W * 0.70)
            y0, y1 = int(H * 0.30), int(H * 0.55)
            im.crop((x0, y0, x1, y1)).resize((int((x1 - x0) * 1.6), int((y1 - y0) * 1.6)), Image.LANCZOS).save(
                f'qa/out/ph-{name}-zoom.png')
            print('saved', name, im.size)

        await page.get_by_role('button', name='실내', exact=True).click()
        await shot('indoor')
        await page.get_by_role('button', name='야외', exact=True).click()
        await shot('out-gray')
        await page.get_by_role('button', name='브라운 렌즈').click()
        await shot('out-brown')
        # 전체 화면(레퍼런스)
        await page.screenshot(path='qa/out/ph-page-ipad.png', full_page=True)

        print('console errors:', errors)
        await b.close()


asyncio.run(main())

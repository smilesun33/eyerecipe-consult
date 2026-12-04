import asyncio, sys, os
from playwright.async_api import async_playwright

BASE = os.environ.get('SHOT_BASE', 'http://127.0.0.1:4173/eyerecipe-consult/')
OUT = os.environ.get('SHOT_OUT', 'qa')

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1440, 'height': 960}, device_scale_factor=2)
        errors = []
        page.on('console', lambda m: errors.append(m.text) if m.type in ('error',) else None)
        page.on('pageerror', lambda e: errors.append(str(e)))

        shots = [
            ('home', '#/', 1),
            ('consult', '#/consult', 1),
            ('guides', '#/guides', 1),
            ('guide-night', '#/guide/night', 1),
            ('guide-drive', '#/guide/drive', 1),
            ('guide-photo', '#/guide/photochromic', 1),
            ('guide-surface', '#/guide/surface', 1),
            ('guide-progress', '#/guide/progressive', 1),
            ('guide-office', '#/guide/office', 1),
            ('guide-blue', '#/guide/blue', 1),
            ('prices', '#/prices', 1),
            ('markings', '#/markings', 1),
        ]
        for name, path, wait in shots:
            await page.goto(BASE + path)
            await page.wait_for_timeout(1400)
            await page.screenshot(path=f'{OUT}/{name}.png', full_page=False)
            print('shot', name)

        # mobile
        m = await browser.new_page(viewport={'width': 420, 'height': 900}, device_scale_factor=2)
        m.on('pageerror', lambda e: errors.append(str(e)))
        for name, path in [('m-home', '#/'), ('m-guide-night', '#/guide/night'), ('m-prices', '#/prices'), ('m-consult', '#/consult')]:
            await m.goto(BASE + path)
            await m.wait_for_timeout(1200)
            await m.screenshot(path=f'{OUT}/{name}.png')
            print('shot', name)

        print('ERRORS:', len(errors))
        for e in errors[:20]:
            print(' -', e)
        await browser.close()

asyncio.run(main())

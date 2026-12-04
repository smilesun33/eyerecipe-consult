import asyncio, os
from playwright.async_api import async_playwright

BASE = os.environ.get('SHOT_BASE', 'http://127.0.0.1:4173/eyerecipe-consult/')

async def main():
    os.makedirs('qa4', exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1440, 'height': 960}, device_scale_factor=2)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)

        await pg.goto(BASE + '#/prices?brand=hoya')
        await pg.wait_for_timeout(900)
        await pg.screenshot(path='qa4/prices-hoya.png')

        rows = pg.locator('tbody tr')
        await rows.nth(0).get_by_role('button', name='비교').click()
        await pg.wait_for_timeout(300)
        await rows.nth(4).get_by_role('button', name='비교').click()
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='qa4/prices-quote.png')

        await pg.get_by_label('견적 비교 열기').click()
        await pg.wait_for_timeout(700)
        await pg.screenshot(path='qa4/quote-sheet.png')
        print('sheet open', await pg.locator('#print-area').count())

        await pg.get_by_role('button', name='닫기').click()
        await pg.wait_for_timeout(500)
        print('backdrops after close', await pg.locator('.sheet-backdrop').count())

        await pg.get_by_role('button', name='상담 모드 OFF').click()
        await pg.wait_for_timeout(600)
        await pg.goto(BASE + '#/prices')
        await pg.wait_for_timeout(700)
        await pg.screenshot(path='qa4/prices-customer.png')

        await pg.goto(BASE + '#/consult')
        await pg.wait_for_timeout(900)
        await pg.screenshot(path='qa4/consult.png')

        # settings
        await pg.goto(BASE + '#/prices')
        await pg.wait_for_timeout(500)
        await pg.get_by_label('매장 설정').click()
        await pg.wait_for_timeout(600)
        await pg.screenshot(path='qa4/settings.png')

        print('errors', len(errs))
        for e in errs[:8]:
            print('-', e)
        await b.close()

asyncio.run(main())

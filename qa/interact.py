import asyncio, os
from playwright.async_api import async_playwright

BASE = os.environ.get('SHOT_BASE', 'http://127.0.0.1:4173/eyerecipe-consult/')

async def main():
    os.makedirs('qa3', exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1440, 'height': 960}, device_scale_factor=2)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)

        await pg.goto(BASE + '#/guide/surface')
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='qa3/surface-edge.png')
        await pg.get_by_role('tab', name='눈 크기').click()
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path='qa3/surface-eye.png')
        await pg.get_by_role('tab', name='두께').click()
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='qa3/surface-thick.png')

        # consult flow
        await pg.goto(BASE + '#/consult')
        await pg.wait_for_timeout(800)
        await pg.get_by_role('button', name='다음').click()
        await pg.wait_for_timeout(400)
        await pg.get_by_text('야간운전', exact=True).click()
        await pg.get_by_text('사무·모니터', exact=True).click()
        await pg.screenshot(path='qa3/consult-2.png')
        await pg.get_by_role('button', name='다음').click()
        await pg.wait_for_timeout(300)
        await pg.get_by_text('빛번짐·눈부심', exact=True).click()
        await pg.get_by_text('눈 피로', exact=True).click()
        await pg.get_by_role('button', name='다음').click()
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='qa3/consult-4.png')
        await pg.get_by_role('button', name='추천 보기').click()
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path='qa3/consult-result.png')

        # price filter + quote
        await pg.goto(BASE + '#/prices?brand=hoya')
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='qa3/prices-hoya.png')
        btns = pg.get_by_role('button', name='비교')
        await btns.nth(0).click()
        await btns.nth(2).click()
        await pg.wait_for_timeout(400)
        await pg.screenshot(path='qa3/prices-quote.png')
        await pg.get_by_label('견적 비교 열기').click()
        await pg.wait_for_timeout(600)
        await pg.screenshot(path='qa3/quote-sheet.png')

        # consult mode
        await pg.get_by_label('닫기').first.click()
        await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='상담 모드 OFF').click()
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='qa3/prices-customer.png')

        # mobile guide
        m = await b.new_page(viewport={'width': 420, 'height': 900}, device_scale_factor=2)
        await m.goto(BASE + '#/guide/surface')
        await m.wait_for_timeout(1500)
        await m.screenshot(path='qa3/m-surface.png', full_page=False)
        await m.goto(BASE + '#/guides')
        await m.wait_for_timeout(800)
        await m.screenshot(path='qa3/m-guides.png')

        print('errors', len(errs))
        for e in errs[:10]:
            print('-', e)
        await b.close()

asyncio.run(main())

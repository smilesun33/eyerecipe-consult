import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get('SHOT_BASE', 'http://127.0.0.1:4173/eyerecipe-consult/')
OUT = os.environ.get('SHOT_OUT', 'docs/screenshots')
TABLETS = [
    ('ipad-land', 1024, 768),
    ('ipad-pro-land', 1180, 820),
    ('ipad-port', 768, 1024),
]


async def overflow(page):
    return await page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")


async def main():
    os.makedirs(OUT, exist_ok=True)
    errors = []
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, w, h in TABLETS:
            page = await browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
            page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
            await page.goto(BASE + '#/prices')
            await page.wait_for_timeout(1200)
            report[f'{name}-overflow-basic'] = await overflow(page)
            await page.screenshot(path=f'{OUT}/20-{name}-basic-cards.jpg')

            # brand tab cards
            await page.click('[data-tab="brand"]')
            await page.wait_for_timeout(700)
            report[f'{name}-overflow-brand'] = await overflow(page)
            await page.screenshot(path=f'{OUT}/21-{name}-brand-cards.jpg')

            # table view
            await page.get_by_role('tab', name='표로 보기').click()
            await page.wait_for_timeout(600)
            report[f'{name}-overflow-brand-table'] = await overflow(page)
            await page.screenshot(path=f'{OUT}/22-{name}-brand-table.jpg')

            # basic tab table
            await page.click('[data-tab="basic"]')
            await page.wait_for_timeout(500)
            report[f'{name}-overflow-basic-table'] = await overflow(page)
            await page.screenshot(path=f'{OUT}/32-{name}-basic-table.jpg')

            # myopia filter, card view
            await page.click('[data-tab="brand"]')
            await page.get_by_role('tab', name='사진 카드').click()
            await page.wait_for_timeout(300)
            await page.get_by_role('tab', name='근시억제').click()
            await page.wait_for_timeout(700)
            report[f'{name}-overflow-myopia'] = await overflow(page)
            await page.screenshot(path=f'{OUT}/23-{name}-myopia-cards.jpg')

            await page.close()

        # interaction tests at iPad landscape
        page = await browser.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE + '#/prices')
        await page.wait_for_timeout(1000)

        # edit price on the 1.60 aspheric card
        await page.get_by_role('button', name='60,000원').first.click()
        await page.wait_for_timeout(400)
        await page.screenshot(path=f'{OUT}/24-price-edit-modal.jpg')
        inp = page.locator('input[placeholder="예: 215000"]')
        await inp.fill('68000')
        await page.get_by_role('button', name='저장').click()
        await page.wait_for_timeout(500)
        stored = await page.evaluate("() => localStorage.getItem('er.prices.v2')")
        report['override-stored'] = stored
        report['edited-visible'] = await page.get_by_text('68,000원').count()

        # quote: add two basic lenses
        await page.get_by_role('button', name='견적 담기').first.click()
        await page.wait_for_timeout(300)
        await page.get_by_role('tab', name='누진 입문').count()
        await page.get_by_text('누진 입문', exact=True).first.scroll_into_view_if_needed()
        await page.wait_for_timeout(200)
        cards = page.locator('[data-testid="basic-cards"] article')
        await cards.nth(2).get_by_role('button', name='견적 담기').click()
        await page.wait_for_timeout(500)
        await page.get_by_role('button', name='비교 보기').click()
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/25-quote-sheet.jpg')
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(300)

        # consult mode on
        await page.get_by_role('button', name='상담 모드 OFF').click()
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/26-consult-mode.jpg')
        report['consult-memo-visible'] = await page.get_by_text('안경사 ·').count()
        await page.get_by_role('button', name='상담 모드 ON').click()
        await page.wait_for_timeout(300)

        # myopia guide
        await page.goto(BASE + '#/guide/myopia')
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/27-guide-myopia-eye.jpg')
        await page.get_by_role('tab', name='근시억제').click()
        await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/28-guide-myopia-control.jpg')
        await page.get_by_role('tab', name='렌즈 구조').click()
        await page.wait_for_timeout(400)
        await page.screenshot(path=f'{OUT}/29-guide-myopia-pattern.jpg')

        # brand cards with scene photos
        await page.goto(BASE + '#/prices?tab=brand&brand=zeiss')
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/33-brand-cards-zeiss.jpg')

        # consult flow: elementary + myopia concern
        await page.goto(BASE + '#/consult')
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/34-consult-step1.jpg')
        await page.wait_for_timeout(700)
        await page.get_by_role('button', name='초등학생').click()
        await page.get_by_role('button', name='다음').click()
        await page.wait_for_timeout(300)
        await page.get_by_role('button', name='사무·모니터').click()
        await page.get_by_role('button', name='다음').click()
        await page.wait_for_timeout(300)
        await page.get_by_role('button', name='근시 진행 걱정').click()
        await page.get_by_role('button', name='다음').click()
        await page.wait_for_timeout(300)
        await page.get_by_role('button', name='추천 보기').click()
        await page.wait_for_timeout(800)
        report['myopia-picks'] = await page.locator('text=마이오').count()
        await page.screenshot(path=f'{OUT}/30-consult-myopia-result.jpg')

        # mobile sanity
        m = await browser.new_page(viewport={'width': 420, 'height': 900}, device_scale_factor=2)
        m.on('pageerror', lambda e: errors.append(f'mobile pageerror: {e}'))
        await m.goto(BASE + '#/prices')
        await m.wait_for_timeout(900)
        report['mobile-overflow'] = await overflow(m)
        await m.screenshot(path=f'{OUT}/31-mobile-basic-cards.jpg')
        await m.close()
        await page.close()
        await browser.close()

    report['errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())

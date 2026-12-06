"""두께 탭 QA — 새 3단 단면 이미지가 잘림 없이 4:3으로 뜨는지, 콘솔 오류 0건인지."""
import asyncio

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'


async def main():
    errors = []
    failed = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('requestfailed', lambda r: failed.append(r.url))

        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.get_by_role('tab', name='두께', exact=True).click()
        await page.wait_for_timeout(900)

        img = page.locator('img[src*="surface-thickness"]')
        box = await img.bounding_box()
        nat = await img.evaluate('el => [el.naturalWidth, el.naturalHeight]')
        print('img box', box, 'natural', nat, 'ratio', round(box['width'] / box['height'], 4))

        card = page.locator('div.overflow-hidden.rounded-\\[16px\\].bg-\\[\\#0f1319\\]').first
        await card.scroll_into_view_if_needed()
        await page.wait_for_timeout(400)
        await card.screenshot(path='qa/out/thick-ipad.png')
        await page.screenshot(path='qa/out/thick-page-ipad.png', full_page=True)

        # 두 번째 디자인(구면) 선택 상태도 확인
        await page.get_by_role('tab', name='구면', exact=True).first.click()
        await page.wait_for_timeout(600)
        await card.screenshot(path='qa/out/thick-ipad-sphere.png')

        # 아이패드 세로
        await page.set_viewport_size({'width': 834, 'height': 1194})
        await page.wait_for_timeout(600)
        await card.screenshot(path='qa/out/thick-ipad-portrait.png')

        # 폰 폭
        await page.set_viewport_size({'width': 390, 'height': 844})
        await page.wait_for_timeout(600)
        await card.screenshot(path='qa/out/thick-phone.png')

        print('console errors:', errors)
        print('failed requests:', failed)
        await b.close()


asyncio.run(main())

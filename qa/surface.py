import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get('SHOT_BASE', 'http://127.0.0.1:4173/eyerecipe-consult/')
OUT = os.environ.get('SHOT_OUT', 'docs/screenshots')


async def main():
    os.makedirs(OUT, exist_ok=True)
    errors = []
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        await page.goto(BASE + '#/guide/surface')
        await page.wait_for_timeout(1400)
        report['overflow'] = await page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

        # 눈 크기 탭
        await page.get_by_role('tab', name='눈 크기').click()
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{OUT}/51-surface-myopsee-eye.jpg')

        # 도수를 크게 올려 차이를 확인
        await page.get_by_label('도수 (근시)').fill('-8')
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/52-surface-myopsee-eye-8d.jpg')
        await page.get_by_label('도수 (근시)').fill('-6')
        await page.wait_for_timeout(600)

        # 비구면으로 바꿔 비교
        await page.get_by_role('tab', name='비구면', exact=True).click()
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}/53-surface-aspheric-eye.jpg')

        # 주변부 왜곡 탭 (기존 유지 확인)
        await page.get_by_role('tab', name='주변부 왜곡').click()
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/54-surface-edge.jpg')

        # 두께 탭
        await page.get_by_role('tab', name='두께').click()
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/55-surface-thickness.jpg')

        await page.close()
        await browser.close()
    report['errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())

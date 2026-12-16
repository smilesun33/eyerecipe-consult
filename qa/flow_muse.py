import asyncio
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:4173/eyerecipe-consult/'
OUT = '/workspace/projects/eyerecipe-consult/qa/'


async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 950}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)

        # 1) 단초점 매트릭스 → 셀 → 가격 패널 → 전문가 모드
        await page.goto(BASE + '#/matrix?cat=single-general', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        cells = page.get_by_title('눌러서 옵션 담기')
        print('cell candidates', await cells.count())
        await cells.first.click()
        await page.wait_for_timeout(700)
        await page.screenshot(path=OUT + 'shot-panel.png')
        btn = page.get_by_role('button', name='전문가 모드').last
        await btn.click()
        await page.wait_for_timeout(1200)
        print('after expert url', (await page.evaluate('() => location.hash'))[:160])
        await page.screenshot(path=OUT + 'shot-expert-frompanel.png')

        # 2) 누진 매트릭스 → 셀 → 전문가 모드
        await page.goto(BASE + '#/matrix?cat=prog-general', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.get_by_title('눌러서 옵션 담기').nth(3).click()
        await page.wait_for_timeout(700)
        await page.get_by_role('button', name='전문가 모드').last.click()
        await page.wait_for_timeout(1300)
        print('prog url', (await page.evaluate('() => location.hash'))[:200])
        await page.screenshot(path=OUT + 'shot-prog-frompanel.png')

        # 3) 홈 → 렌즈 시뮬레이션 목록
        await page.goto(BASE + '#/', wait_until='networkidle')
        await page.wait_for_timeout(800)
        await page.screenshot(path=OUT + 'shot-home.png')

        print('ERRORS', errs)
        await b.close()


asyncio.run(main())

"""최종 산출물 스크린샷 — 명칭 변경(홈+시뮬레이션 목록) · 브랜드 가격표 4사."""
import asyncio
from playwright.async_api import async_playwright

LIVE = 'https://smilesun33.github.io/eyerecipe-consult/'
OUT = '/workspace/downloads'

errs = []


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1400, 'height': 1180}, device_scale_factor=2)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)

        await page.goto(LIVE + '?final=1', wait_until='networkidle')
        await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{OUT}/_home.png')

        await page.get_by_role('button', name='렌즈 시뮬레이션').first.click()
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/_guides.png')

        await page.goto(LIVE + '?final=1#/prices?tab=brand', wait_until='networkidle')
        await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{OUT}/_brands.png')

        await page.goto(LIVE + '?final=1#/lens/function', wait_until='networkidle')
        await page.wait_for_timeout(1600)
        el = page.locator('text=가까운 곳을 오래 보면 모양체근이 긴장합니다').first
        await el.scroll_into_view_if_needed()
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/qa-function2.png')

        print('errors', errs)
        await b.close()


asyncio.run(main())

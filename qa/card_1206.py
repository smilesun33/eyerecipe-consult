"""GEN S 인포그래픽 + 변색렌즈 카드 화보 QA."""
import asyncio

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'


async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        # 렌즈 가이드 목록
        await page.goto(BASE + '#/guides', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        cards = page.locator('button.card')
        await cards.nth(1).scroll_into_view_if_needed()
        await cards.nth(1).screenshot(path='qa/out/card-photochromic.png')
        await page.screenshot(path='qa/out/guides-page.png', full_page=True)

        # 홈 화면 카드
        await page.goto(BASE + '#/', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.screenshot(path='qa/out/home-page.png', full_page=True)

        # 변색 가이드 – 기술 3종
        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(1500)
        strip = page.locator('div', has_text='세 가지 기술로 완성한 변색렌즈').last
        await strip.scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
        tech = page.locator('div.mt-2.overflow-hidden.rounded-\\[14px\\].border').first
        await tech.screenshot(path='qa/out/gen-s-tech.png')
        await page.get_by_text('트랜지션스 공식 인포그래픽 원본').click()
        await page.wait_for_timeout(600)
        await tech.screenshot(path='qa/out/gen-s-tech-open.png')

        print('console errors:', errors)
        await b.close()


asyncio.run(main())

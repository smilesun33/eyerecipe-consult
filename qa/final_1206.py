"""최종 QA — 아이패드 가로/세로, 폰 폭에서 새 화면 확인 + docs 스크린샷 생성."""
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

        # 1) 양면비구면 — 두께
        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(1000)
        await page.get_by_role('tab', name='두께', exact=True).click()
        await page.wait_for_timeout(700)
        await page.screenshot(path='qa/out/final-surface-thick.png', full_page=True)
        card = page.locator('div.overflow-hidden.rounded-\\[16px\\].bg-\\[\\#0f1319\\]').first
        await card.screenshot(path='qa/out/final-surface-thick-card.png')
        await page.set_viewport_size({'width': 834, 'height': 1194})
        await page.wait_for_timeout(500)
        await card.screenshot(path='qa/out/final-surface-thick-portrait.png')
        await page.set_viewport_size({'width': 390, 'height': 844})
        await page.wait_for_timeout(500)
        await card.screenshot(path='qa/out/final-surface-thick-phone.png')
        await page.set_viewport_size({'width': 1194, 'height': 834})

        # 2) 변색 — 안경 모습 실내/야외
        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(1400)
        stage = page.locator('.media-stage').first
        await stage.screenshot(path='qa/out/final-ph-out.png')
        await page.get_by_role('button', name='실내', exact=True).click()
        await page.wait_for_timeout(1300)
        await stage.screenshot(path='qa/out/final-ph-in.png')
        await page.get_by_role('button', name='야외', exact=True).click()
        await page.get_by_role('button', name='브라운 렌즈').click()
        await page.wait_for_timeout(1400)
        await stage.screenshot(path='qa/out/final-ph-brown.png')
        await page.screenshot(path='qa/out/final-ph-page.png', full_page=True)
        await page.set_viewport_size({'width': 834, 'height': 1194})
        await page.wait_for_timeout(600)
        await stage.screenshot(path='qa/out/final-ph-portrait.png')
        await page.set_viewport_size({'width': 390, 'height': 844})
        await page.wait_for_timeout(600)
        await stage.screenshot(path='qa/out/final-ph-phone.png')
        await page.set_viewport_size({'width': 1194, 'height': 834})

        # 3) 기술 3종
        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        tech = page.locator('div.mt-2.overflow-hidden.rounded-\\[14px\\].border').first
        await tech.scroll_into_view_if_needed()
        await tech.screenshot(path='qa/out/final-tech.png')
        await page.set_viewport_size({'width': 390, 'height': 844})
        await page.wait_for_timeout(500)
        await tech.scroll_into_view_if_needed()
        await tech.screenshot(path='qa/out/final-tech-phone.png')
        await page.set_viewport_size({'width': 1194, 'height': 834})

        # 4) 가이드 목록 카드
        await page.goto(BASE + '#/guides', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.screenshot(path='qa/out/final-guides.png', full_page=True)
        await page.locator('button.card').nth(1).screenshot(path='qa/out/final-card.png')

        print('console errors:', errors)
        await b.close()


asyncio.run(main())

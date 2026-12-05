"""라이브 최종 검증 + 스크린샷 (gh-pages)."""
import asyncio
import json
import os
import sys
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/screenshots'
BASE = 'https://smilesun33.github.io/eyerecipe-consult/'


async def main():
    os.makedirs(OUT, exist_ok=True)
    errors = []
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        async def go(path, wait=1500):
            await page.goto(BASE + path, wait_until='networkidle')
            await page.evaluate('() => window.scrollTo(0, 0)')
            await page.wait_for_timeout(wait)

        # 변색렌즈
        await go('#/guide/photochromic', 1800)
        report['overflow-photo'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await page.screenshot(path=f'{OUT}/51-photo-gen-s-diagonal.jpg')
        await page.get_by_role('tab', name='컬러 팔레트').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/53-photo-gen-s-palette.jpg')
        await page.screenshot(path=f'{OUT}/53b-photo-palette-full.jpg', full_page=True)
        await page.get_by_role('tab', name='제품 비교').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/55-photo-gen-s-compare.jpg')

        # 기본렌즈 단가표
        await go('#/prices')
        report['overflow-prices'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        report['basic-cards'] = await page.locator('article[data-group]').count()
        await page.screenshot(path=f'{OUT}/70-prices-basic.jpg')
        await page.screenshot(path=f'{OUT}/71-prices-basic-full.jpg', full_page=True)
        await page.get_by_role('tab', name='표로 보기').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(600)
        report['basic-table-rows'] = await page.locator('table.tbl tbody tr').count()
        await page.screenshot(path=f'{OUT}/72-prices-table.jpg')
        await page.get_by_role('tab', name='사진 카드').click()

        # 브랜드 (니콘·에실로)
        await go('#/prices?tab=brand&brand=nikon')
        report['nikon-cards'] = await page.locator('article[data-id]').count()
        await page.screenshot(path=f'{OUT}/73-brand-nikon.jpg')
        await go('#/prices?tab=brand&brand=essilor')
        report['essilor-cards'] = await page.locator('article[data-id]').count()
        await page.screenshot(path=f'{OUT}/74-brand-essilor.jpg')

        # 표면 설계 3단 비교
        await go('#/guide/surface')
        await page.get_by_role('tab', name='3단 비교').click()
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}/75-surface-triple.jpg')

        # 기능성 피로완화
        await go('#/guide/blue')
        await page.get_by_role('tab', name='피로완화 (BLUV+)').click()
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}/76-blue-relief.jpg')

        # 오피스 / 근시
        await go('#/guide/office')
        await page.screenshot(path=f'{OUT}/77-office.jpg', full_page=True)
        await go('#/guide/myopia')
        await page.screenshot(path=f'{OUT}/78-myopia.jpg', full_page=True)

        # 숨김마킹
        await go('#/markings')
        await page.screenshot(path=f'{OUT}/79-markings.jpg')
        await page.close()

        # 태블릿 세로 · 모바일
        port = await browser.new_page(viewport={'width': 768, 'height': 1024}, device_scale_factor=2)
        port.on('pageerror', lambda e: errors.append(f'portrait pageerror: {e}'))
        port.on('console', lambda m: errors.append(f'portrait {m.type}: {m.text}') if m.type == 'error' else None)
        for name, path in [('80-port-prices', '#/prices'), ('81-port-photo', '#/guide/photochromic'), ('82-port-office', '#/guide/office')]:
            await port.goto(BASE + path, wait_until='networkidle')
            await port.wait_for_timeout(1500)
            report[f'overflow-{name}'] = await port.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
            await port.screenshot(path=f'{OUT}/{name}.jpg')
        await port.close()

        m = await browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=3)
        m.on('pageerror', lambda e: errors.append(f'mobile pageerror: {e}'))
        m.on('console', lambda msg: errors.append(f'mobile {msg.type}: {msg.text}') if msg.type == 'error' else None)
        for name, path in [('83-mobile-prices', '#/prices'), ('84-mobile-photo', '#/guide/photochromic'), ('85-mobile-surface', '#/guide/surface')]:
            await m.goto(BASE + path, wait_until='networkidle')
            await m.wait_for_timeout(1500)
            report[f'overflow-{name}'] = await m.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
            await m.screenshot(path=f'{OUT}/{name}.jpg')
        await m.close()

        await browser.close()
    report['errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())

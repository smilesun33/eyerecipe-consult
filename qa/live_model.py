"""라이브(gh-pages) 검증 — 새 모델 컷(gen-s-model.jpg)과 대각선 비교 화면.

사용: python3 qa/live_model.py [출력폴더]
"""
import asyncio
import json
import sys
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/screenshots'
BASE = 'https://smilesun33.github.io/eyerecipe-consult/'


async def rgb_at(page, index, x, y):
    return await page.evaluate(
        """([i,x,y]) => {
        const c = document.querySelectorAll('canvas')[i];
        if (!c) return null;
        const t = document.createElement('canvas'); t.width = c.width; t.height = c.height;
        const g = t.getContext('2d'); g.drawImage(c, 0, 0);
        const d = g.getImageData(Math.round(c.width*x), Math.round(c.height*y), 1, 1).data;
        return [d[0], d[1], d[2]];
    }""",
        [index, x, y],
    )


async def main():
    errors, requests = [], []
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('response', lambda r: requests.append((r.status, r.url)))

        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(2500)

        report['model-image'] = [s for s, u in requests if 'gen-s-model' in u]
        report['old-image'] = [s for s, u in requests if 'gen-s-frame' in u]
        report['overflow'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')

        stage = page.locator('[aria-label="렌즈 착색 전후 비교"]')
        await stage.scroll_into_view_if_needed()
        await page.wait_for_timeout(700)
        report['stage'] = await page.evaluate("""() => { const s=document.querySelector('[aria-label="렌즈 착색 전후 비교"]'); return [s.clientWidth, s.clientHeight]; }""")
        report['canvas'] = await page.evaluate("() => Array.from(document.querySelectorAll('canvas')).map(c=>[c.width,c.height])")
        # 착색 캔버스 안쪽(오른쪽 렌즈) vs 같은 지점 투명 캔버스 — 착색이 실제로 그 렌즈에만 얹혔는지
        report['lens-clear'] = await rgb_at(page, 0, 0.636, 0.41)
        report['lens-tinted'] = await rgb_at(page, 1, 0.636, 0.41)
        report['cheek-clear'] = await rgb_at(page, 0, 0.636, 0.60)
        report['cheek-tinted'] = await rgb_at(page, 1, 0.636, 0.60)
        report['forder-clear'] = await rgb_at(page, 0, 0.48, 0.30)
        report['forder-tinted'] = await rgb_at(page, 1, 0.48, 0.30)

        await stage.screenshot(path=f'{OUT}/51-photo-gen-s-diagonal-v2.jpg', quality=92)
        await page.screenshot(path=f'{OUT}/51b-photo-gen-s-page-v2.jpg', quality=88)

        await page.get_by_role('button', name='나란히').click()
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/52-photo-gen-s-side-v2.jpg', quality=90)

        # 모바일
        mob = await browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mob.on('console', lambda m: errors.append(f'mobile {m.type}: {m.text}') if m.type == 'error' else None)
        mob.on('pageerror', lambda e: errors.append(f'mobile pageerror: {e}'))
        await mob.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await mob.wait_for_timeout(2000)
        mstage = mob.locator('[aria-label="렌즈 착색 전후 비교"]')
        await mstage.scroll_into_view_if_needed()
        await mob.wait_for_timeout(700)
        report['mobile-overflow'] = await mob.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await mstage.screenshot(path=f'{OUT}/53-photo-gen-s-mobile-v2.jpg', quality=92)

        report['errors'] = errors
        print(json.dumps(report, ensure_ascii=False, indent=1))
        await browser.close()


asyncio.run(main())

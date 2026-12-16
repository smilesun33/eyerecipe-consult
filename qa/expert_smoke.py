import asyncio
import json

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
PAGES = ['#/', '#/matrix?cat=single-general', '#/thickness', '#/catalog', '#/consult', '#/library', '#/markings', '#/expert']
errs = []


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'{page.url} console {m.type}: {m.text}') if m.type == 'error' else None)
        for h in PAGES:
            await page.goto(BASE + h, wait_until='networkidle')
            await page.wait_for_timeout(900)
            n = len(errs)
            print(h, 'ok' if n == 0 else f'errors {n}')
        # 매트릭스 히트맵이 그려지는지
        await page.goto(BASE + '#/matrix?cat=single-general', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.screenshot(path='/workspace/tmp/erec/matrix.png')
        # 등급/설계 모달
        await page.goto(BASE + '#/artist', wait_until='domcontentloaded')
        print('errors:', json.dumps(errs, ensure_ascii=False))
        await b.close()


asyncio.run(main())

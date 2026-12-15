"""비교 화면 카테고리 전수 + 폰 화면 점검 (배포본)."""
import asyncio
import json

from playwright.async_api import async_playwright

BASE = 'https://smilesun33.github.io/eyerecipe-consult/'
OUT = '/workspace/downloads'


async def main():
    errors = []
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=1)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        for cat in ['basic', 'double', 'function', 'progressive', 'special', 'myopia']:
            await page.goto(BASE + f'#/compare?cat={cat}', wait_until='networkidle')
            await page.wait_for_timeout(700)
            out[cat] = await page.evaluate(
                """() => ({
                  ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                  h: document.documentElement.scrollHeight,
                  rows: document.querySelectorAll('.dx-tbl tbody tr').length,
                  cells: document.querySelectorAll('.dx-tbl thead th').length,
                  names: [...document.querySelectorAll('[data-picker]')].map(n => n.textContent.trim())
                })"""
            )
        await page.goto(BASE + '#/compare?cat=special', wait_until='networkidle')
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/qa-compare-special.png')

        # 폰
        m = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        mp = await m.new_page()
        mp.on('console', lambda x: errors.append(f'{x.type}: {x.text}') if x.type == 'error' else None)
        await mp.goto(BASE + '#/compare?cat=progressive', wait_until='networkidle')
        await mp.wait_for_timeout(800)
        out['phone'] = await mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        await mp.screenshot(path=f'{OUT}/qa-compare-phone.png')
        await mp.goto(BASE + '#/guide/progressive', wait_until='networkidle')
        await mp.wait_for_timeout(1500)
        out['phoneSim'] = await mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        await mp.screenshot(path=f'{OUT}/qa-sim-phone.png')

        print(json.dumps({'errors': errors, **out}, ensure_ascii=False, indent=1))
        await b.close()


asyncio.run(main())

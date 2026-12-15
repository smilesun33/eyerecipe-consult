"""인포그래픽 교체 화면 확인 — 기능성(오피스·피로완화), 양면비구면, 근시억제."""
import asyncio
import json

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
OUT = '/workspace/downloads'


async def main():
    errors = []
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        for name, url in [
            ('function', '#/lens/function'),
            ('double', '#/lens/double'),
            ('surface', '#/guide/surface'),
            ('myopia', '#/guide/myopia'),
        ]:
            await page.goto(BASE + url, wait_until='networkidle')
            await page.wait_for_timeout(1400)
            out[name] = await page.evaluate(
                """() => ({
                    ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                    imgs: [...document.querySelectorAll('[data-infographic] img')].map(i => ({
                        src: i.getAttribute('src').split('/').pop(),
                        w: Math.round(i.getBoundingClientRect().width),
                        h: Math.round(i.getBoundingClientRect().height),
                        nat: i.naturalWidth, ok: i.complete && i.naturalWidth > 0 })),
                    paper: [...document.querySelectorAll('img')].map(i => i.getAttribute('src')).filter(s => s && /prog-|eyezen-|nikon-office|varilux-office|asahi-office|relief-|myopia-|monovision|gen-s-tech/.test(s))
                })"""
            )
            await page.screenshot(path=f'{OUT}/qa-{name}.png', full_page=False)
            if name == 'function':
                await page.evaluate("() => { const el = document.querySelectorAll('[data-infographic]')[1]; el && el.scrollIntoView({block:'center'}); }")
                await page.wait_for_timeout(400)
                await page.screenshot(path=f'{OUT}/qa-function-visuals.png')

        print(json.dumps({'errors': errors, **out}, ensure_ascii=False, indent=1))
        await b.close()


asyncio.run(main())

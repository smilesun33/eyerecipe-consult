import asyncio
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:4173/eyerecipe-consult/'
errs = []

ROUTES = [
    '#/expert?index=1.74&grade=custom',
    '#/expert?index=1.60&grade=spherical&line=NL+%EA%B5%AC%EB%A9%B4+RX',
    '#/expert?index=1.67&grade=custom&line=%EB%8B%88%EC%BD%98+%EC%94%A8%EB%A7%A5%EC%8A%A4+INF+%EA%B0%9C%EC%9D%B8%EB%A7%9E%EC%B6%A4&focus=personal',
    '#/guide/progressive?index=1.67&grade=custom&line=%EC%94%A8%EB%A7%A5%EC%8A%A4+%EB%A7%88%EC%8A%A4%ED%84%B0+Z&add=2.00&lr=premium,entry&view=contour',
    '#/guide/progressive?index=1.60&grade=aspheric&line=%ED%94%84%EB%A0%88%EC%A7%80%EC%98%A4+%EC%97%94%ED%8A%B8%EB%A6%AC&add=1.50&lr=entry,premium&view=blur',
    '#/guide/office?index=1.67&grade=custom&line=%EC%86%94%ED%85%8C%EC%8A%A4+%EC%99%80%EC%9D%B4%EB%93%9C+%ED%94%84%EB%A1%9C&m=2',
    '#/guide/office?index=1.67&grade=custom&line=%ED%99%88%26%EC%98%A4%ED%94%BC%EC%8A%A4+%ED%94%84%EB%A1%9C&m=4',
    '#/guide/polar?line=%EB%9D%BC%EC%9D%B4%ED%8A%B8+%EB%B7%B0%ED%95%8F&index=1.60',
    '#/guide/polar?line=NL+%EB%B9%84%EA%B5%AC%EB%A9%B4+RX&index=1.67&grade=aspheric',
    '#/guide/photochromic?line=NL+%EB%B9%84%EA%B5%AC%EB%A9%B4+RX&index=1.67',
    '#/guide/photochromic?line=NL+%EA%B5%AC%EB%A9%B4+RX&tab=palette',
    '#/guide/drive?line=Smart+All+MPD+%EC%B2%AD%EA%B4%91%EC%B0%A8%EB%8B%A8%2B',
    '#/guide/myopia?line=%EC%8A%A4%ED%85%94%EB%A6%AC%EC%8A%A4%ED%8A%B8+%ED%94%84%EB%A6%AC%EB%B2%A4%EC%8B%9C%EC%95%84&myopia=prevencia',
    '#/guide/blue?line=Smart+All+MPD&mode=relief',
    '#/guide/guardian?line=NL+%EA%B5%AC%EB%A9%B4+RX',
    '#/guide/surface?line=NL+%EC%96%91%EB%A9%B4%EB%B9%84%EA%B5%AC%EB%A9%B4+RX&index=1.74&grade=double',
    '#/matrix?cat=prog-general',
]


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        for route in ROUTES:
            await page.goto(BASE + route, wait_until='networkidle')
            await page.wait_for_timeout(1100)
            txt = (await page.inner_text('body'))[:260].replace('\n', ' | ')
            imgs = await page.evaluate(
                "() => Array.from(document.querySelectorAll('img')).map(i=>i.naturalWidth).filter(w=>w>0).length + '/' + document.querySelectorAll('img').length"
            )
            canv = await page.evaluate("() => document.querySelectorAll('canvas').length")
            print('OK', route[:70], '| imgs', imgs, '| canvas', canv, '|', txt[:130])
        await page.goto(BASE + '#/expert?index=1.74&grade=custom&line=NL+%EC%96%91%EB%A9%B4%EB%B9%84%EA%B5%AC%EB%A9%B4+RX', wait_until='networkidle')
        await page.wait_for_timeout(900)
        await page.screenshot(path='/workspace/projects/eyerecipe-consult/qa/out-expert.png')
        print('ERRORS', errs)
        await b.close()


asyncio.run(main())

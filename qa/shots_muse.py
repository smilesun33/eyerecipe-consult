import asyncio
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:4173/eyerecipe-consult/'
OUT = '/workspace/projects/eyerecipe-consult/qa/'
errs = []

SHOTS = [
    ('expert-face', '#/expert?index=1.60&grade=spherical&line=NL+%EA%B5%AC%EB%A9%B4+RX&scene=grid'),
    ('expert-inf', '#/expert?index=1.67&grade=custom&line=%EB%8B%88%EC%BD%98+%EC%94%A8%EB%A7%A5%EC%8A%A4+INF+%EA%B0%9C%EC%9D%B8%EB%A7%9E%EC%B6%A4&focus=personal'),
    ('prog-master', '#/guide/progressive?index=1.67&grade=custom&line=%EC%94%A8%EB%A7%A5%EC%8A%A4+%EB%A7%88%EC%8A%A4%ED%84%B0+Z&add=2.00&lr=premium,entry&view=contour'),
    ('office-desk', '#/guide/office?index=1.67&grade=custom&line=%EC%86%94%ED%85%8C%EC%8A%A4+%EC%99%80%EC%9D%B4%EB%93%9C+%ED%94%84%EB%A1%9C&m=2'),
    ('polar-water', '#/guide/polar?index=1.60&grade=aspheric&line=NL+%EC%83%81%EB%A9%B4&scene=water'),
    ('photo-person', '#/guide/photochromic?index=1.67&grade=aspheric&line=NL+%EB%B9%84%EA%B5%AC%EB%A9%B4+RX&tab=scene'),
    ('drive-rain', '#/guide/drive?index=1.60&grade=aspheric&line=Smart+All+MPD'),
]


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 950}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        for name, route in SHOTS:
            await page.goto(BASE + route, wait_until='networkidle')
            await page.wait_for_timeout(1500)
            await page.screenshot(path=f'{OUT}shot-{name}.png')
            print('shot', name)
        # photo person view
        await page.get_by_role('button', name='인물 실사').click()
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}shot-photo-person2.png')
        print('ERRORS', errs)
        await b.close()


asyncio.run(main())

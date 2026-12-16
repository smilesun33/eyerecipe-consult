import asyncio
from urllib.parse import quote
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:4173/eyerecipe-consult/'
OUT = '/workspace/projects/eyerecipe-consult/qa/'
errs = []


def q(**kw):
    return '&'.join(f'{k}={quote(str(v))}' for k, v in kw.items() if v is not None)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 950}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)

        async def shot(name, route, wait=1400):
            await page.goto(BASE + route, wait_until='networkidle')
            await page.wait_for_timeout(wait)
            await page.screenshot(path=f'{OUT}shot-{name}.png')
            pressed = await page.evaluate("() => Array.from(document.querySelectorAll('[aria-pressed=\"true\"]')).map(b=>b.innerText.trim()).slice(0,8)")
            print('OK', name, pressed)

        await shot('drive-rain2', '#/guide/drive?' + q(line='Smart All MPD 청광차단+', index='1.67', grade='aspheric'))
        await shot('photo-scene', '#/guide/photochromic?' + q(line='NL 비구면 RX', tab='scene', index='1.67', grade='aspheric'))
        await page.get_by_role('button', name='인물 실사').click()
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}shot-photo-person2.png')
        print('person view ok')

        await shot('prog-entry', '#/guide/progressive?' + q(line='프레지오 엔트리', index='1.60', grade='aspheric', add='1.50', lr='entry,premium', view='blur'))
        await shot('myopia-pre', '#/guide/myopia?' + q(line='스텔리스트 프리벤시아', myopia='prevencia', index='1.59'))
        await shot('expert-app', '#/expert?' + q(line='니콘 씨맥스 AP (-18.00)', index='1.74', grade='custom', sph='-8.00', focus='personal'))
        await shot('mat-single', '#/matrix?cat=single-general')
        print('ERRORS', errs)
        await b.close()


asyncio.run(main())

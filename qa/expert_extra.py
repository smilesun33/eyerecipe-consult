import asyncio
import json

from playwright.async_api import async_playwright

BASE = 'https://smilesun33.github.io/eyerecipe-consult/'
errs = []

SET_RANGE = """
([sel, val]) => {
  const el = document.querySelector(sel);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(el, String(val));
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        await page.goto(BASE + '#/expert', wait_until='networkidle')
        await page.wait_for_timeout(1200)

        badge = 'div.absolute.bottom-3.left-3'
        # 플러스 도수
        await page.evaluate(SET_RANGE, ['input[aria-label="Sph"]', 2])
        await page.wait_for_timeout(500)
        print('Sph +2.00 :', (await page.inner_text(badge)).replace('\n', ' | '))
        await page.screenshot(path='/workspace/tmp/erec/ipad-plus.png')
        # 난시
        await page.evaluate(SET_RANGE, ['input[aria-label="Sph"]', -4.5])
        await page.evaluate(SET_RANGE, ['input[aria-label="Cyl"]', -2])
        await page.wait_for_timeout(500)
        print('Sph -4.50 / Cyl -2.00 :', (await page.inner_text(badge)).replace('\n', ' | '))
        await page.screenshot(path='/workspace/tmp/erec/ipad-cyl.png')
        # 렌즈 제거
        await page.get_by_role('button', name='렌즈 제거', exact=True).click()
        await page.wait_for_timeout(500)
        print('렌즈 제거 :', (await page.inner_text(badge)).replace('\n', ' | '))
        await page.screenshot(path='/workspace/tmp/erec/ipad-nolens.png')
        await page.get_by_role('button', name='렌즈 추가', exact=True).click()
        await page.wait_for_timeout(400)
        # 이 도수로 가격표 보기
        await page.get_by_role('button', name='이 도수로 가격표 보기', exact=True).click()
        await page.wait_for_timeout(1200)
        print('가격표 이동:', page.url, '| 표 보임:', await page.get_by_text('단초점', exact=True).count() > 0)
        await page.screenshot(path='/workspace/tmp/erec/ipad-matrix.png')
        print('errors:', json.dumps(errs, ensure_ascii=False))
        await b.close()


asyncio.run(main())

import asyncio

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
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
    tag = __import__('sys').argv[1] if len(__import__('sys').argv) > 1 else 'g'
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)

        await page.goto(BASE + '#/expert', wait_until='networkidle')
        await page.wait_for_timeout(1000)
        await page.evaluate(SET_RANGE, ['input[aria-label="Sph"]', -4.5])
        await page.wait_for_timeout(400)
        await page.get_by_role('button', name='모눈종이', exact=True).first.click()
        await page.wait_for_timeout(600)

        async def pick_index(v):
            await page.get_by_role('button', name=f'{v:.2f}', exact=True).first.click()
            await page.wait_for_timeout(400)

        async def pick_grade(label):
            await page.get_by_role('button', name=label, exact=True).first.click()
            await page.wait_for_timeout(400)

        el = await page.query_selector('canvas')
        for idx, gr in [(1.5, '구면'), (1.5, '비구면'), (1.5, '양면비구면'), (1.5, '개인맞춤'), (1.74, '개인맞춤'), (1.74, '구면')]:
            await pick_index(idx)
            await pick_grade(gr)
            await el.screenshot(path=f'/workspace/tmp/erec/{tag}-grid-{idx}-{gr}.png')
        print('errors:', errs)
        await b.close()


asyncio.run(main())

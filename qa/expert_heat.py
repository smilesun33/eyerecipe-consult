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
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        await page.goto(BASE + '#/expert', wait_until='networkidle')
        await page.wait_for_timeout(1400)
        await page.evaluate(SET_RANGE, ['input[aria-label="Sph"]', -4.5])
        await page.wait_for_timeout(500)
        await page.get_by_role('button', name='왜곡 분석', exact=True).click()
        await page.wait_for_timeout(700)

        async def pick(name):
            await page.get_by_role('button', name=name, exact=True).first.click()
            await page.wait_for_timeout(450)

        # 도시 장면 — 1.50/구면 vs 1.74/개인맞춤
        await pick('1.50')
        await pick('구면')
        await page.screenshot(path='/workspace/tmp/erec/heat-city-150.png')
        await pick('1.74')
        await pick('개인맞춤')
        await page.screenshot(path='/workspace/tmp/erec/heat-city-174.png')
        # 모눈 — 히트맵이 보이는지
        await pick('모눈종이')
        await page.screenshot(path='/workspace/tmp/erec/heat-grid-174.png')
        await pick('1.50')
        await pick('구면')
        await page.screenshot(path='/workspace/tmp/erec/heat-grid-150.png')
        print('errors:', json.dumps(errs, ensure_ascii=False))
        await b.close()


asyncio.run(main())

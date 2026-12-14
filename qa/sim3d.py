"""3D 두께 시뮬레이터 QA — 세 보기 캡처 + 콘솔 오류·가로 넘침 확인."""
import asyncio
import sys

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/downloads/qa-3d'
errs = []


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1180, 'height': 900}, device_scale_factor=2)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        page.on('requestfailed', lambda r: errs.append(f'requestfailed: {r.url}'))

        await page.goto(BASE + '#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.get_by_role('tab', name='두께').first.click()
        await page.wait_for_timeout(2600)

        stage = page.locator('[data-view]').first
        print('webgl:', await page.evaluate("() => !!document.querySelector('[data-view] canvas')"))
        print('fallback svg:', await page.locator('[data-view] svg').count())

        await stage.screenshot(path=f'{OUT}-front.png')
        await page.get_by_role('button', name='입체(회전)').first.click()
        await page.wait_for_timeout(1600)
        await stage.screenshot(path=f'{OUT}-tilt.png')
        await page.get_by_role('button', name='단면 비교').first.click()
        await page.wait_for_timeout(1600)
        await stage.screenshot(path=f'{OUT}-section.png')
        await page.get_by_role('button', name='정면', exact=True).first.click()
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{OUT}-page.png', full_page=True)

        # 가로 넘침 확인
        over = await page.evaluate(
            """() => {
              const de = document.documentElement;
              const bad = [];
              document.querySelectorAll('body *').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && (r.right > de.clientWidth + 1 || r.left < -1)) {
                  const cs = getComputedStyle(el);
                  if (cs.position === 'fixed') return;
                  bad.push(el.tagName + '.' + (el.className && el.className.toString ? el.className.toString().slice(0, 40) : '') + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
                }
              });
              return {clientWidth: de.clientWidth, scrollWidth: de.scrollWidth, bad: bad.slice(0, 12)};
            }"""
        )
        print('overflow:', over)
        print('ERRORS:', errs)
        await b.close()


asyncio.run(main())

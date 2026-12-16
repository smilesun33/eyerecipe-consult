"""전문가 모드 최종 검증 — 라이브(gh-pages)에서 스크린샷 3장 + 콘솔 오류 확인."""
import asyncio
import json

from playwright.async_api import async_playwright

BASE = 'https://smilesun33.github.io/eyerecipe-consult/'
OUT = '/workspace/downloads'
TMP = '/workspace/tmp/erec'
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

SNAP = """
(key) => {
  const c = document.querySelector('canvas');
  window.__s = window.__s || {};
  window.__s[key] = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  return true;
}
"""

CMP = """
([a, b]) => {
  const A = window.__s[a], B = window.__s[b];
  let diff = 0, total = 0;
  for (let i = 0; i < A.length; i += 20) {
    total++;
    if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) diff++;
  }
  return { changed_px_ratio: +(diff / total).toFixed(4) };
}
"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        page.on('requestfailed', lambda r: errs.append(f'requestfailed {r.url}') if 'eyerecipe' in r.url else None)

        await page.goto(BASE + '#/expert', wait_until='networkidle')
        await page.wait_for_timeout(1500)
        await page.evaluate(SET_RANGE, ['input[aria-label="Sph"]', -4.5])
        await page.wait_for_timeout(600)

        async def pick_index(v):
            await page.get_by_role('button', name=f'{v:.2f}', exact=True).first.click()
            await page.wait_for_timeout(450)

        async def pick_grade(label):
            await page.get_by_role('button', name=label, exact=True).first.click()
            await page.wait_for_timeout(450)

        async def pick_scene(label):
            await page.get_by_role('button', name=label, exact=True).first.click()
            await page.wait_for_timeout(700)

        async def badge():
            return (await page.inner_text('div.absolute.bottom-3.left-3')).replace('\n', ' | ')

        el = await page.query_selector('canvas')

        # 1.50 + 구면
        await pick_index(1.5)
        await pick_grade('구면')
        print('1.50/구면 :', await badge())
        await page.evaluate(SNAP, 'a')
        await page.screenshot(path=f'{OUT}/eyerecipe-expert-150-sph.png')

        # 설계 등급만 바꿔 가며 픽셀 차이 확인
        for g in ['비구면', '양면비구면', '개인맞춤']:
            await pick_grade(g)
            key = {'비구면': 'b', '양면비구면': 'c', '개인맞춤': 'd'}[g]
            await page.evaluate(SNAP, key)
            print(f'구면 vs {g} 픽셀 변화:', await page.evaluate(CMP, ['a', key]))

        # 1.74 + 개인맞춤
        await pick_index(1.74)
        print('1.74/개인맞춤:', await badge())
        await page.evaluate(SNAP, 'e')
        print('1.50구면 vs 1.74개인맞춤 픽셀 변화:', await page.evaluate(CMP, ['a', 'e']))
        await page.screenshot(path=f'{OUT}/eyerecipe-expert-174-custom.png')

        # 굴절률만 바꾼 경우 (같은 개인맞춤)
        await pick_index(1.5)
        await page.evaluate(SNAP, 'f')
        print('개인맞춤: 1.74 vs 1.50 픽셀 변화:', await page.evaluate(CMP, ['e', 'f']))

        # 모눈종이 비교
        await pick_scene('모눈종이')
        await pick_index(1.5)
        await pick_grade('구면')
        print('모눈 1.50/구면 :', await badge())
        await el.screenshot(path=f'{TMP}/grid-150.png')
        await page.screenshot(path=f'{TMP}/expert-grid-150-page.png')
        await pick_index(1.74)
        await pick_grade('개인맞춤')
        print('모눈 1.74/맞춤 :', await badge())
        await el.screenshot(path=f'{TMP}/grid-174.png')

        # 왜곡 분석 히트맵
        await page.get_by_role('button', name='왜곡 분석', exact=True).click()
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{TMP}/expert-heat-174-live.png')
        await pick_index(1.5)
        await pick_grade('구면')
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{TMP}/expert-heat-150-live.png')

        # 폰 폭 — 굴절률 칩 노출
        mob = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        mp = await mob.new_page()
        mp.on('pageerror', lambda e: errs.append(f'mobile pageerror {e}'))
        mp.on('console', lambda m: errs.append(f'mobile console {m.type}: {m.text}') if m.type == 'error' else None)
        await mp.goto(BASE + '#/expert', wait_until='networkidle')
        await mp.wait_for_timeout(1200)
        vis = await mp.get_by_role('button', name='1.74', exact=True).first.is_visible()
        box = await mp.evaluate("""() => { const el = document.querySelector('canvas').getBoundingClientRect(); return {w: innerWidth, canvasW: el.width}; }""")
        print('폰(390) 1.74 칩 보임:', vis, box)
        await mp.screenshot(path=f'{TMP}/expert-mobile-live.png')

        await b.close()
    print('콘솔/페이지 오류:', json.dumps(errs, ensure_ascii=False))


asyncio.run(main())

import asyncio
import json
import math

from PIL import Image, ImageDraw
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
OUT = '/workspace/downloads'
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

CANVAS_SIG = """
() => {
  const c = document.querySelector('canvas');
  const ctx = c.getContext('2d');
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let h = 0, sum = 0;
  for (let i = 0; i < d.length; i += 4 * 97) { h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) % 2147483647; sum += d[i]; }
  return { w: c.width, h: c.height, hash: h, mean: sum / (d.length / (4 * 97)) };
}
"""

SNAP = """
(key) => {
  const c = document.querySelector('canvas');
  window.__snaps = window.__snaps || {};
  window.__snaps[key] = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  window.__snaps[key + '_sig'] = null;
  return true;
}
"""

CMP = """
([a, b]) => {
  const A = window.__snaps[a], B = window.__snaps[b];
  if (!A || !B || A.length !== B.length) return { error: 'shape', la: A && A.length, lb: B && B.length };
  let diff = 0, total = 0;
  const step = 4 * 5;
  for (let i = 0; i < A.length; i += step) {
    total++;
    if (Math.abs(A[i] - B[i]) + Math.abs(A[i+1] - B[i+1]) + Math.abs(A[i+2] - B[i+2]) > 24) diff++;
  }
  return { diff, total, ratio: +(diff / total).toFixed(4) };
}
"""


async def canvas_shot(page, path):
    el = await page.query_selector('canvas')
    await el.screenshot(path=path)


async def state(page):
    # 하단 배지 텍스트
    return await page.inner_text('div.absolute.bottom-3.left-3')


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append(f'pageerror {e}'))
        page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)

        await page.goto(BASE + '#/expert', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.evaluate(SET_RANGE, ['input[aria-label="Sph"]', -4.5])
        await page.wait_for_timeout(600)

        async def pick_index(v):
            await page.get_by_role('button', name=f'{v:.2f}', exact=True).first.click()
            await page.wait_for_timeout(450)

        async def pick_grade(label):
            await page.get_by_role('button', name=label, exact=True).first.click()
            await page.wait_for_timeout(450)

        async def pickscene(label):
            await page.get_by_role('button', name=label, exact=True).first.click()
            await page.wait_for_timeout(600)

        # ---- 1.50 + 구면 ----
        await pick_index(1.5)
        await pick_grade('구면')
        print('badge 150/구면:', (await state(page)).replace('\n', ' | '))
        sig150 = await page.evaluate(CANVAS_SIG)
        await page.evaluate(SNAP, 'a150')
        await page.screenshot(path=f'{OUT}/eyerecipe-expert-150-sph.png')
        await canvas_shot(page, '/workspace/tmp/erec/expert-150-city.png')

        # ---- 1.74 + 개인맞춤 ----
        await pick_index(1.74)
        await pick_grade('개인맞춤')
        print('badge 174/맞춤:', (await state(page)).replace('\n', ' | '))
        sig174 = await page.evaluate(CANVAS_SIG)
        await page.evaluate(SNAP, 'a174')
        await page.screenshot(path=f'{OUT}/eyerecipe-expert-174-custom.png')
        await canvas_shot(page, '/workspace/tmp/erec/expert-174-city.png')
        d = await page.evaluate(CMP, ['a150', 'a174'])
        print('city diff 150구면 vs 174맞춤:', json.dumps(d), sig150, sig174)

        # 굴절률만 바꿨을 때 (같은 설계)
        await pick_grade('구면')
        s150 = await page.evaluate(CANVAS_SIG)
        await pick_index(1.5)
        s174 = await page.evaluate(CANVAS_SIG)
        print('grade 구면: index 1.74 vs 1.50 sigs', s150, s174)

        # ---- 모눈종이 비교 ----
        await pickscene('모눈종이')
        await pick_index(1.5)
        await pick_grade('구면')
        print('badge grid 150/구면:', (await state(page)).replace('\n', ' | '))
        g150 = await canvas_shot(page, '/workspace/tmp/erec/grid-150.png')
        await page.screenshot(path='/workspace/tmp/erec/grid-150-page.png')

        await pick_index(1.74)
        await pick_grade('개인맞춤')
        print('badge grid 174/맞춤:', (await state(page)).replace('\n', ' | '))
        g174 = await canvas_shot(page, '/workspace/tmp/erec/grid-174.png')
        await page.screenshot(path='/workspace/tmp/erec/grid-174-page.png')

        # 중간 단계도 확인
        await pick_index(1.6)
        await pick_grade('비구면')
        await canvas_shot(page, '/workspace/tmp/erec/grid-160-aspheric.png')
        print('badge grid 160/비구면:', (await state(page)).replace('\n', ' | '))

        # ---- 낚시 장면 ----
        await pickscene('낚시')
        await pick_index(1.74)
        await pick_grade('개인맞춤')
        await canvas_shot(page, '/workspace/tmp/erec/fish-174.png')
        await pick_index(1.5)
        await pick_grade('구면')
        await canvas_shot(page, '/workspace/tmp/erec/fish-150.png')

        # ---- 왜곡 분석 히트맵 ----
        await page.get_by_role('button', name='왜곡 분석', exact=True).click()
        await page.wait_for_timeout(700)
        await page.screenshot(path='/workspace/tmp/erec/expert-heat-150.png')
        await pick_index(1.74)
        await pick_grade('개인맞춤')
        await page.wait_for_timeout(400)
        await page.screenshot(path='/workspace/tmp/erec/expert-heat-174.png')

        # ---- 좁은 화면(폰)에서 칩 노출 ----
        mob = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        mp = await mob.new_page()
        mp.on('pageerror', lambda e: errs.append(f'm pageerror {e}'))
        mp.on('console', lambda m: errs.append(f'm console {m.type}: {m.text}') if m.type == 'error' else None)
        await mp.goto(BASE + '#/expert', wait_until='networkidle')
        await mp.wait_for_timeout(1000)
        chips = await mp.get_by_role('button', name='1.74', exact=True).first.is_visible()
        print('mobile 1.74 chip visible:', chips)
        await mp.screenshot(path='/workspace/tmp/erec/expert-mobile.png')
        await mob.close()

        await b.close()

    # 모눈 비교 이미지 (나란히)
    a = Image.open('/workspace/tmp/erec/grid-150.png')
    bimg = Image.open('/workspace/tmp/erec/grid-174.png')
    h = min(a.height, bimg.height)
    gap = 24
    canvas = Image.new('RGB', (a.width + bimg.width + gap, h + 46), 'white')
    canvas.paste(a.crop((0, 0, a.width, h)), (0, 46))
    canvas.paste(bimg.crop((0, 0, bimg.width, h)), (a.width + gap, 46))
    dr = ImageDraw.Draw(canvas)
    dr.text((10, 16), '1.50 / 구면  —  선명 시야 45%, 가장자리 두께 최대', fill='#111')
    dr.text((a.width + gap + 10, 16), '1.74 / 개인맞춤  —  선명 시야 93%, 가장자리 두께 최소', fill='#111')
    canvas.save('/workspace/downloads/eyerecipe-expert-grid-compare.png')

    print('errors:', json.dumps(errs, ensure_ascii=False))


asyncio.run(main())

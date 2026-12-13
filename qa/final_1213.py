"""라이브 최종 검증 — 브랜드 3사 · 홈 위젯 · 사진 비율 · 좌우 스와이프 · 근시억제 가이드."""
import asyncio
import json
import os
import sys
from playwright.async_api import async_playwright

OUT = '/workspace/downloads'
BASE = 'https://smilesun33.github.io/eyerecipe-consult/'
os.makedirs(OUT, exist_ok=True)


async def swipe(cdp, x0, x1, y=420, steps=8):
    """CDP로 손가락 좌우 밀기 한 번."""
    touch = lambda x: [{'x': x, 'y': y, 'id': 1, 'radiusX': 8, 'radiusY': 8, 'force': 1}]
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': touch(x0)})
    for i in range(1, steps + 1):
        x = x0 + (x1 - x0) * i / steps
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': touch(x)})
        await asyncio.sleep(0.012)
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await asyncio.sleep(0.45)


async def main():
    report = {}
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(
            viewport={'width': 1024, 'height': 768}, device_scale_factor=2, has_touch=True, is_mobile=False
        )
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        cdp = await ctx.new_cdp_session(page)

        # ---------- 홈 (태블릿 1024x768) ----------
        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_timeout(900)
        report['home_has_drive_photo'] = await page.evaluate(
            "() => !!document.querySelector('img[src*=\"drive-night\"]')"
        )
        report['home_marking_widget'] = await page.evaluate(
            "() => document.body.innerText.includes('렌즈 숨김마킹 검색') && !!document.querySelector('input[placeholder*=\"마킹 코드\"]')"
        )
        report['home_brand_chips'] = await page.evaluate(
            """() => [...document.querySelectorAll('button')]
                 .map(b => b.innerText.replace(/\\s+/g, ' ').trim())
                 .filter(t => /^(자이스|니콘|에실로|호야|케미|대명|토카이|소모)/.test(t))"""
        )
        # 특수렌즈 비교샷 카드 사진 크기·비율
        report['guide_card_images'] = await page.evaluate(
            """() => {
                const sec = [...document.querySelectorAll('section')].find(s => s.textContent.includes('특수렌즈 비교샷'));
                return [...sec.querySelectorAll('img')].map(i => {
                  const r = i.getBoundingClientRect();
                  return {src: i.currentSrc.split('/').pop(), w: Math.round(r.width), h: Math.round(r.height),
                          ratio: +(r.width / r.height).toFixed(3)};
                });
              }"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-home-tablet-after.png', full_page=True)

        # ---------- 브랜드 가격표 ----------
        await page.goto(BASE + '#/prices?tab=brand', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        report['price_brand_chips'] = await page.evaluate(
            """() => [...document.querySelectorAll('[data-testid], div')].length ? null : null"""
        )
        report['price_chips'] = await page.evaluate(
            """() => [...document.querySelectorAll('button')]
                 .map(b => b.innerText.replace(/\\s+/g, ' ').trim())
                 .filter(t => /^(전체 브랜드|자이스|니콘|에실로|호야|케미|대명|토카이|소모)/.test(t))"""
        )
        report['price_item_count'] = await page.evaluate(
            "() => (document.body.innerText.match(/총\\s*([0-9]+)개 품목/) || [])[1]"
        )
        report['price_brand_count'] = await page.evaluate(
            "() => (document.body.innerText.match(/([0-9]+)개 브랜드/) || [])[1]"
        )
        report['price_products_in_dom'] = await page.evaluate(
            """() => {
                const names = new Set();
                document.querySelectorAll('[data-id]').forEach(el => {
                  const b = el.querySelector('span');
                  if (b) names.add(b.textContent.trim());
                });
                return [...names];
              }"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-brands-after.png', full_page=True)

        # ---------- 근시억제 가이드: 제품·가격 탭 ----------
        await page.goto(BASE + '#/guide/myopia', wait_until='networkidle')
        await page.wait_for_timeout(900)
        await page.get_by_role('tab', name='제품·가격').click()
        await page.wait_for_timeout(700)
        report['myopia_products'] = await page.evaluate(
            """() => (document.body.innerText.match(/스텔리스트[^\\n]*/g) || []).slice(0, 6)"""
        )
        report['myopia_prices_shown'] = await page.evaluate(
            """() => ['520,000원', '570,000원', '500,000원', '600,000원']
                     .filter(v => document.body.innerText.includes(v))"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-myopia-tablet.png', full_page=True)

        # ---------- 스와이프 ----------
        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_timeout(800)
        await swipe(cdp, 780, 220)  # 왼쪽으로 밀기 → 상담
        report['swipe_next_home'] = await page.evaluate("() => location.hash")
        await page.wait_for_timeout(500)
        await swipe(cdp, 780, 220)  # → 렌즈 가이드
        report['swipe_next_consult'] = await page.evaluate("() => location.hash")
        await swipe(cdp, 220, 780)  # 오른쪽으로 밀기 → 상담
        report['swipe_prev'] = await page.evaluate("() => location.hash")

        # 가로 스크롤 영역(브랜드 탭 줄)에서 시작한 밀기는 넘기지 않아야 함
        await page.goto(BASE + '#/prices?tab=brand', wait_until='networkidle')
        await page.wait_for_timeout(900)
        box = await page.evaluate(
            """() => {
                const el = [...document.querySelectorAll('div')].find(d =>
                  getComputedStyle(d).overflowX === 'auto' && d.scrollWidth > d.clientWidth + 10);
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return {x: r.x + r.width / 2, y: r.y + r.height / 2};
              }"""
        )
        report['hscroll_box'] = box
        if box:
            await swipe(cdp, box['x'] + 120, box['x'] - 120, y=box['y'])
            report['swipe_in_hscroll'] = await page.evaluate("() => location.hash")

        # 사진 비교 스테이지(.media-stage)에서 시작한 밀기도 넘기지 않아야 함
        await page.goto(BASE + '#/guide/polar', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        stage = await page.evaluate(
            """() => { const el = document.querySelector('.media-stage');
                       if (!el) return null; const r = el.getBoundingClientRect();
                       return {x: r.x + r.width / 2, y: r.y + r.height / 2}; }"""
        )
        report['stage_box'] = stage
        if stage:
            await swipe(cdp + 0 if False else cdp, stage['x'] + 100, stage['x'] - 140, y=stage['y'])
            report['swipe_on_stage'] = await page.evaluate("() => location.hash")

        # 가이드 상세에서 오른쪽으로 밀면 목록으로
        await page.goto(BASE + '#/guide/myopia', wait_until='networkidle')
        await page.wait_for_timeout(900)
        await swipe(cdp, 240, 800)
        report['swipe_guide_back'] = await page.evaluate("() => location.hash")

        report['console_errors'] = errors
        await browser.close()
    print(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())

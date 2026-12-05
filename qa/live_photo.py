"""라이브(gh-pages) 검증 + 최종 스크린샷.

사용: python3 qa/live_photo.py [출력폴더]
"""
import asyncio
import json
import os
import re
import sys
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/screenshots'
BASE = 'https://smilesun33.github.io/eyerecipe-consult/'


async def luma(page, index=0):
    return await page.evaluate(
        """(i) => {
        const c = document.querySelectorAll('canvas')[i];
        if (!c) return null;
        const t = document.createElement('canvas'); t.width = 80; t.height = 60;
        const x = t.getContext('2d'); x.drawImage(c, 0, 0, 80, 60);
        const d = x.getImageData(0, 0, 80, 60).data;
        let s = 0, n = 0;
        for (let k = 0; k < d.length; k += 4) { s += 0.2126*d[k] + 0.7152*d[k+1] + 0.0722*d[k+2]; n++; }
        return Math.round(s / n);
    }""",
        index,
    )


async def rgb(page, index, x, y):
    return await page.evaluate(
        """([i, x, y]) => {
        const c = document.querySelectorAll('canvas')[i];
        if (!c) return null;
        const t = document.createElement('canvas'); t.width = c.width; t.height = c.height;
        const g = t.getContext('2d'); g.drawImage(c, 0, 0);
        const d = g.getImageData(Math.round(c.width * x), Math.round(c.height * y), 1, 1).data;
        return [d[0], d[1], d[2]];
    }""",
        [index, x, y],
    )


async def main():
    os.makedirs(OUT, exist_ok=True)
    errors = []
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ---- iPad 가로 ----
        page = await browser.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(1800)
        report['brand-tag'] = await page.locator('text=니콘 · 트랜지션스 GEN S').count()
        report['gen-speed-visible'] = await page.get_by_text('GEN SPEED™').first.is_visible()
        report['overflow-land'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        report['luma-clear'] = await luma(page, 0)
        report['luma-tinted'] = await luma(page, 1)
        report['lens-clear'] = await rgb(page, 0, 0.30, 0.52)
        report['lens-tinted'] = await rgb(page, 1, 0.30, 0.52)
        await page.screenshot(path=f'{OUT}/51-photo-gen-s-diagonal.jpg')

        # 컬러·농도 바꾸면 착색면만 즉시 바뀌는지
        await page.get_by_role('button', name=re.compile('루비')).first.click()
        await page.wait_for_timeout(500)
        report['lens-ruby-uv85'] = await rgb(page, 1, 0.30, 0.52)
        await page.screenshot(path=f'{OUT}/52-photo-gen-s-ruby.jpg')
        await page.get_by_role('button', name='흐린 날').click()
        await page.wait_for_timeout(400)
        report['lens-ruby-uv55'] = await rgb(page, 1, 0.30, 0.52)
        await page.get_by_role('button', name='실내 · 투명').click()
        await page.wait_for_timeout(400)
        report['lens-indoor'] = await rgb(page, 1, 0.30, 0.52)
        report['luma-indoor'] = await luma(page, 1)

        # 대각선 드래그
        stage = page.locator('[aria-label="렌즈 착색 전후 비교"]')
        await stage.scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
        box = await stage.bounding_box()
        await page.mouse.move(box['x'] + box['width'] * 0.58, box['y'] + box['height'] * 0.5)
        await page.mouse.down()
        await page.wait_for_timeout(120)
        await page.mouse.move(box['x'] + box['width'] * 0.32, box['y'] + box['height'] * 0.5, steps=8)
        await page.mouse.up()
        await page.wait_for_timeout(300)
        report['split-after-drag'] = await stage.get_attribute('aria-valuenow')

        # 팔레트
        await page.get_by_role('tab', name='컬러 팔레트').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(700)
        report['mirror-visible'] = await page.get_by_text('스타일 미러 · 브라운 변색').count()
        report['overflow-palette'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await page.screenshot(path=f'{OUT}/53-photo-gen-s-palette.jpg')
        await page.get_by_role('button', name='사파이어 중간').click()
        await page.wait_for_timeout(400)
        report['palette-pick'] = await page.get_by_text('사파이어 · 중간').count()
        await page.screenshot(path=f'{OUT}/54-photo-gen-s-palette-pick.jpg')

        # 제품 비교
        await page.get_by_role('tab', name='제품 비교').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(600)
        report['compare-rows'] = await page.locator('table tbody tr').count()
        report['compare-xtractive'] = await page.get_by_text('Transitions XTRACTIVE').count()
        report['overflow-compare'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await page.screenshot(path=f'{OUT}/55-photo-gen-s-compare.jpg')
        await page.close()

        # ---- iPad 세로 ----
        port = await browser.new_page(viewport={'width': 768, 'height': 1024}, device_scale_factor=2)
        port.on('console', lambda m: errors.append(f'portrait {m.type}: {m.text}') if m.type == 'error' else None)
        port.on('pageerror', lambda e: errors.append(f'portrait pageerror: {e}'))
        await port.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await port.wait_for_timeout(1600)
        report['overflow-port'] = await port.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await port.screenshot(path=f'{OUT}/56-photo-gen-s-portrait.jpg')
        await port.get_by_role('tab', name='컬러 팔레트').click()
        await port.evaluate('() => window.scrollTo(0, 0)')
        await port.wait_for_timeout(600)
        await port.screenshot(path=f'{OUT}/57-photo-gen-s-portrait-palette.jpg')
        await port.get_by_role('tab', name='제품 비교').click()
        await port.evaluate('() => window.scrollTo(0, 0)')
        await port.wait_for_timeout(500)
        await port.screenshot(path=f'{OUT}/58-photo-gen-s-portrait-compare.jpg')
        await port.close()

        # ---- 모바일 ----
        m = await browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=3)
        m.on('console', lambda msg: errors.append(f'mobile {msg.type}: {msg.text}') if msg.type == 'error' else None)
        m.on('pageerror', lambda e: errors.append(f'mobile pageerror: {e}'))
        await m.goto(BASE + '#/guide/photochromic', wait_until='networkidle')
        await m.wait_for_timeout(1600)
        report['overflow-mobile'] = await m.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await m.screenshot(path=f'{OUT}/59-photo-gen-s-mobile.jpg')
        await m.get_by_role('tab', name='컬러 팔레트').click()
        await m.evaluate('() => window.scrollTo(0, 0)')
        await m.wait_for_timeout(600)
        await m.screenshot(path=f'{OUT}/60-photo-gen-s-mobile-palette.jpg')
        await m.get_by_role('tab', name='제품 비교').click()
        await m.evaluate('() => window.scrollTo(0, 0)')
        await m.wait_for_timeout(500)
        await m.screenshot(path=f'{OUT}/61-photo-gen-s-mobile-compare.jpg')
        await m.close()

        await browser.close()
    report['errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())

"""변색렌즈(GEN S) 가이드 로컬 검증 — dist 를 임시로 서빙하고 화면을 캡처합니다.

사용:
  python3 qa/check_photo.py [출력폴더]
"""
import asyncio
import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import sys
import tempfile
import threading
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'qa/out'
ROOT = tempfile.mkdtemp(prefix='serve-')
shutil.copytree('dist', os.path.join(ROOT, 'eyerecipe-consult'))
BASE = 'http://127.0.0.1:4173/eyerecipe-consult/'
PORT = 4173


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()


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


async def rgb_at(page, index, x, y):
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
    serve()
    errors = []
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        await page.goto(BASE + '#/guide/photochromic')
        await page.wait_for_timeout(1600)
        report['overflow-land'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        report['canvases'] = await page.locator('canvas').count()
        report['luma-clear-canvas0'] = await luma(page, 0)
        report['luma-tinted-canvas1'] = await luma(page, 1)
        report['lens-center-clear'] = await rgb_at(page, 0, 0.30, 0.52)
        report['lens-center-tinted'] = await rgb_at(page, 1, 0.30, 0.52)
        await page.screenshot(path=f'{OUT}/a1-land-glasses-diagonal.jpg')
        await page.screenshot(path=f'{OUT}/a2-land-full.jpg', full_page=True)

        # 컬러·농도 변경 → 착색 캔버스만 바뀌는지
        await page.get_by_role('button', name=re.compile('루비')).first.click()
        await page.wait_for_timeout(500)
        report['ruby-uv85-center'] = await rgb_at(page, 1, 0.30, 0.52)
        await page.screenshot(path=f'{OUT}/a3-land-ruby.jpg')

        await page.get_by_role('button', name='흐린 날').click()
        await page.wait_for_timeout(500)
        report['ruby-uv55-center'] = await rgb_at(page, 1, 0.30, 0.52)
        await page.screenshot(path=f'{OUT}/a4-land-ruby-cloudy.jpg')

        # 대각선 드래그
        stage_el = page.locator('[aria-label="렌즈 착색 전후 비교"]')
        await stage_el.scroll_into_view_if_needed()
        await page.wait_for_timeout(400)
        box = await stage_el.bounding_box()
        if box:
            await page.mouse.move(box['x'] + box['width'] * 0.58, box['y'] + box['height'] * 0.5)
            await page.mouse.down()
            await page.wait_for_timeout(120)
            await page.mouse.move(box['x'] + box['width'] * 0.32, box['y'] + box['height'] * 0.5, steps=8)
            await page.mouse.up()
            await page.wait_for_timeout(400)
            report['split-after-drag'] = await page.locator('[aria-label="렌즈 착색 전후 비교"]').get_attribute('aria-valuenow')
            await page.screenshot(path=f'{OUT}/a5-land-drag.jpg')

        # 나란히 보기
        await page.get_by_role('button', name='나란히').click()
        await page.wait_for_timeout(600)
        report['canvases-side'] = await page.locator('canvas').count()
        await page.screenshot(path=f'{OUT}/a6-land-side.jpg')

        # 팔레트 탭
        await page.get_by_role('tab', name='컬러 팔레트').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(700)
        report['overflow-palette'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await page.screenshot(path=f'{OUT}/a7-land-palette.jpg')
        await page.screenshot(path=f'{OUT}/a8-land-palette-full.jpg', full_page=True)

        # 팔레트에서 사파이어 중간 탭
        await page.get_by_role('button', name='사파이어 중간').click()
        await page.wait_for_timeout(500)
        report['palette-picked'] = await page.locator('text=사파이어').first.is_visible()
        await page.screenshot(path=f'{OUT}/a9-land-palette-sapphire.jpg')
        await page.get_by_role('button', name='안경에 적용된 모습').click()
        await page.wait_for_timeout(900)
        report['back-to-glasses'] = await page.locator('canvas').count()
        report['sapphire-uv55'] = await rgb_at(page, 1, 0.30, 0.52)
        await page.screenshot(path=f'{OUT}/a10-land-sapphire.jpg')

        # 보이는 풍경
        await page.get_by_role('tab', name='보이는 풍경').click()
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}/a11-land-scene.jpg')

        # 제품 비교
        await page.get_by_role('tab', name='제품 비교').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(700)
        report['overflow-compare'] = await page.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        report['compare-table'] = await page.locator('table').count()
        await page.screenshot(path=f'{OUT}/a12-land-compare.jpg')
        await page.screenshot(path=f'{OUT}/a13-land-compare-full.jpg', full_page=True)

        # 태블릿 세로
        port = await browser.new_page(viewport={'width': 768, 'height': 1024}, device_scale_factor=2)
        port.on('pageerror', lambda e: errors.append(f'portrait pageerror: {e}'))
        port.on('console', lambda m: errors.append(f'portrait {m.type}: {m.text}') if m.type == 'error' else None)
        await port.goto(BASE + '#/guide/photochromic')
        await port.wait_for_timeout(1500)
        report['overflow-port'] = await port.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await port.screenshot(path=f'{OUT}/b1-port-glasses.jpg')
        await port.get_by_role('tab', name='컬러 팔레트').click()
        await port.evaluate('() => window.scrollTo(0, 0)')
        await port.wait_for_timeout(700)
        report['overflow-port-palette'] = await port.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await port.screenshot(path=f'{OUT}/b2-port-palette.jpg')
        await port.get_by_role('tab', name='제품 비교').click()
        await port.evaluate('() => window.scrollTo(0, 0)')
        await port.wait_for_timeout(600)
        await port.screenshot(path=f'{OUT}/b3-port-compare.jpg')
        await port.close()

        # 모바일
        m = await browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=3)
        m.on('pageerror', lambda e: errors.append(f'mobile pageerror: {e}'))
        m.on('console', lambda msg: errors.append(f'mobile {msg.type}: {msg.text}') if msg.type == 'error' else None)
        await m.goto(BASE + '#/guide/photochromic')
        await m.wait_for_timeout(1500)
        report['overflow-mobile'] = await m.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await m.screenshot(path=f'{OUT}/c1-mobile-glasses.jpg')
        await m.screenshot(path=f'{OUT}/c2-mobile-full.jpg', full_page=True)
        await m.get_by_role('tab', name='컬러 팔레트').click()
        await m.evaluate('() => window.scrollTo(0, 0)')
        await m.wait_for_timeout(700)
        report['overflow-mobile-palette'] = await m.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await m.screenshot(path=f'{OUT}/c3-mobile-palette.jpg')
        await m.screenshot(path=f'{OUT}/c4-mobile-palette-full.jpg', full_page=True)
        await m.get_by_role('tab', name='제품 비교').click()
        await m.evaluate('() => window.scrollTo(0, 0)')
        await m.wait_for_timeout(600)
        report['overflow-mobile-compare'] = await m.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
        await m.screenshot(path=f'{OUT}/c5-mobile-compare.jpg')
        await m.close()

        await page.close()
        await browser.close()

    report['errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=2))
    shutil.rmtree(ROOT, ignore_errors=True)


asyncio.run(main())

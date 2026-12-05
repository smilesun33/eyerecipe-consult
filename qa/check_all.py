"""전체 화면 로컬 검증 — dist 를 임시 서빙하고 주요 화면을 캡처합니다."""
import asyncio
import functools
import http.server
import json
import os
import shutil
import socketserver
import sys
import tempfile
import threading
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'qa/out'
ROOT = tempfile.mkdtemp(prefix='serve-')
shutil.copytree('dist', os.path.join(ROOT, 'eyerecipe-consult'))
BASE = 'http://127.0.0.1:4175/eyerecipe-consult/'
PORT = 4175


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()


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

        async def shot(name, path, wait=1200, full=False, scroll_top=True):
            await page.goto(BASE + path, wait_until='networkidle')
            if scroll_top:
                await page.evaluate('() => window.scrollTo(0, 0)')
            await page.wait_for_timeout(wait)
            report[f'overflow-{name}'] = await page.evaluate(
                '() => document.documentElement.scrollWidth - document.documentElement.clientWidth'
            )
            await page.screenshot(path=f'{OUT}/{name}.jpg', full_page=full)

        await shot('p1-basic-cards', '#/prices')
        await page.screenshot(path=f'{OUT}/p1-basic-full.jpg', full_page=True)
        await page.get_by_role('tab', name='표로 보기').click()
        await page.evaluate('() => window.scrollTo(0, 0)')
        await page.wait_for_timeout(600)
        report['basic-table-rows'] = await page.locator('table.tbl tbody tr').count()
        await page.screenshot(path=f'{OUT}/p2-basic-table.jpg')

        await shot('p3-brand-nikon', '#/prices?tab=brand&brand=nikon')
        report['nikon-items'] = await page.locator('article[data-id]').count()
        await shot('p4-brand-essilor', '#/prices?tab=brand&brand=essilor')

        await shot('g1-surface-triple', '#/guide/surface')
        await page.get_by_role('tab', name='3단 비교').click()
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/g1b-surface-triple.jpg')

        await shot('g2-blue-relief', '#/guide/blue')
        await page.get_by_role('tab', name='피로완화 (BLUV+)').click()
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/g2b-blue-relief.jpg')

        await shot('g3-office', '#/guide/office', full=True)
        await shot('g4-myopia', '#/guide/myopia', full=True)
        await shot('g5-photochromic', '#/guide/photochromic')
        await shot('g6-home', '#/')
        await shot('g7-guides', '#/guides')

        m = await browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=3)
        m.on('console', lambda msg: errors.append(f'mobile {msg.type}: {msg.text}') if msg.type == 'error' else None)
        m.on('pageerror', lambda e: errors.append(f'mobile pageerror: {e}'))
        for name, path in [
            ('m1-basic', '#/prices'),
            ('m2-surface', '#/guide/surface'),
            ('m3-office', '#/guide/office'),
            ('m4-photo', '#/guide/photochromic'),
        ]:
            await m.goto(BASE + path, wait_until='networkidle')
            await m.wait_for_timeout(1400)
            report[f'overflow-{name}'] = await m.evaluate(
                '() => document.documentElement.scrollWidth - document.documentElement.clientWidth'
            )
            await m.screenshot(path=f'{OUT}/{name}.jpg', full_page=True)
        await m.close()

        await page.close()
        await browser.close()
    report['errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=2))
    shutil.rmtree(ROOT, ignore_errors=True)


asyncio.run(main())

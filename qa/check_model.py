"""새 모델 컷(gen-s-model.jpg)의 렌즈 좌표 검증 — 로컬 dist 를 서빙하고 스테이지를 캡처합니다.

사용:
  python3 qa/check_model.py [출력폴더]
"""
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
BASE = 'http://127.0.0.1:4174/eyerecipe-consult/'
PORT = 4174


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
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1180, 'height': 900}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        await page.goto(BASE + '#/guide/photochromic')
        await page.wait_for_timeout(1800)
        stage = page.locator('[aria-label="렌즈 착색 전후 비교"]')
        await stage.scroll_into_view_if_needed()
        await page.wait_for_timeout(600)

        await page.get_by_role('button', name='사파이어').first.click()
        await page.wait_for_timeout(600)
        await stage.screenshot(path=f'{OUT}/m1-sapphire-58.jpg')

        # 분할선을 46% 로 밀어 오른쪽 렌즈가 반투명/착색 경계에 걸치게
        box = await stage.bounding_box()
        if box:
            await page.mouse.move(box['x'] + box['width'] * 0.58, box['y'] + box['height'] * 0.5)
            await page.mouse.down()
            await page.mouse.move(box['x'] + box['width'] * 0.50, box['y'] + box['height'] * 0.5, steps=6)
            await page.mouse.up()
            await page.wait_for_timeout(500)
        await stage.screenshot(path=f'{OUT}/m2-sapphire-50.jpg')

        # 진한 그레이
        await page.get_by_role('button', name='그레이').first.click()
        await page.wait_for_timeout(500)
        await stage.screenshot(path=f'{OUT}/m3-grey-50.jpg')

        # 나란히 보기
        await page.get_by_role('button', name='나란히').click()
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/m4-side.jpg')

        await page.get_by_role('button', name='대각선 비교').click()
        await page.wait_for_timeout(500)

        print(json.dumps({'errors': errors, 'canvases': await page.locator('canvas').count()}, ensure_ascii=False))
        await browser.close()


asyncio.run(main())

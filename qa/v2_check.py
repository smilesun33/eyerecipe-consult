"""아이레시피 6대 카테고리 개편 — 로컬 빌드 검증 + 스크린샷 (태블릿 1024x768)."""
import asyncio
import json
import os
import subprocess
import sys
import time

from playwright.async_api import async_playwright

ROOT = '/workspace/projects/eyerecipe-consult'
OUT = '/workspace/downloads'
PORT = 4318
BASE = f'http://127.0.0.1:{PORT}/eyerecipe-consult/'
NODE_BIN = '/workspace/tools/node/bin'


def start_server():
    env = dict(os.environ)
    env['PATH'] = NODE_BIN + ':' + env.get('PATH', '')
    return subprocess.Popen(
        [f'{NODE_BIN}/node', f'{ROOT}/node_modules/vite/bin/vite.js', 'preview', '--port', str(PORT), '--strictPort', '--host', '127.0.0.1'],
        cwd=ROOT,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.STDOUT,
    )


async def main():
    os.makedirs(OUT, exist_ok=True)
    srv = start_server()
    time.sleep(2.5)
    report = {}
    errors = []
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch()
            ctx = await browser.new_context(
                viewport={'width': 1024, 'height': 768}, device_scale_factor=2, has_touch=True, is_mobile=False
            )
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

            await page.goto(BASE, wait_until='networkidle')
            await page.wait_for_timeout(800)
            await page.screenshot(path=f'{OUT}/eyerecipe-v2-home.png')

            cards = await page.evaluate(
                """() => [...document.querySelectorAll('[data-testid=home-categories] [data-category]')]
                     .map(b => ({id: b.dataset.category, text: b.innerText.replace(/\\s+/g,' ').trim(),
                                 top: Math.round(b.getBoundingClientRect().top),
                                 left: Math.round(b.getBoundingClientRect().left),
                                 w: Math.round(b.getBoundingClientRect().width)}))"""
            )
            report['home_cards'] = cards
            rows = {}
            for c in cards:
                rows.setdefault(c['top'], 0)
                rows[c['top']] += 1
            report['home_grid_rows'] = rows
            report['home_tabs'] = await page.evaluate(
                """() => [...document.querySelectorAll('header nav button')].map(b => b.innerText.trim())"""
            )
            report['home_marking_widget'] = await page.evaluate(
                """() => document.body.innerText.includes('렌즈 숨김마킹 검색') && !!document.querySelector('input[aria-label*="숨김마킹"]')"""
            )

            # 카테고리 6개 순회
            pages = {}
            for cid in ['basic', 'double', 'function', 'progressive', 'special', 'myopia']:
                await page.goto(BASE, wait_until='networkidle')
                await page.wait_for_timeout(250)
                await page.evaluate(
                    f"""() => document.querySelector('[data-category="{cid}"]').click()"""
                )
                await page.wait_for_timeout(600)
                pages[cid] = await page.evaluate(
                    """() => ({
                        hash: location.hash,
                        h1: document.querySelector('h1')?.innerText.trim(),
                        lines: document.querySelectorAll('[data-line]').length,
                        specials: document.querySelectorAll('[data-special]').length,
                        cats: [...document.querySelectorAll('[data-cat]')].length,
                        text: document.body.innerText.replace(/\\s+/g,' ').slice(0, 220),
                    })"""
                )
            report['pages'] = pages

            # 기본렌즈: 굴절률 비교표 시트
            await page.goto(BASE + '#/lens/basic', wait_until='networkidle')
            await page.wait_for_timeout(500)
            report['basic_table_rows'] = await page.evaluate(
                "() => document.querySelectorAll('table.tbl tbody tr').length"
            )
            await page.evaluate("""() => document.querySelector('[data-line="kr"] button[class*="border-[var(--line-2)]"]').click()""")
            await page.wait_for_timeout(600)
            report['basic_compare_open'] = await page.evaluate(
                """() => ({ open: !!document.querySelector('.cmp-tbl'),
                            cols: document.querySelectorAll('.cmp-tbl thead .cmp-col').length,
                            price: document.querySelector('.cmp-tbl .cmp-price')?.innerText })"""
            )
            await page.keyboard.press('Escape')
            await page.wait_for_timeout(400)
            await page.screenshot(path=f'{OUT}/eyerecipe-v2-basic.png')

            # 누진다초점: 니콘 탭 + 아사히/토니폼 틀
            await page.goto(BASE + '#/lens/progressive', wait_until='networkidle')
            await page.wait_for_timeout(800)
            await page.screenshot(path=f'{OUT}/eyerecipe-v2-progressive.png')
            report['progressive_nikon'] = await page.evaluate(
                """() => ({ cards: document.querySelectorAll('[data-line]').length,
                            first: document.querySelector('[data-line]')?.innerText.replace(/\\s+/g,' ').trim().slice(0,160),
                            tabs: [...document.querySelectorAll('[data-brand-tab]')].map(b => b.innerText.replace(/\\s+/g,' ').trim()) })"""
            )
            await page.evaluate("""() => document.querySelector('[data-brand-tab="asahi"]').click()""")
            await page.wait_for_timeout(500)
            report['progressive_asahi'] = await page.evaluate(
                """() => document.body.innerText.includes('카탈로그 사진 준비 중 (업데이트 예정)')"""
            )
            await page.screenshot(path=f'{OUT}/eyerecipe-v2-progressive-asahi.png')
            await page.evaluate("""() => document.querySelector('[data-brand-tab="toniform"]').click()""")
            await page.wait_for_timeout(400)
            report['progressive_toniform'] = await page.evaluate(
                """() => document.body.innerText.includes('토니폼 카탈로그') && document.body.innerText.includes('카탈로그 사진 준비 중 (업데이트 예정)')"""
            )

            # 특수렌즈 → 가디언 가이드
            await page.goto(BASE + '#/lens/special', wait_until='networkidle')
            await page.wait_for_timeout(700)
            report['special_count'] = await page.evaluate("() => document.querySelectorAll('[data-special]').length")
            await page.screenshot(path=f'{OUT}/eyerecipe-v2-special.png')
            await page.evaluate("""() => document.querySelector('[data-special="guardian"] button').click()""")
            await page.wait_for_timeout(900)
            report['guardian'] = await page.evaluate(
                """() => ({ hash: location.hash, h1: document.querySelector('h1')?.innerText.trim(),
                            canvas: document.querySelectorAll('canvas').length })"""
            )
            await page.screenshot(path=f'{OUT}/eyerecipe-v2-guardian.png')

            # 근시억제 카드 → 가이드로 바로
            await page.goto(BASE, wait_until='networkidle')
            await page.wait_for_timeout(300)
            await page.evaluate("""() => document.querySelector('[data-category="myopia"]').click()""")
            await page.wait_for_timeout(700)
            report['myopia_route'] = await page.evaluate("() => ({hash: location.hash, h1: document.querySelector('h1')?.innerText.trim()})")

            # 기존 탭 유지 + 좌우 스와이프(카테고리 화면에서 다음 탭으로)
            cdp = await ctx.new_cdp_session(page)
            await page.goto(BASE + '#/lens/basic', wait_until='networkidle')
            await page.wait_for_timeout(300)

            async def swipe(x0, x1, y=420, steps=8):
                touch = lambda x: [{'x': x, 'y': y, 'id': 1, 'radiusX': 8, 'radiusY': 8, 'force': 1}]
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': touch(x0)})
                for i in range(1, steps + 1):
                    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': touch(x0 + (x1 - x0) * i / steps)})
                    await asyncio.sleep(0.012)
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                await page.wait_for_timeout(500)

            await swipe(760, 240)
            report['swipe_from_lens'] = await page.evaluate("() => location.hash")

            # 기존 가격표·가이드·마킹 화면 유지
            await page.goto(BASE + '#/prices', wait_until='networkidle')
            await page.wait_for_timeout(600)
            report['prices_sections'] = await page.evaluate(
                "() => [...document.querySelectorAll('section h2')].map(h => h.innerText.trim())"
            )
            await page.goto(BASE + '#/guides', wait_until='networkidle')
            await page.wait_for_timeout(500)
            report['guides_count'] = await page.evaluate("() => document.body.innerText.includes('가디언렌즈')")
            await page.goto(BASE + '#/markings', wait_until='networkidle')
            await page.wait_for_timeout(500)
            report['markings_ok'] = await page.evaluate("() => document.body.innerText.includes('숨김마킹')")

            await page.wait_for_timeout(300)
            await browser.close()
    finally:
        srv.terminate()
        try:
            srv.wait(timeout=5)
        except Exception:
            srv.kill()

    report['console_errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=1))


asyncio.run(main())

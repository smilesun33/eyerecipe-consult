"""홈 위젯 검색 · 가로 스크롤 충돌 · 첫/마지막 탭 경계 확인."""
import asyncio
import json
from playwright.async_api import async_playwright

BASE = 'https://smilesun33.github.io/eyerecipe-consult/'


async def swipe(cdp, x0, x1, y=420, steps=8):
    t = lambda x: [{'x': x, 'y': y, 'id': 1, 'radiusX': 8, 'radiusY': 8, 'force': 1}]
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': t(x0)})
    for i in range(1, steps + 1):
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': t(x0 + (x1 - x0) * i / steps)})
        await asyncio.sleep(0.012)
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await asyncio.sleep(0.45)


async def main():
    rep = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1024, 'height': 768}, has_touch=True)
        page = await ctx.new_page()
        cdp = await ctx.new_cdp_session(page)
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))

        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_timeout(800)
        rep['home_drive_img'] = await page.evaluate("()=>!!document.querySelector('img[src*=\"drive-night\"]')")
        rep['home_mark_widget'] = await page.evaluate("()=>!!document.querySelector('input[placeholder*=\"마킹 코드\"]')")

        # 홈 위젯으로 실제 검색
        await page.fill('input[placeholder*="마킹 코드"]', 'CV60')
        await page.get_by_role('button', name='마킹 찾기').click()
        await page.wait_for_timeout(900)
        rep['home_search_hash'] = await page.evaluate('location.hash')
        rep['home_search_results'] = await page.evaluate(
            "()=>(document.body.innerText.match(/코드 검색 결과\\s*\\d+건/)||[''])[0]"
        )

        # 가격표 '표로 보기' 의 가로 스크롤 영역에서 시작한 밀기
        await page.goto(BASE + '#/prices?tab=brand', wait_until='networkidle')
        await page.wait_for_timeout(900)
        await page.get_by_role('tab', name='표로 보기').click()
        await page.wait_for_timeout(700)
        box = await page.evaluate(
            """()=>{const els=[...document.querySelectorAll('div')].filter(d=>{const s=getComputedStyle(d);
              return (s.overflowX==='auto'||s.overflowX==='scroll')&&d.scrollWidth>d.clientWidth+10;});
              if(!els.length) return null; const r=els[0].getBoundingClientRect();
              return {x:r.x+r.width/2, y:r.y+Math.min(160, r.height/2), sw:els[0].scrollWidth, cw:els[0].clientWidth};}"""
        )
        rep['hscroll_box'] = box
        if box:
            await swipe(cdp, box['x'] + 120, box['x'] - 120, y=box['y'])
            rep['hash_after_hscroll_swipe'] = await page.evaluate('location.hash')
            rep['hscroll_offset'] = await page.evaluate(
                """()=>{const els=[...document.querySelectorAll('div')].filter(d=>{const s=getComputedStyle(d);
                   return (s.overflowX==='auto'||s.overflowX==='scroll')&&d.scrollWidth>d.clientWidth+10;});
                   return els[0] ? els[0].scrollLeft : null;}"""
            )

        # 첫 탭에서 오른쪽 / 마지막 탭에서 왼쪽
        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_timeout(700)
        await swipe(cdp, 250, 800)
        rep['swipe_at_first_tab'] = await page.evaluate('location.hash')
        await page.goto(BASE + '#/markings', wait_until='networkidle')
        await page.wait_for_timeout(700)
        await swipe(cdp, 800, 200)
        rep['swipe_at_last_tab'] = await page.evaluate('location.hash')

        # 짧은 터치(이동 20px)는 넘기지 않음
        await page.goto(BASE + '#/consult', wait_until='networkidle')
        await page.wait_for_timeout(700)
        await swipe(cdp, 500, 520, y=500)
        rep['short_move'] = await page.evaluate('location.hash')

        rep['page_errors'] = errs
        print(json.dumps(rep, ensure_ascii=False, indent=1))
        await b.close()


asyncio.run(main())

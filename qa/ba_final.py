"""A안(컬러 밴드형) 비교 화면 + 시뮬레이터 + 인포그래픽 QA — 태블릿 가로 1194×834."""
import asyncio
import json

from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8099/eyerecipe-consult/'
OUT = '/workspace/downloads'


async def main():
    errors = []
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        # ① 비교 A안
        await page.goto(BASE + '#/compare?cat=progressive', wait_until='networkidle')
        await page.wait_for_timeout(900)
        info['overflow'] = await page.evaluate(
            "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
        )
        info['scrollH'] = await page.evaluate('() => document.documentElement.scrollHeight')
        info['gaugeH'] = await page.evaluate(
            "() => { const t = document.querySelector('.dx-gauge .track'); return t ? t.getBoundingClientRect().height : null }"
        )
        info['sideA'] = await page.evaluate(
            "() => { const c = document.querySelector('.dx-provide'); return null }"
        )
        info['cards'] = await page.evaluate(
            """() => [...document.querySelectorAll('.dx-card')].map(c => {
                const r = c.getBoundingClientRect();
                const head = c.querySelector('.dx-head');
                return {side: c.dataset.side, top: Math.round(r.top), bottom: Math.round(r.bottom),
                        h: Math.round(r.height), headBg: head ? getComputedStyle(head).backgroundImage.slice(0, 60) : null};
            })"""
        )
        info['price'] = await page.evaluate(
            """() => [...document.querySelectorAll('.dx-tbl td.sale button')].slice(0, 4).map(b => b.textContent.trim())"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-compare.png')

        # 단위 토글 → 원
        await page.click('.dx-unit button:nth-child(2)')
        await page.wait_for_timeout(350)
        info['priceWon'] = await page.evaluate(
            """() => [...document.querySelectorAll('.dx-tbl td.sale button')].slice(0, 4).map(b => b.textContent.trim())"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-compare-won.png')
        await page.click('.dx-unit button:nth-child(1)')
        await page.wait_for_timeout(250)

        # 할인율 칩 30
        await page.click('.dx-disc button:nth-of-type(4)')
        await page.wait_for_timeout(400)
        info['priceDisc30'] = await page.evaluate(
            """() => [...document.querySelectorAll('.dx-tbl td.sale button')].slice(0, 4).map(b => b.textContent.trim())"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-compare-disc.png')
        await page.click('.dx-disc button:nth-of-type(1)')
        await page.wait_for_timeout(250)

        # 펜 메모 ON → 상단 도구 바
        await page.click('text=펜 메모')
        await page.wait_for_timeout(400)
        info['penBar'] = await page.evaluate(
            "() => !!document.querySelector('.dx-penbar') && [...document.querySelectorAll('.dx-swatch')].length"
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-pen.png')
        await page.click('text=펜 메모 끄기')
        await page.wait_for_timeout(300)

        # ② 시야 시뮬레이터
        await page.goto(BASE + '#/guide/progressive', wait_until='networkidle')
        await page.wait_for_timeout(1500)
        info['simOverflow'] = await page.evaluate(
            "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
        )
        info['simChips'] = await page.evaluate(
            """() => [...document.querySelectorAll('.sim-index[data-on="true"]')].map(b => ({t: b.textContent.trim(), bg: getComputedStyle(b).backgroundColor}))"""
        )
        info['addOff'] = await page.evaluate(
            "() => document.querySelectorAll('.sim-off').length"
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-sim.png')
        # 단초점 모드 — 상단 모드 탭(.sim-tab)만 누릅니다(등급 칩에도 '단초점'이 있음)
        await page.click('.sim-tab:has-text("단초점")')
        await page.wait_for_timeout(900)
        info['addOffSingle'] = await page.evaluate(
            """() => { const el = document.querySelector('.sim-off'); return el ? getComputedStyle(el).opacity : null }"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-sim-single.png')

        # ③ 인포그래픽 교체 화면 (누진)
        await page.goto(BASE + '#/lens/progressive', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        info['guideImgs'] = await page.evaluate(
            """() => [...document.querySelectorAll('[data-infographic] img')].map(i => ({src: i.getAttribute('src'), w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height), nat: i.naturalWidth}))"""
        )
        info['guideOverflow'] = await page.evaluate(
            "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-guide.png')
        await page.evaluate("() => { const el = document.querySelector('[data-infographic]'); el.scrollIntoView({block:'center'}); }")
        await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-guide2.png')

        # 1080×810
        page2 = await ctx.new_page()
        await page2.set_viewport_size({'width': 1080, 'height': 810})
        await page2.goto(BASE + '#/compare?cat=progressive', wait_until='networkidle')
        await page2.wait_for_timeout(800)
        info['ov1080'] = await page2.evaluate(
            "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
        )
        info['h1080'] = await page2.evaluate('() => document.documentElement.scrollHeight')
        await page2.screenshot(path=f'{OUT}/eyerecipe-b-final-compare-1080.png')

        print(json.dumps({'errors': errors, **info}, ensure_ascii=False, indent=1))
        await b.close()


asyncio.run(main())

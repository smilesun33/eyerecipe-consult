"""배포된 라이브 사이트 검증 — 태블릿 가로 1194×834에서 3장 촬영 + 콘솔 오류·넘침 점검."""
import asyncio
import json

from playwright.async_api import async_playwright

BASE = 'https://smilesun33.github.io/eyerecipe-consult/'
OUT = '/workspace/downloads'


async def main():
    errors = []
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        # ① 비교 — A안 컬러 밴드형
        await page.goto(BASE + '#/compare?cat=progressive', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        out['compare'] = await page.evaluate(
            """() => ({
              ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              scrollH: document.documentElement.scrollHeight,
              innerH: window.innerHeight,
              gaugeH: document.querySelector('.dx-gauge .track')?.getBoundingClientRect().height,
              sides: [...document.querySelectorAll('.dx-card')].map(c => c.dataset.side),
              price: [...document.querySelectorAll('.dx-tbl td.sale button')].slice(0,3).map(b => b.textContent.trim()),
              broken: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src')),
              hash: document.querySelector('script[type=module]')?.getAttribute('src')
            })"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-compare.png')

        # ② 시야 시뮬레이터
        await page.goto(BASE + '#/guide/progressive', wait_until='networkidle')
        await page.wait_for_timeout(1800)
        out['sim'] = await page.evaluate(
            """() => ({
              ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              chips: [...document.querySelectorAll('.sim-index[data-on="true"]')].map(b => getComputedStyle(b).backgroundColor),
              zones: document.querySelectorAll('.sim-zone').length,
              canvas: !!document.querySelector('canvas')
            })"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-sim.png')

        # ③ 인포그래픽 교체 화면
        await page.goto(BASE + '#/lens/progressive', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.evaluate("() => { const el = document.querySelector('[data-infographic]'); el && el.scrollIntoView({block:'center'}); }")
        await page.wait_for_timeout(600)
        out['guide'] = await page.evaluate(
            """() => ({
              ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              imgs: [...document.querySelectorAll('[data-infographic] img')].map(i => ({src: i.getAttribute('src').split('/').pop(), ok: i.complete && i.naturalWidth > 0, w: Math.round(i.getBoundingClientRect().width)})),
              paper: [...document.images].map(i => i.getAttribute('src')).filter(s => s && /prog-(entry|first|move|power|advance|master|ultimate|wide)|varilux-prog-liberty|nikon-office|varilux-office|asahi-office|eyezen-(compare|dualoptim|focus|k)|myopia-(eye|halt|lightsan)|relief-|monovision-compare\.jpg|gen-s-tech/.test(s))
            })"""
        )
        await page.screenshot(path=f'{OUT}/eyerecipe-b-final-guide.png')

        print(json.dumps({'errors': errors, **out}, ensure_ascii=False, indent=1))
        await b.close()


asyncio.run(main())

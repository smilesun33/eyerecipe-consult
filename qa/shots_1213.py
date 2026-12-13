"""최종 라이브 스크린샷 — 태블릿 1024x768 기준(2x).

- downloads/eyerecipe-home-tablet-after.png : 홈(히어로 숨김마킹 위젯 + 비교샷 카드)
- downloads/eyerecipe-brands-after.png       : 브랜드별 가격표(3사)
- downloads/eyerecipe-myopia-tablet.png      : 근시억제 가이드 제품·가격 탭
"""
import asyncio
import json
import os
from playwright.async_api import async_playwright

OUT = '/workspace/downloads'
BASE = 'https://smilesun33.github.io/eyerecipe-consult/'


async def settle(page):
    """이미지 디코딩까지 기다립니다."""
    await page.evaluate(
        """async () => {
            const wait = ms => new Promise(r => setTimeout(r, ms));
            window.scrollTo(0, document.body.scrollHeight);
            await wait(400);
            window.scrollTo(0, 0);
            await Promise.race([
              Promise.all([...document.images].map(i => i.complete ? 0 :
                  new Promise(res => { i.onload = i.onerror = res; }))),
              wait(2500),
            ]);
            await wait(300);
        }"""
    )


async def main():
    rep = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page = await ctx.new_page()
        errs = []
        page.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))

        # 홈
        await page.goto(BASE, wait_until='networkidle')
        await settle(page)
        # 전체 페이지 캡처에서 sticky 헤더가 본문을 덮지 않도록 캡처 동안만 고정을 풉니다.
        await page.add_style_tag(content='header{position:static !important}')
        await page.screenshot(path=f'{OUT}/eyerecipe-home-tablet-after.png', full_page=True)
        rep['home_imgs'] = await page.evaluate(
            """() => {
                const sec = [...document.querySelectorAll('section')].find(s => s.textContent.includes('특수렌즈 비교샷'));
                return [...sec.querySelectorAll('img')].map(i => {
                  const r = i.getBoundingClientRect();
                  return {f: i.currentSrc.split('/').pop(), w: Math.round(r.width), h: Math.round(r.height),
                          ratio: +(r.width / r.height).toFixed(3), loaded: i.complete && i.naturalWidth > 0};
                });
              }"""
        )
        rep['home_hero_has_mark_widget'] = await page.evaluate(
            "() => !!document.querySelector('input[placeholder*=\"마킹 코드\"]')"
        )
        # 브랜드 가격표 (뷰포트 컷 — 칩 + 품목 카드가 함께 보이도록)
        await page.goto(BASE + '#/prices?tab=brand', wait_until='networkidle')
        await settle(page)
        await page.screenshot(path=f'{OUT}/eyerecipe-brands-after.png')
        rep['brand_chips'] = await page.evaluate(
            """() => [...document.querySelectorAll('button')].map(b => b.innerText.replace(/\\s+/g,' ').trim())
                 .filter(t => /^(전체 브랜드|자이스|니콘|에실로|호야|케미|대명|토카이|소모)/.test(t))"""
        )
        rep['counts'] = await page.evaluate(
            """() => ({items: (document.body.innerText.match(/총\\s*([0-9]+)개 품목/)||[])[1],
                       brands: (document.body.innerText.match(/([0-9]+)개 브랜드/)||[])[1]})"""
        )
        # 근시억제 가이드 — 제품·가격 탭
        await page.goto(BASE + '#/guide/myopia', wait_until='networkidle')
        await settle(page)
        await page.get_by_role('tab', name='제품·가격').click()
        await page.wait_for_timeout(700)
        await settle(page)
        await page.add_style_tag(content='header{position:static !important}')
        await page.screenshot(path=f'{OUT}/eyerecipe-myopia-tablet.png', full_page=True)
        rep['myopia_tab_text'] = await page.evaluate(
            """() => (document.body.innerText.match(/(52만|520,000원|570,000원|500,000원|600,000원)/g) || [])"""
        )
        rep['errors'] = errs
        await b.close()
    print(json.dumps(rep, ensure_ascii=False, indent=1))


asyncio.run(main())

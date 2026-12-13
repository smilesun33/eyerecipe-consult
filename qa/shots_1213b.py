"""태블릿(1024) 홈 · 가격표 · 근시억제 가이드 최종 스크린샷.

페이지 전체 높이에 맞춘 뷰포트로 한 번에 캡처해 이어붙임 자국 없이 저장합니다.
"""
import asyncio
import json
from playwright.async_api import async_playwright

OUT = '/workspace/downloads'
BASE = 'https://smilesun33.github.io/eyerecipe-consult/'


async def settle(page):
    await page.evaluate(
        """async () => {
            const wait = ms => new Promise(r => setTimeout(r, ms));
            window.scrollTo(0, document.body.scrollHeight); await wait(350);
            window.scrollTo(0, 0);
            await Promise.race([
              Promise.all([...document.images].map(i => i.complete ? 0 :
                  new Promise(res => { i.onload = i.onerror = res; }))), wait(2500)]),
            await wait(300);
        }"""
    )


async def capture(page, path):
    h = await page.evaluate('() => Math.ceil(document.documentElement.scrollHeight)')
    await page.set_viewport_size({'width': 1024, 'height': min(h, 3200)})
    await page.wait_for_timeout(600)
    await page.screenshot(path=path)


async def main():
    rep = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page = await ctx.new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))

        await page.goto(BASE, wait_until='networkidle')
        await settle(page)
        await capture(page, f'{OUT}/eyerecipe-home-tablet-after.png')
        rep['home'] = await page.evaluate(
            """() => {
                const sec = [...document.querySelectorAll('section')].find(s => s.textContent.includes('특수렌즈 비교샷'));
                const imgs = [...sec.querySelectorAll('img')].map(i => {
                  const r = i.getBoundingClientRect();
                  return [Math.round(r.width), Math.round(r.height), i.complete && i.naturalWidth > 0];
                });
                return {imgs, uniform: new Set(imgs.map(x => x[0] + 'x' + x[1])).size <= 2};
              }"""
        )

        await page.set_viewport_size({'width': 1024, 'height': 768})
        await page.goto(BASE + '#/prices?tab=brand', wait_until='networkidle')
        await settle(page)
        await page.screenshot(path=f'{OUT}/eyerecipe-brands-after.png')
        rep['brands'] = await page.evaluate(
            """() => ({chips: [...document.querySelectorAll('button')].map(b => b.innerText.replace(/\\s+/g,' ').trim())
                          .filter(t => /^(전체 브랜드|자이스|니콘|에실로|호야|케미|대명|토카이|소모)/.test(t)),
                       items: (document.body.innerText.match(/총\\s*([0-9]+)개 품목/)||[])[1],
                       brands: (document.body.innerText.match(/([0-9]+)개 브랜드/)||[])[1]})"""
        )

        await page.goto(BASE + '#/guide/myopia', wait_until='networkidle')
        await settle(page)
        await page.get_by_role('tab', name='제품·가격').click()
        await page.wait_for_timeout(800)
        await settle(page)
        await capture(page, f'{OUT}/eyerecipe-myopia-tablet.png')
        rep['myopia'] = await page.evaluate(
            """() => ({prices: ['520,000원','570,000원','500,000원','600,000원'].filter(v => document.body.innerText.includes(v)),
                       imgs: [...document.querySelectorAll('img')].map(i => i.currentSrc.split('/').pop()).filter(s => s.startsWith('myopia'))})"""
        )
        rep['errors'] = errs
        await b.close()
    print(json.dumps(rep, ensure_ascii=False, indent=1))


asyncio.run(main())

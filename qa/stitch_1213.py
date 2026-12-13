"""뷰포트(1024x768) 캡처를 이어 붙여 태블릿 전체 화면 스크린샷을 만듭니다.

한 번에 긴 뷰포트로 찍으면 브라우저가 스티키 헤더를 겹쳐 그리는 문제가 있어,
768px 뷰포트로 구간별로 찍어 이어 붙입니다.
"""
import asyncio
import json
import os
from PIL import Image
from playwright.async_api import async_playwright

OUT = '/workspace/downloads'
TMP = '/workspace/tmp_shot'
BASE = 'https://smilesun33.github.io/eyerecipe-consult/'
W, H, DSF = 1024, 768, 2


async def settle(page):
    await page.evaluate(
        """async () => {
            const wait = ms => new Promise(r => setTimeout(r, ms));
            window.scrollTo(0, document.body.scrollHeight); await wait(350);
            window.scrollTo(0, 0);
            await Promise.race([
              Promise.all([...document.images].map(i => i.complete ? 0 :
                  new Promise(res => { i.onload = i.onerror = res; }))), wait(2500)]);
            await wait(300);
        }"""
    )


async def tall_shot(page, name):
    os.makedirs(TMP, exist_ok=True)
    total = await page.evaluate('() => Math.ceil(document.documentElement.scrollHeight)')
    pieces = []
    y = 0
    i = 0
    while y < total:
        if i == 1:
            # 두 번째 조각부터는 스티키 헤더가 화면 위에 겹쳐 찍히지 않도록 캡처 동안만 고정을 풉니다.
            await page.add_style_tag(content='header{position:static !important}')
        await page.evaluate(f'window.scrollTo(0, {y})')
        await page.wait_for_timeout(450)
        path = f'{TMP}/{name}-{i}.png'
        await page.screenshot(path=path)
        im = Image.open(path)
        css_h = min(H, total - y)
        pieces.append(im.crop((0, 0, im.size[0], min(im.size[1], css_h * DSF))))
        y += H
        i += 1
    width = pieces[0].size[0]
    stitched = Image.new('RGB', (width, sum(p.size[1] for p in pieces)), 'white')
    yy = 0
    for p in pieces:
        stitched.paste(p, (0, yy))
        yy += p.size[1]
    stitched.save(f'{OUT}/{name}.png')
    return {'total_css': total, 'size': stitched.size}


async def main():
    rep = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DSF)
        page = await ctx.new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))

        await page.goto(BASE, wait_until='networkidle')
        await settle(page)
        rep['home'] = await tall_shot(page, 'eyerecipe-home-tablet-after')

        await page.goto(BASE + '#/guide/myopia', wait_until='networkidle')
        await settle(page)
        await page.get_by_role('tab', name='제품·가격').click()
        await page.wait_for_timeout(800)
        await settle(page)
        rep['myopia'] = await tall_shot(page, 'eyerecipe-myopia-tablet')

        rep['errors'] = errs
        await b.close()
    print(json.dumps(rep, ensure_ascii=False))


asyncio.run(main())

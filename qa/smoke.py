import asyncio
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8099/eyerecipe-consult/'
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        page=await b.new_page(viewport={'width':1024,'height':768}, device_scale_factor=1)
        page.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type=='error' else None)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await page.goto(BASE+'#/guide/photochromic', wait_until='networkidle')
        await page.wait_for_timeout(1500)
        for name in ['보이는 풍경','컬러 팔레트','제품 비교','안경 모습']:
            await page.get_by_role('tab', name=name).first.click()
            await page.wait_for_timeout(900)
        # 컬러·농도 조작
        await page.locator('.media-stage').first.wait_for()
        await page.get_by_role('button', name='야외').first.click()
        await page.wait_for_timeout(600)
        await page.get_by_role('button', name='루비 렌즈').first.click()
        await page.wait_for_timeout(700)
        await page.locator('.media-stage').first.screenshot(path='qa/out/ph-ruby.png')
        await page.goto(BASE+'#/guide/surface', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        for name in ['격자 왜곡','눈 크기','두께','3단 비교','주변부 왜곡']:
            await page.get_by_role('tab', name=name).first.click()
            await page.wait_for_timeout(700)
        for d in ['구면','비구면','양면비구면']:
            await page.get_by_role('tab', name=d).last.click()
            await page.wait_for_timeout(500)
        print('errors', errs)
        await b.close()
asyncio.run(main())

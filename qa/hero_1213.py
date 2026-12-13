import asyncio
from playwright.async_api import async_playwright
BASE='https://smilesun33.github.io/eyerecipe-consult/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        page=await (await b.new_context(viewport={'width':1024,'height':768},device_scale_factor=2)).new_page()
        await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(1200)
        await page.screenshot(path='/workspace/tmp_hero_viewport.png')
        await page.evaluate('window.scrollTo(0,470)'); await page.wait_for_timeout(400)
        await page.screenshot(path='/workspace/tmp_guides_viewport.png')
        await b.close()
asyncio.run(main())

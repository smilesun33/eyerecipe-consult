import asyncio, json
from playwright.async_api import async_playwright
BASE='https://smilesun33.github.io/eyerecipe-consult/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        page=await (await b.new_context(viewport={'width':1024,'height':768},device_scale_factor=2)).new_page()
        await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(800)
        def diag():
            return page.evaluate("""()=>{
              const root=document.getElementById('root');
              const d=root.firstElementChild;
              const cs=getComputedStyle(d);
              const hdr=document.querySelector('header').getBoundingClientRect();
              return {winScroll:window.scrollY, docScroll:document.documentElement.scrollTop,
                      divScroll:d.scrollTop, divOverflowY:cs.overflowY, divOverflowX:cs.overflowX,
                      divClientH:d.clientHeight, divScrollH:d.scrollHeight,
                      headerTop:hdr.top, headerBottom:hdr.bottom};
            }""")
        print('fresh', json.dumps(await diag(), ensure_ascii=False))
        await page.evaluate('window.scrollTo(0, document.body.scrollHeight)')
        await page.wait_for_timeout(400)
        print('after scroll bottom', json.dumps(await diag(), ensure_ascii=False))
        await page.evaluate('window.scrollTo(0,0)')
        await page.wait_for_timeout(400)
        print('after reset', json.dumps(await diag(), ensure_ascii=False))
        await b.close()
asyncio.run(main())

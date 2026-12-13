import asyncio, json
from playwright.async_api import async_playwright
BASE='https://smilesun33.github.io/eyerecipe-consult/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        page=await (await b.new_context(viewport={'width':1024,'height':768})).new_page()
        await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(900)
        r=await page.evaluate("""()=>{
          const hdr=document.querySelector('header').getBoundingClientRect();
          const card=[...document.querySelectorAll('div')].find(d=>d.textContent.includes('MARKING SEARCH')&&d.className.includes('rounded-[24px]'));
          const c=card?card.getBoundingClientRect():null;
          return {scrollY:window.scrollY, header:[hdr.top,hdr.bottom], cardTop:c?c.top:null,
                  docScroll:document.documentElement.scrollHeight, bodyOverflowY:getComputedStyle(document.querySelector('#root>div')||document.body).overflowY};
        }""")
        print(json.dumps(r,ensure_ascii=False))
        await page.evaluate('window.scrollTo(0,0)'); await page.wait_for_timeout(300)
        print(json.dumps(await page.evaluate("()=>window.scrollY")))
        await b.close()
asyncio.run(main())

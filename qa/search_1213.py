import asyncio, json
from playwright.async_api import async_playwright
BASE='https://smilesun33.github.io/eyerecipe-consult/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); page=await (await b.new_context(viewport={'width':1024,'height':768})).new_page()
        await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(800)
        await page.fill('input[placeholder*="마킹 코드"]','I274')
        await page.get_by_role('button', name='마킹 찾기').click(); await page.wait_for_timeout(900)
        r={'hash': await page.evaluate('location.hash')}
        r['results']=await page.evaluate("()=>(document.body.innerText.match(/코드 검색 결과\\s*\\d+건/)||[''])[0]")
        r['first']=await page.evaluate("()=>{const el=[...document.querySelectorAll('div')].find(d=>d.textContent.includes('코드 검색 결과')); return el?el.innerText.slice(0,120):''}")
        # 칩 클릭도 확인
        await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(700)
        await page.get_by_role('button', name='I274 ZEISS').click(); await page.wait_for_timeout(800)
        r['chip_hash']=await page.evaluate('location.hash')
        r['chip_results']=await page.evaluate("()=>(document.body.innerText.match(/코드 검색 결과\\s*\\d+건/)||[''])[0]")
        print(json.dumps(r,ensure_ascii=False))
        await b.close()
asyncio.run(main())

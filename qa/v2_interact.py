import asyncio, json, subprocess, time
from playwright.async_api import async_playwright
ROOT='/workspace/projects/eyerecipe-consult'; OUT='/workspace/downloads'; PORT=4320
BASE=f'http://127.0.0.1:{PORT}/eyerecipe-consult/'
srv=subprocess.Popen(['/workspace/tools/node/bin/node', f'{ROOT}/node_modules/vite/bin/vite.js','preview','--port',str(PORT),'--strictPort','--host','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
time.sleep(2.5)
async def main():
  rep={}
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1024,'height':768},device_scale_factor=2,has_touch=True)
    page=await ctx.new_page(); errs=[]
    page.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.goto(BASE+'#/lens/function',wait_until='networkidle'); await page.wait_for_timeout(700)
    # 첫 카드 견적 담기
    await page.evaluate("""() => [...document.querySelectorAll('[data-line] button')].find(b=>b.innerText.includes('견적')).click()""")
    await page.wait_for_timeout(400)
    rep['quote_badge']=await page.evaluate("() => document.querySelector('header [aria-label=\"견적 비교 열기\"]')?.innerText.trim()")
    rep['quote_store']=await page.evaluate("() => JSON.parse(localStorage.getItem('er.quote.v2')||'[]')")
    # 견적 시트 열기
    await page.click('header [aria-label="견적 비교 열기"]'); await page.wait_for_timeout(600)
    rep['quote_sheet']=await page.evaluate("() => ({ title: document.body.innerText.includes('견적 비교'), rows: document.querySelectorAll('#print-area .card-flat').length, total: document.querySelector('#print-area .mono')?.innerText })")
    await page.keyboard.press('Escape'); await page.wait_for_timeout(400)
    # 상담 모드 ON → 안경사 메모 숨김
    rep['memo_visible_before']=await page.evaluate("() => document.body.innerText.includes('안경사 ·')")
    await page.evaluate("""() => [...document.querySelectorAll('header button')].find(b=>b.innerText.includes('상담 모드')).click()""")
    await page.wait_for_timeout(500)
    rep['memo_visible_after']=await page.evaluate("() => document.body.innerText.includes('안경사 ·')")
    await page.evaluate("""() => [...document.querySelectorAll('header button')].find(b=>b.innerText.includes('상담 모드')).click()""")
    await page.wait_for_timeout(300)
    # 모바일 홈
    m=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    mp=await m.new_page(); mp.on('pageerror', lambda e: errs.append(str(e)))
    await mp.goto(BASE,wait_until='networkidle'); await mp.wait_for_timeout(700)
    await mp.screenshot(path=f'{OUT}/eyerecipe-v2-home-mobile.png')
    rep['mobile_cols']=await mp.evaluate("""() => { const cards=[...document.querySelectorAll('[data-category]')]; const xs=new Set(cards.map(c=>Math.round(c.getBoundingClientRect().left))); return {cols: xs.size, n: cards.length, overflow: document.documentElement.scrollWidth > window.innerWidth} }""")
    await mp.goto(BASE+'#/lens/progressive',wait_until='networkidle'); await mp.wait_for_timeout(500)
    await mp.screenshot(path=f'{OUT}/eyerecipe-v2-progressive-mobile.png')
    rep['mobile_overflow_prog']=await mp.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    rep['errors']=errs
    await b.close()
  print(json.dumps(rep,ensure_ascii=False,indent=1))
asyncio.run(main())
srv.terminate()

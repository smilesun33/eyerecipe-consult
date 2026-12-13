import asyncio, os, subprocess, time, json
from playwright.async_api import async_playwright
ROOT='/workspace/projects/eyerecipe-consult'; OUT='/workspace/downloads'; PORT=4319
BASE=f'http://127.0.0.1:{PORT}/eyerecipe-consult/'
srv=subprocess.Popen(['/workspace/tools/node/bin/node', f'{ROOT}/node_modules/vite/bin/vite.js','preview','--port',str(PORT),'--strictPort','--host','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
time.sleep(2.5)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1024,'height':768},device_scale_factor=2,has_touch=True)
    page=await ctx.new_page(); errs=[]
    page.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    page.on('pageerror', lambda e: errs.append(str(e)))
    for name,hash_ in [('function','#/lens/function'),('double','#/lens/double'),('guardian','#/guide/guardian'),('myopia','#/guide/myopia'),('guides','#/guides')]:
      await page.goto(BASE+hash_,wait_until='networkidle'); await page.wait_for_timeout(900)
      await page.screenshot(path=f'{OUT}/eyerecipe-v2-{name}.png', full_page=(name in ('function','double')))
    print(json.dumps({'errors':errs}))
    await b.close()
asyncio.run(main())
srv.terminate()

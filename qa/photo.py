import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get('SHOT_BASE', 'http://127.0.0.1:4173/eyerecipe-consult/')
OUT = os.environ.get('SHOT_OUT', 'docs/screenshots')


async def mean_luma(page, selector, index=0):
    return await page.evaluate(
        """([sel, i]) => {
        const c = document.querySelectorAll(sel)[i];
        if (!c) return null;
        const ctx = c.getContext('2d');
        const w = 60, h = Math.max(1, Math.round(c.height / c.width * 60));
        const t = document.createElement('canvas'); t.width = w; t.height = h;
        const tx = t.getContext('2d'); tx.drawImage(c, 0, 0, w, h);
        const d = tx.getImageData(0, 0, w, h).data;
        let s = 0, n = 0;
        for (let k = 0; k < d.length; k += 4) { s += 0.2126*d[k] + 0.7152*d[k+1] + 0.0722*d[k+2]; n++; }
        return Math.round(s / n);
    }""",
        [selector, index],
    )


async def main():
    os.makedirs(OUT, exist_ok=True)
    errors = []
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))

        await page.goto(BASE + '#/guide/photochromic')
        await page.wait_for_timeout(1500)
        report['overflow'] = await page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        report['canvases'] = await page.locator('canvas').count()
        report['luma-clear'] = await mean_luma(page, 'canvas', 0)
        report['luma-uv85-gray'] = await mean_luma(page, 'canvas', 1)
        await page.screenshot(path=f'{OUT}/44-photo-gen-s-sunny-glasses.jpg')

        # 흐린 날 + 브라운
        await page.get_by_role('button', name='흐린 날').click()
        await page.wait_for_timeout(500)
        report['luma-uv35-gray'] = await mean_luma(page, 'canvas', 1)
        await page.screenshot(path=f'{OUT}/45-photo-gen-s-cloudy-glasses.jpg')

        await page.get_by_role('button', name='브라운').click()
        await page.wait_for_timeout(500)
        report['luma-uv35-brown'] = await mean_luma(page, 'canvas', 1)
        await page.screenshot(path=f'{OUT}/46-photo-gen-s-cloudy-brown.jpg')

        # 실내 투명
        await page.get_by_role('button', name='실내 · 투명').click()
        await page.wait_for_timeout(500)
        report['luma-indoor'] = await mean_luma(page, 'canvas', 1)
        await page.screenshot(path=f'{OUT}/47-photo-gen-s-indoor.jpg')

        # 보이는 풍경
        await page.get_by_role('button', name='화창한 날').click()
        await page.wait_for_timeout(300)
        await page.get_by_role('tab', name='보이는 풍경').click()
        await page.wait_for_timeout(900)
        report['luma-scene-before'] = await mean_luma(page, 'canvas', 0)
        report['luma-scene-after'] = await mean_luma(page, 'canvas', 1)
        await page.screenshot(path=f'{OUT}/48-photo-gen-s-scene.jpg')

        # 루비 컬러 + 흐린 날 (신규 컬러 확인)
        await page.get_by_role('tab', name='안경 모습').click()
        await page.wait_for_timeout(300)
        await page.get_by_role('button', name='루비').click()
        await page.wait_for_timeout(300)
        await page.get_by_role('button', name='흐린 날').click()
        await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/49-photo-gen-s-ruby.jpg')

        # 모바일
        m = await browser.new_page(viewport={'width': 420, 'height': 900}, device_scale_factor=2)
        m.on('pageerror', lambda e: errors.append(f'mobile pageerror: {e}'))
        await m.goto(BASE + '#/guide/photochromic')
        await m.wait_for_timeout(1400)
        report['mobile-overflow'] = await m.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        await m.screenshot(path=f'{OUT}/50-photo-gen-s-mobile.jpg')
        await m.close()

        await page.close()
        await browser.close()
    report['errors'] = errors
    print(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())

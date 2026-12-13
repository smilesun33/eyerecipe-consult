"""2026-12-13 배포 검증 — 명칭 변경 · 브랜드 4사 재편 · 근시억제/피로완화 카탈로그 반영."""
import asyncio, os
from playwright.async_api import async_playwright

LIVE = 'https://smilesun33.github.io/eyerecipe-consult/'
OUT = '/workspace/downloads'
os.makedirs(OUT, exist_ok=True)

errs = []


def hook(page):
    page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
    page.on('console', lambda m: errs.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
    page.on('requestfailed', lambda r: errs.append(f'requestfailed: {r.url}'))


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={'width': 1400, 'height': 1000}, device_scale_factor=2)
        hook(page)

        # 1) 홈
        await page.goto(LIVE, wait_until='networkidle')
        await page.wait_for_timeout(1200)
        nav = await page.locator('header nav button').all_inner_texts()
        print('NAV:', [n.strip() for n in nav])
        print('HOME shortcut:', (await page.get_by_role('button', name='브랜드 가격표 니콘 · 바리락스 · 아사히라이트 · 토니폼').count()))
        print('HOME sim shortcut:', (await page.get_by_role('button', name='렌즈 시뮬레이션 비교샷').count()))
        await page.screenshot(path=f'{OUT}/qa-home.png')

        # 2) 렌즈 시뮬레이션 목록
        await page.get_by_role('button', name='렌즈 시뮬레이션').first.click()
        await page.wait_for_timeout(900)
        print('GUIDES h1:', (await page.locator('h1').first.inner_text()).strip())
        await page.screenshot(path=f'{OUT}/qa-guides.png')
        # 근시억제 카드 이미지
        myopia_img = page.locator('button:has-text("근시억제") img').first
        print('myopia thumb loaded:', await myopia_img.evaluate('e => e.naturalWidth'))

        # 3) 브랜드 가격표
        await page.goto(LIVE + '#/prices?tab=brand', wait_until='networkidle')
        await page.wait_for_timeout(1400)
        chips = await page.locator('main .scroll-hint .flex.gap-1\.5 button, main button').all_inner_texts()
        brand_tabs = [c.strip() for c in chips if c.strip() in ('전체 브랜드', '니콘', '바리락스', '아사히라이트', '토니폼')]
        print('BRAND TABS:', brand_tabs)
        print('total rows:', await page.locator('[data-testid="brand-cards"] article').count())
        await page.screenshot(path=f'{OUT}/qa-brands-all.png')

        # 아사히라이트
        await page.get_by_role('button', name='아사히라이트', exact=True).click()
        await page.wait_for_timeout(900)
        print('asahi cards:', await page.locator('[data-testid="brand-cards"] article').count())
        print('asahi names:', (await page.locator('[data-testid="brand-cards"] article').all_inner_texts())[:3])
        await page.screenshot(path=f'{OUT}/qa-brand-asahi.png')

        # 토니폼
        await page.get_by_role('button', name='토니폼', exact=True).click()
        await page.wait_for_timeout(700)
        print('toniform placeholder:', await page.get_by_text('카탈로그 사진·가격표 준비 중 (업데이트 예정)').count())
        await page.screenshot(path=f'{OUT}/qa-brand-toniform.png')

        # 바리락스 (스텔리스트 확인)
        await page.get_by_role('button', name='바리락스', exact=True).click()
        await page.wait_for_timeout(900)
        txt = await page.locator('[data-testid="brand-cards"]').inner_text()
        print('varilux has stellest:', '스텔리스트' in txt, '| 52만?', '520,000' in txt or '52만' in txt)
        await page.screenshot(path=f'{OUT}/qa-brand-varilux.png')

        # 4) 기능성렌즈 — 니콘 피로완화
        await page.goto(LIVE + '#/lens/function', wait_until='networkidle')
        await page.wait_for_timeout(1500)
        for alt in ['먼 곳과 가까운 곳', '릴랙씨 네오의 클리어존', 'BLUV PLUS — 양면']:
            img = page.locator(f'img[alt^="{alt}"]').first
            print('relief img', alt, await img.evaluate('e => e.naturalWidth'))
        print('relief text:', await page.get_by_text('모양체근이 긴장합니다').count())
        panel = page.locator('text=가까운 곳을 오래 보면 모양체근이 긴장합니다').first
        await panel.scroll_into_view_if_needed()
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/qa-function.png')
        await page.locator('section, div').filter(has_text='이런 손님께 권합니다').first.screenshot(path=f'{OUT}/qa-relief-panel.png')

        # 5) 근시억제 가이드 — 제품·가격
        await page.goto(LIVE + '#/guide/myopia', wait_until='networkidle')
        await page.wait_for_timeout(1400)
        await page.get_by_role('tab', name='제품·가격').first.click()
        await page.wait_for_timeout(900)
        body = await page.locator('main').inner_text()
        for key in ['스텔리스트 프리벤시아', 'Crizal® Prevencia®', '직경', '태국 주문', 'E-SPF 35', '미국 FDA', '71%']:
            print('myopia guide has', key, key in body)
        await page.screenshot(path=f'{OUT}/qa-myopia.png')

        # 6) localStorage 정리 — 옛 자이스 견적/입력가
        await page.evaluate("""() => {
          localStorage.setItem('er.prices.v2', JSON.stringify({
            'zeiss-클리어뷰Rx-1.6': 111111,
            'basic-asahi-1.60': 123000
          }));
          localStorage.setItem('er.quote.v2', JSON.stringify([
            {productId:'zeiss-클리어뷰Rx-1.6', qty:1},
            {productId:'basic-asahi-1.60', qty:1}
          ]));
        }""")
        await page.reload(wait_until='networkidle')
        await page.wait_for_timeout(1200)
        print('after prune:', await page.evaluate("() => [localStorage.getItem('er.prices.v2'), localStorage.getItem('er.quote.v2')]"))
        await page.goto(LIVE + '#/prices?tab=brand', wait_until='networkidle')
        await page.wait_for_timeout(800)
        print('직접 입력 badge:', await page.get_by_text('직접 입력').count())

        print('ERRORS:', errs)
        await b.close()


asyncio.run(main())

import asyncio, sys
from playwright.async_api import async_playwright
out = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/qa/char.png'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(1500)
        for i,t in enumerate([0, 1900, 1900]):
            await page.wait_for_timeout(t)
            await page.screenshot(path=out.replace('.png', f'{i}.png'))
        print('errs', errs)
        await b.close()
asyncio.run(main())

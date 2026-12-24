import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("mquiz").hidden', timeout=90000)
        await page.wait_for_timeout(500)
        await page.screenshot(path='/home/claude/qa/school1.png')
        texts = []
        for i in range(6):
            q = await page.evaluate("(()=>{const g=window.__poi; g.hud.mquiz.close(); g.hud.mquiz.show('respawn'); return document.getElementById('mq-body').innerText.split('\\n').slice(0,4).join(' | ');})()")
            texts.append(q)
        print(json.dumps(texts, ensure_ascii=False, indent=0))
        await page.screenshot(path='/home/claude/qa/school2.png')
        await page.evaluate("(()=>{const g=window.__poi; g.hud.mquiz.close(); g.hud.togglePause();})()")
        await page.wait_for_timeout(500)
        await page.screenshot(path='/home/claude/qa/school_menu.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

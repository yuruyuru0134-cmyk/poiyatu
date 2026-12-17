import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.wait_for_timeout(1500)
        await page.evaluate("(()=>{const g=window.__poi; g.gainSkill('dig',40); g.gainSkill('attack',20); g.gainSkill('cook',12); g.gainSkill('life',8); g.gainXp(30);})()")
        await page.wait_for_timeout(300)
        await page.screenshot(path='/home/claude/qa/sk_tip.png')
        print('tip', await page.evaluate('document.getElementById("tip").innerText'))
        await page.click('#btn-inv'); await page.wait_for_timeout(400)
        await page.screenshot(path='/home/claude/qa/sk_inv.png')
        print('levels', await page.evaluate("[...document.querySelectorAll('.skills .sk')].map(e=>e.innerText.replace(/\\n/g,' '))"))
        await page.evaluate("window.__poi.saveNow()"); await page.wait_for_timeout(600)
        print('errors', errs)
        await b.close()
asyncio.run(main())

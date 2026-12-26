import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(800)
        await page.screenshot(path='/home/claude/qa/p_title.png')
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.screenshot(path='/home/claude/qa/p_char.png')
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();} g.hud.inv.open('inv');})()")
        await page.wait_for_timeout(500); await page.screenshot(path='/home/claude/qa/p_inv.png')
        print(await page.evaluate("(()=>{const r=document.querySelector('.irow:not(.armor)'); const s=r.querySelector('.islot'); const cs=getComputedStyle(s); return [r.getBoundingClientRect().width, r.parentElement.className, r.parentElement.getBoundingClientRect().width, s.getBoundingClientRect().width, cs.marginLeft, cs.marginRight, getComputedStyle(r).gap, r.children.length]})()"))
        await page.evaluate("(()=>{const g=window.__poi; g.hud.inv.close(); document.getElementById('btn-pause').click();})()")
        await page.wait_for_timeout(500); await page.screenshot(path='/home/claude/qa/p_pause.png')
        print('errs',errs[:3]); await b.close()
asyncio.run(main())

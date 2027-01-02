import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':600}, has_touch=True)
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close();})()")
        vis = "(()=>{const e=document.getElementById('mp-bases'); const r=e.getBoundingClientRect(); return {hidden:e.hidden, shown: r.width>0 && getComputedStyle(e).display!=='none'}})()"
        o={}
        await page.click('#btn-map'); await page.wait_for_timeout(300); o['open']=await page.evaluate(vis)
        await page.click('[data-act="mp-bases"]'); await page.wait_for_timeout(200); o['afterBtn']=await page.evaluate(vis)
        await page.mouse.click(700,300); await page.wait_for_timeout(200); o['tapMap']=await page.evaluate(vis)
        await page.click('[data-act="mp-bases"]'); await page.click('#mp-bases [data-b="close"]'); await page.wait_for_timeout(200); o['closeBtn']=await page.evaluate(vis)
        await page.click('[data-act="mp-bases"]'); await page.click('[data-act="mp-close"]'); await page.click('#btn-map'); await page.wait_for_timeout(300); o['reopen']=await page.evaluate(vis)
        await page.screenshot(path='/home/claude/qa/bases_panel.png')
        print(json.dumps(o))
        await b.close()
asyncio.run(main())

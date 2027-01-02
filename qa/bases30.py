import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560}, has_touch=True)
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        r = await page.evaluate("""(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); const p=g.player; let ok=0; for(let i=0;i<31;i++){ p.x=i*3+0.5; if(g.registerBase()) ok++; } return {ok, n:g.bases.length};})()""")
        await page.click('#btn-map'); await page.click('[data-act="mp-bases"]'); await page.wait_for_timeout(300)
        r['scroll']=await page.evaluate("(()=>{const e=document.getElementById('mp-bases'); const rows=e.querySelectorAll('.row'); return {sh:e.scrollHeight, ch:e.clientHeight, rowH: rows[0].getBoundingClientRect().height, rows: rows.length}})()")
        await page.evaluate("document.getElementById('mp-bases').scrollTop=99999"); await page.wait_for_timeout(200)
        await page.screenshot(path='/home/claude/qa/bases30.png')
        print(json.dumps(r))
        await b.close()
asyncio.run(main())

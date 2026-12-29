import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1100,'height':620})
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.creative=true; g.time=6000;})()")
        # walk a loop by teleporting along a path so the map fills
        for i in range(24):
            await page.evaluate(f"(()=>{{const g=window.__poi,p=g.player; const a={i}/24*Math.PI*2; p.x=Math.cos(a)*180; p.z=Math.sin(a)*120; p.y=g.world.surfaceY(Math.floor(p.x),Math.floor(p.z))+2; p.vy=0;}})()")
            await page.wait_for_timeout(700)
        await page.evaluate("(()=>{const g=window.__poi,p=g.player; p.x=0; p.z=0; p.y=g.world.surfaceY(0,0)+2;})()")
        await page.wait_for_timeout(600)
        await page.click('#btn-map'); await page.wait_for_timeout(600)
        await page.screenshot(path='/home/claude/qa/map_normal.png')
        await page.click('[data-act="mp-all"]'); await page.wait_for_timeout(600)
        info = await page.evaluate("(()=>{const m=window.__poi.hud.map; return {fitS:m.fitS, tiles: window.__poi.map.tiles.size}})()")
        await page.screenshot(path='/home/claude/qa/map_all.png')
        await page.click('[data-act="mp-in"]'); await page.wait_for_timeout(300)
        info['afterPlus'] = await page.evaluate("(()=>{const m=window.__poi.hud.map; return [m.fitS, m.zoom]})()")
        print(json.dumps(info)); print('errors', errs)
        await b.close()
asyncio.run(main())

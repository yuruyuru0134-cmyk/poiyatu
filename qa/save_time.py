import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info'])
        ctx = await b.new_context(viewport={'width':900,'height':500})
        await ctx.add_init_script("localStorage.setItem('poi.quality','mid')")
        page = await ctx.new_page()
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        r = await page.evaluate("""(async()=>{const g=window.__poi; const a=g.renderer.atlas?.image ?? g.renderer.atlas?.source?.data; const o={atlas: a? [a.width,a.height]:null, dpr: devicePixelRatio, canvas:[g.renderer.renderer.domElement.width, g.renderer.renderer.domElement.height]};
          const t0=performance.now(); await g.saveNow(); o.saveMs=Math.round(performance.now()-t0); o.mapTiles=g.map.tiles.size; o.mapEnc=(g.info.map||'').length; return o;})()""")
        print(json.dumps(r))
        await b.close()
asyncio.run(main())

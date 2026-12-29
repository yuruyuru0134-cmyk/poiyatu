import asyncio, json, sys
from playwright.async_api import async_playwright
Q = sys.argv[1] if len(sys.argv) > 1 else 'mid'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc'])
        ctx = await b.new_context(viewport={'width':900,'height':500})
        await ctx.add_init_script(f"localStorage.setItem('poi.quality','{Q}')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.creative=true; g.setRules('peaceful');})()")
        for step in range(14):
            await page.evaluate(f"(()=>{{const p=window.__poi.player; p.x={step}*120; p.z={step}*40; p.y=110; p.vy=0; p.gravityMul=0;}})()")
            await page.wait_for_timeout(4000)
            r = await page.evaluate("""(()=>{ if (window.gc) gc(); const g=window.__poi, ri=g.renderer.renderer?.info ?? g.renderer.info; return {heap: Math.round(performance.memory.usedJSHeapSize/1e6), chunks: g.world.chunks.size, geo: ri?.memory?.geometries, tex: ri?.memory?.textures, prog: ri?.programs?.length, meshes: g.renderer.chunkMeshes?.size, scene: g.renderer.scene?.children.length, mobs: g.mobs.list.length, items: g.entities.items?.length}})()""")
            print(step, json.dumps(r))
        print('errors', errs[:3])
        await b.close()
asyncio.run(main())

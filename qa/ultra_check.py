import asyncio, json, sys
from playwright.async_api import async_playwright
TAG = sys.argv[1] if len(sys.argv) > 1 else 'new'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1280,'height':720})
        await ctx.add_init_script("localStorage.setItem('poi.quality','ultra')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','sakura'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();} g.setRules('normal'); g.creative=true;})()")
        await page.evaluate("(async()=>{const g=window.__poi,p=g.player; p.flying=true; p.y=125; p.vy=0; p.pitch=-0.25; g.time=6000; for(let i=0;i<40;i++){ p.y=125; p.vy=0; await new Promise(r=>setTimeout(r,500)); } })()")
        info = await page.evaluate("(()=>{const g=window.__poi; return {py:g.player.y, chunks:g.world.chunks?.size ?? null, fogFar:g.renderer.scene.fog.far, aa:g.renderer.renderer.getContextAttributes().antialias}})()")
        print(info)
        await page.screenshot(path=f'/home/claude/qa/ultra_{TAG}.png')
        print('errs', errs[:3])
        await b.close()
asyncio.run(main())

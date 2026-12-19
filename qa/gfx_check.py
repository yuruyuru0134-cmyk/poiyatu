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
        import sys
        tag = sys.argv[1]
        await page.wait_for_timeout(1500)
        views = {'land': "(()=>{const p=window.__poi.player;p.x=-20.5;p.z=40.5;p.y=window.__poi.world.surfaceY(-21,40)+3;p.yaw=0.8;p.pitch=-0.12;})()",
                 'sky': "(()=>{const p=window.__poi.player;p.yaw=1.2;p.pitch=0.45;})()",
                 'dusk': "(()=>{const g=window.__poi;g.time=Math.floor(g.time/24000)*24000+12300;const p=g.player;p.yaw=-1.57;p.pitch=0.15;})()",
                 'close': "(()=>{const p=window.__poi.player;p.yaw=2.4;p.pitch=-0.5;})()",
                 'water': "(()=>{const g=window.__poi,p=g.player;let best=null;for(let r=4;r<120&&!best;r+=4)for(let a=0;a<6.28;a+=0.3){const x=Math.floor(p.x+Math.cos(a)*r),z=Math.floor(p.z+Math.sin(a)*r);const y=g.world.surfaceY(x,z);if(y<=62&&g.world.get(x,62,z)!==0){best=[x,z];break;}} if(best){p.x=best[0]-6;p.z=best[1]+6;p.y=g.world.surfaceY(best[0]-6,best[1]+6)+4;p.yaw=0.75;p.pitch=-0.35;} return best;})()"}
        for name, js in views.items():
            await page.evaluate(js)
            await page.wait_for_timeout(2500)
            await page.screenshot(path=f'/home/claude/qa/gfx_{name}_{tag}.png')
        fps = await page.evaluate("document.getElementById('fps')?.innerText")
        print('fps', fps, 'errors', errs)
        await b.close()
asyncio.run(main())

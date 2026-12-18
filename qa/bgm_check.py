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
        g = "window.__poi"
        async def scene(): return await page.evaluate("[window.__poi.bgm?.scene, window.__poi.sfx.ctx?.state]")
        await page.wait_for_timeout(1500); print('start', await scene())
        for name,(x,y,z) in {'ruin':(127.5,80,193.5),'city':(165.5,7,86.5),'mine':(72.5,5,-65),'sea':(540.5,18,-110.5),'sky':(91.5,110,179.5),'tower':(127.5,70,175.5)}.items():
            await page.evaluate(f"(()=>{{const p=window.__poi.player;p.x={x};p.y={y};p.z={z};p.vy=0;}})()")
            await page.wait_for_timeout(2500)
            print(name, await scene())
        await page.click('#btn-pause'); await page.wait_for_timeout(300)
        print('btn', await page.evaluate("document.querySelector('[data-act=bgm]').textContent"))
        await page.click('[data-act=bgm]'); print('btn2', await page.evaluate("document.querySelector('[data-act=bgm]').textContent"))
        await page.screenshot(path='/home/claude/qa/bgm_pause.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

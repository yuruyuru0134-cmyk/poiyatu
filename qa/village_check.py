import asyncio, json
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
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();}})()")
        async def go(x,y,z,yaw,pitch,name,wait=9000):
            await page.evaluate(f"(()=>{{const g=window.__poi,p=g.player; p.x={x};p.y={y};p.z={z};p.vy=0;p.yaw={yaw};p.pitch={pitch}; g.creative=true; p.flying=true;}})()")
            for i in range(int(wait/500)):
                await page.wait_for_timeout(500)
                await page.evaluate(f"(()=>{{const p=window.__poi.player; p.x={x};p.y={y};p.z={z};p.vy=0;p.yaw={yaw};p.pitch={pitch};}})()")
            await page.screenshot(path=f'/home/claude/qa/{name}.png')
        await go(-195,92,-80,0,-0.6,'village')
        r = await page.evaluate("""(()=>({npcs: window.__poi.mobs.list.filter(m=>m.kind.startsWith('mura_')).map(m=>m.kind).join(',')}))()""")
        await go(-50,100,160,0,-0.35,'outpost')
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/xporb.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

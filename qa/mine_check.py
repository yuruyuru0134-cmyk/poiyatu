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
        async def tp(x,y,z,yaw,pitch=0):
            await page.evaluate(f'''(()=>{{const g=window.__poi,p=g.player; g.settings.view='first'; p.x={x};p.y={y};p.z={z};p.vx=p.vy=p.vz=0;p.yaw={yaw};p.pitch={pitch}; g.health.hp=g.health.maxHp; g.slots[0]={{key:'iseki_compass',count:1}}; g.select(0); }})()''')
        # 東西の通路の上で、通路にそって西(-x)を向く： yaw=PI/2 で -x
        await tp(80.5,5.1,-64.5,1.5708,0.05)
        await page.wait_for_timeout(9000)
        await tp(80.5,5.1,-64.5,1.5708,0.05)
        await page.wait_for_timeout(2500)
        await page.screenshot(path='/home/claude/qa/m_tunnel.png')
        print('mobs', await page.evaluate('window.__poi.mobs.list.filter(m=>m.y<15).map(m=>m.kind+":"+Math.round(m.x)+","+Math.round(m.y)+","+Math.round(m.z))'))
        print('guide', await page.evaluate('document.getElementById("guide").innerText'))
        print('pos', await page.evaluate('[window.__poi.player.x,window.__poi.player.y,window.__poi.player.z, window.__poi.health.hp]'))
        await page.evaluate("window.__poi.hud.inv.open('trade','gantetsu')"); await page.wait_for_timeout(300)
        await page.screenshot(path='/home/claude/qa/m_npc.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

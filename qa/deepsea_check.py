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
        async def tp(x,y,z,yaw,pitch=0,view='third'):
            await page.evaluate(f'''(()=>{{const g=window.__poi,p=g.player; g.time=3000; g.settings.view='{view}'; p.x={x};p.y={y};p.z={z};p.vx=p.vy=p.vz=0;p.yaw={yaw};p.pitch={pitch}; g.health.hp=g.health.maxHp; }})()''')
        await page.evaluate('setInterval(()=>{const g=window.__poi; g.health.hp=g.health.maxHp;},200)')
        await page.evaluate('''(()=>{const g=window.__poi; g.armor[0]={key:'sensui_helmet',count:1,dur:300}; g.armor[3]={key:'fuyu_boots',count:1,dur:400}; g.slots[0]={key:'iseki_compass',count:1}; g.select(0);})()''')
        # 神殿：入口の南（-z 側）から、北(+z)を向く yaw=PI
        await tp(140.5,27,396.5,3.14159,-0.05)
        await page.wait_for_timeout(9000)
        await tp(140.5,27,396.5,3.14159,-0.05)
        await page.wait_for_timeout(2500)
        await page.screenshot(path='/home/claude/qa/ss_sea.png')
        print('sea mobs', await page.evaluate('window.__poi.mobs.list.filter(m=>Math.hypot(m.x-140,m.z-410)<40).map(m=>m.kind+":"+Math.round(m.y))'))
        print('air', await page.evaluate('[window.__poi.health.air, window.__poi.player.inWater]'))
        await tp(140.5,66,385.5,3.14159,-0.75)
        await page.wait_for_timeout(3000)
        await page.screenshot(path='/home/claude/qa/ss_trench.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

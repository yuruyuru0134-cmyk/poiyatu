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
        await page.evaluate('setInterval(()=>{const g=window.__poi; g.health.hp=g.health.maxHp;},200)')
        await page.evaluate('''(()=>{const g=window.__poi; g.armor[0]={key:'sensui_helmet',count:1,dur:300}; g.armor[3]={key:'fuyu_boots',count:1,dur:400}; g.slots[0]={key:'iseki_compass',count:1}; g.select(0);})()''')
        async def tp(x,y,z,yaw,pitch=0,view='third'):
            await page.evaluate(f'''(()=>{{const g=window.__poi,p=g.player; g.time=3000; g.settings.view='{view}'; p.x={x};p.y={y};p.z={z};p.vx=p.vy=p.vz=0;p.yaw={yaw};p.pitch={pitch}; }})()''')
        for name,(x,y,z,yaw,pitch,view) in {'z_sky':(91.5,109.2,160.5,3.14159,0.1,'third'),'z_city':(160.5,7.2,92.5,-1.0,0.15,'first'),'z_sky_below':(91.5,80,140.5,3.14159,0.45,'third')}.items():
            await tp(x,y,z,yaw,pitch,view); await page.wait_for_timeout(9000); await tp(x,y,z,yaw,pitch,view); await page.wait_for_timeout(2500)
            await page.screenshot(path=f'/home/claude/qa/{name}.png')
        print('guide', await page.evaluate('document.getElementById("guide").innerText'))
        print('errors', errs)
        await b.close()
asyncio.run(main())

import asyncio
from playwright.async_api import async_playwright
SHOTS = {
 'mo_iwato': (127.5,81,197.5,3.14159,-0.15,'third'),
 'mo_verne': (171.5,7.2,92.5,-2.356,0.1,'first'),
 'mo_snow': (72.5,5.2,-63.0,0.0,-0.25,'first'),
 'mo_atlantis': (540.5,24,-126.5,3.14159,-0.45,'third'),
 'mo_tower': (52.5,102,150.5,-2.2,-0.35,'third'),
}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate('setInterval(()=>{const g=window.__poi; g.health.hp=g.health.maxHp; g.mobs.list.filter(m=>!m.tamed).forEach(m=>{ if(m.hp>0 && !["shione","tonne","horibe","gantetsu","haruka","hakase"].includes(m.kind)) g.mobs.remove(m); });},300)')
        await page.evaluate('''(()=>{const g=window.__poi; g.armor[0]={key:'sensui_helmet',count:1,dur:300}; g.armor[3]={key:'fuyu_boots',count:1,dur:400};})()''')
        for name,(x,y,z,yaw,pitch,view) in SHOTS.items():
            js = f'''(()=>{{const g=window.__poi,p=g.player; g.time=3000; g.settings.view='{view}'; p.x={x};p.y={y};p.z={z};p.vx=p.vy=p.vz=0;p.yaw={yaw};p.pitch={pitch}; p.update=(name==='x')?p.update:p.update; }})()'''.replace("(name==='x')","false")
            await page.evaluate(js); await page.wait_for_timeout(9000); await page.evaluate(js); await page.wait_for_timeout(1500)
            await page.screenshot(path=f'/home/claude/qa/{name}.png')
            print(name, await page.evaluate('[...window.__poi.discovered].filter(k=>k.startsWith("story"))'))
        print('errors', errs)
        await b.close()
asyncio.run(main())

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
        await page.wait_for_timeout(1500)
        r = await page.evaluate('''(()=>{const g=window.__poi,p=g.player,w=g.world; g.hud.showTip=()=>{};
          const x=Math.floor(p.x), z=Math.floor(p.z); const y=100; 
          for(let k=0;k<4;k++) w.set(x,y-k,z,3);
          p.x=x+0.5;p.z=z+0.5;p.y=y+1;p.vy=0;p.yaw=0;p.pitch=-0.9;
          g.give('dirt',30); g.selected=g.slots.findIndex(s=>s.key==='dirt'); g.hud.renderHotbar(); return [x,y,z];})()''')
        await page.wait_for_timeout(800)
        await page.screenshot(path='/home/claude/qa/br_0.png')
        placed=[]
        for k in range(4):
            await page.mouse.click(422, 330); await page.wait_for_timeout(400)
            placed.append(await page.evaluate("[...Array(5)].map((_,i)=>window.__poi.world.get(%d,%d,%d-1-i))" % (r[0],r[1],r[2])))
            # 置いたブロックの上へ歩く
            await page.evaluate("(()=>{const p=window.__poi.player;p.z-=1;})()"); await page.wait_for_timeout(500)
        print('placed', placed[-1], 'y', await page.evaluate('window.__poi.player.y'))
        await page.evaluate("(()=>{const p=window.__poi.player;p.pitch=-0.5;p.yaw=0.6;})()"); await page.wait_for_timeout(500)
        await page.screenshot(path='/home/claude/qa/br_1.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

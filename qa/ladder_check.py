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
        await page.wait_for_timeout(1000)
        setup = '''(()=>{const g=window.__poi,p=g.player,w=g.world;
          const x=Math.floor(p.x)+3,z=Math.floor(p.z)+3; let top=w.surfaceY? w.surfaceY(x,z): 0;
          for(let y=110;y>0;y--){ if(w.get(x,y,z)!==0){top=y;break;} }
          for(let y=top;y>top-12;y--) w.set(x,y,z,0);
          g.give('ladder',20);
          const sel=g.allSlots().findIndex(s=>s.key==='ladder');
          // はしごを縦穴の北のかべに：一番下から上へ、床をタップした扱い
          p.x=x+0.5;p.z=z+0.5;p.y=top-11;p.vy=0;p.yaw=0;p.pitch=-1.2;
          for(let y=top-12;y<top;y++) g.placeLadder({x:x,y:y,z:z,nx:0,ny:1,nz:0});
          return {x,z,top,ids:[...Array(12)].map((_,k)=>w.get(x,top-11+k,z))};})()'''
        r = await page.evaluate(setup); print('setup', r)
        await page.wait_for_timeout(800)
        await page.evaluate("(()=>{const p=window.__poi.player;p.pitch=0.1;p.yaw=0;})()")
        await page.wait_for_timeout(500)
        await page.screenshot(path='/home/claude/qa/ld_in.png')
        y0 = await page.evaluate('window.__poi.player.y')
        await page.keyboard.down('Space'); await page.wait_for_timeout(2500); await page.keyboard.up('Space')
        y1 = await page.evaluate('window.__poi.player.y')
        await page.wait_for_timeout(1200); y2 = await page.evaluate('window.__poi.player.y')
        print('climb', y0, y1, 'slide', y2, 'onLadder', await page.evaluate('window.__poi.player.onLadder'), 'hp', await page.evaluate('window.__poi.player.hp ?? window.__poi.hp'))
        await page.keyboard.down('Space'); await page.keyboard.down('KeyW'); await page.wait_for_timeout(6000); await page.keyboard.up('Space'); await page.keyboard.up('KeyW')
        print('exit', await page.evaluate('[window.__poi.player.y, window.__poi.player.onLadder]'))
        await page.evaluate("(()=>{const p=window.__poi.player;p.yaw=Math.PI;p.pitch=-1.0;})()")
        await page.wait_for_timeout(500)
        await page.screenshot(path='/home/claude/qa/ld_top.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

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
        tag=sys.argv[1]
        await page.wait_for_timeout(1500)
        r = await page.evaluate('''(()=>{const g=window.__poi,p=g.player,w=g.world;let best=null;
          for(let r=4;r<160&&!best;r+=3)for(let a=0;a<6.28;a+=0.2){const x=Math.floor(p.x+Math.cos(a)*r),z=Math.floor(p.z+Math.sin(a)*r);
            if(w.get(x,61,z)===10&&w.get(x+3,61,z)===10&&w.get(x,61,z+3)===10&&g.world.gen.riverFlow(x,z)){best=[x,z];break;}}
          if(!best) return null; const [x,z]=best; let st=null;
          for(let rr=3;rr<12&&!st;rr++)for(let a=0;a<6.28;a+=0.3){const bx=Math.floor(x+Math.cos(a)*rr),bz=Math.floor(z+Math.sin(a)*rr); const sy=w.surfaceY(bx,bz); if(sy>=62&&sy<=66&&w.get(bx,sy+1,bz)===0){st=[bx,bz,sy];break;}}
          p.x=x+8.5; p.z=z+8.5; p.y=74; p.vy=0; window.__hold=setInterval(()=>{p.y=74;p.vy=0;},16);
          const dx=x+0.5-p.x, dz=z+0.5-p.z; p.yaw=Math.atan2(-dx,-dz); p.pitch=-0.6; return [x,z,p.y];})()''')
        print('river', r)
        for k in range(3):
            await page.evaluate("(()=>{const p=window.__poi.player;p.vy=0;})()")
            await page.wait_for_timeout(700)
        await page.screenshot(path=f'/home/claude/qa/riv_a_{tag}.png')
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'/home/claude/qa/riv_b_{tag}.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

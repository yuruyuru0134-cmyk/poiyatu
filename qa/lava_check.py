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
        await page.wait_for_timeout(300)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();}})()")
        # 空中に石の台を作って溶岩を置く
        r = await page.evaluate("""(async()=>{const g=window.__poi, w=g.world, p=g.player;
          const id=k=>window.__poiReg?window.__poiReg(k):null;
          const bx=Math.floor(p.x)+3, by=100, bz=Math.floor(p.z);
          const STONE=w.get(bx,0,bz); // 岩盤かも
          for(let x=-6;x<=6;x++)for(let z=-6;z<=6;z++) w.set(bx+x,by-1,bz+z,3);
          p.x=bx-5.5; p.y=by; p.z=bz+0.5; p.vy=0;
          w.set(bx,by,bz,83);
          await new Promise(r=>setTimeout(r,6500));
          const row=[]; for(let d=0;d<=5;d++) row.push(w.get(bx+d,by,bz));
          // 水を流れる溶岩の横に置く → 丸石。源の上に水 → 黒曜石
          w.set(bx,by,bz-1,10);
          await new Promise(r=>setTimeout(r,300));
          const afterWater=[w.get(bx,by,bz), w.get(bx+1,by,bz)];
          // 溶岩の中に入る
          w.set(bx+3,by,bz+3,83);
          const hp0=g.health.hp; p.x=bx+3.5; p.y=by; p.z=bz+3.5;
          await new Promise(r=>setTimeout(r,1500));
          const hp1=g.health.hp, fire=g.fireTicks, burn=document.getElementById('burn')?.className;
          return {row, afterWater, hp0, hp1, fire, burn};
        })()""")
        print(json.dumps(r))
        await page.wait_for_timeout(200)
        await page.screenshot(path='/home/claude/qa/lava.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

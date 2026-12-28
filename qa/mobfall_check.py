import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1100,'height':620})
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        r = await page.evaluate("""(async()=>{const g=window.__poi,p=g.player; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('normal'); g.creative=true; g.time=6000;
          const out={};
          for (const [k,h] of [['zombie',3],['zombie',10],['zombie',30],['tsuchigumo',12],['magma_m',30],['nohara_gyu',30],['tetsu_mamori',30]]) {
            const x=Math.floor(p.x)+8, z=Math.floor(p.z)+8+Object.keys(out).length*3; const s=g.world.surfaceY(x,z);
            const m=g.mobs.add(k,x+0.5,s+1+h,z+0.5); const hp0=m.hp; m.fallDist=0;
            await new Promise(r=>setTimeout(r,3500));
            out[k+'@'+h]={hp0, hp: m.hp, alive: g.mobs.list.includes(m)};
          }
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False)); print('errors', errs)
        await b.close()
asyncio.run(main())

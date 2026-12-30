import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1100,'height':620})
        await ctx.add_init_script("localStorage.setItem('poi.quality','mid')")
        page = await ctx.new_page()
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.creative=true; g.setRules('peaceful'); g.time=5000; g.secretWord('ふじさん',0,0,0);})()")
        await page.wait_for_timeout(8000)
        r = await page.evaluate("""(()=>{const g=window.__poi,p=g.player; const F={x:Math.round(p.x),z:Math.round(p.z)+7}; const out={}; const names={};
          for (let dx=-20; dx<=20; dx+=2) { let row=''; for (let dz=-20; dz<=20; dz+=2) { const x=F.x+dx, z=F.z+dz; let y=127; while(y>0 && g.world.get(x,y,z)===0) y--; const id=g.world.get(x,y,z); const k=g.reg?.blocks?.[id]?.key ?? id; names[k]=(names[k]||0)+1; } }
          // yaw test
          return {names, yaw: p.yaw};})()""")
        print(json.dumps(r, ensure_ascii=False))
        await b.close()
asyncio.run(main())

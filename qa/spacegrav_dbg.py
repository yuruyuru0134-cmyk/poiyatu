import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560})
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('peaceful'); g.creative=true; g.travel('space');})()")
        await page.wait_for_timeout(4000)
        await page.mouse.click(500,280)
        await page.evaluate("(()=>{const p=window.__poi.player; p.yaw=0; p.pitch=-0.2;})()")
        await page.keyboard.down('KeyW'); await page.wait_for_timeout(3000); await page.keyboard.up('KeyW')
        r = await page.evaluate("""(()=>{const g=window.__poi,p=g.player; const out={up:g.sp.up, pos:[p.x,p.y,p.z], yaw:p.yaw, pitch:p.pitch, v:[p.vx,p.vy,p.vz]};
          // blocks around feet
          const cells=[]; for(let dz=-2;dz<=1;dz++){ let row=''; for(let dy=-2;dy<=2;dy++){ row+= g.world.get(Math.floor(p.x), Math.floor(p.y)+dy, Math.floor(p.z)+dz)?'#':'.'; } cells.push('dz'+dz+':'+row);} out.cells=cells;
          out.inp = JSON.stringify(g.input); return out;})()""")
        print(json.dumps(r))
        await b.close()
asyncio.run(main())

import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560})
        await ctx.add_init_script("if(!sessionStorage.getItem('qa')){localStorage.setItem('poi.quality','mid');sessionStorage.setItem('qa','1')}")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        o={}
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('peaceful'); g.time=6000;})()")
        for i in range(6):
            await page.evaluate(f"(()=>{{const p=window.__poi.player; p.x={i}*30; p.z=0;}})()"); await page.wait_for_timeout(800)
        o['tilesBefore']=await page.evaluate("window.__poi.map.tiles.size")
        o['alive']=await page.evaluate("!!localStorage.getItem('poi.alive')")
        # pick up: give an item, wait 3s -> auto save
        await page.evaluate("(()=>{const g=window.__poi; g.give('diamond', 5);})()")
        await page.wait_for_timeout(3500)
        # simulate sudden crash: reload WITHOUT clearing alive
        o['aliveBeforeCrash']=await page.evaluate("localStorage.getItem('poi.alive')")
        try: await page.goto('chrome://crash', timeout=3000)
        except Exception as e: o['crash']=str(e)[:40]
        page = await ctx.new_page(); page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(1500)
        o['notice']=await page.evaluate("document.getElementById('notice')?.innerText?.slice(0,120)")
        o['quality']=await page.evaluate("localStorage.getItem('poi.quality')")
        # close notice and continue world
        await page.evaluate("document.querySelector('#notice button')?.click()")
        await page.wait_for_timeout(300)
        await page.click('.btn.small.go'); 
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.wait_for_timeout(800)
        o['tilesAfter']=await page.evaluate("window.__poi.map.tiles.size")
        o['diamonds']=await page.evaluate("window.__poi.slots.concat(window.__poi.storage).filter(s=>s.key==='diamond').reduce((a,s)=>a+s.count,0)")
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

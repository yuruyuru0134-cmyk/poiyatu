import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560})
        await ctx.add_init_script("localStorage.setItem('poi.quality','mid')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append('C:'+m.text) if m.type=='error' else None)
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('normal'); g.time=6000;})()")
        await page.wait_for_timeout(2000)
        st="(()=>{const g=window.__poi,p=g.player; return {dim:g.dim, pos:[+p.x.toFixed(1),+p.y.toFixed(1),+p.z.toFixed(1)], up:p.up, grav:p.gravityMul, chunks:g.world.chunks.size, meshes:g.renderer.chunkMeshes?.size, below:g.world.get(Math.floor(p.x),Math.floor(p.y)-1,Math.floor(p.z)), surf:g.world.surfaceY(Math.floor(p.x),Math.floor(p.z)), space: !!g.world.space, tp:g.tpHold, sp:g.sp.up}})()"
        o={'before':await page.evaluate(st)}
        await page.evaluate("(()=>{const g=window.__poi; g.armor[0]={key:'space_helmet',count:1}; g.armor[1]={key:'space_suit',count:1}; g.travel('space');})()"); await page.wait_for_timeout(3000)
        # walk to side to change frame
        await page.evaluate("(()=>{const g=window.__poi,p=g.player; p.x=0.5; p.z=-12; p.y=62;})()"); await page.wait_for_timeout(2000)
        o['space']=await page.evaluate(st)
        await page.evaluate("(()=>{const g=window.__poi; g.hurtPlayer(999,'test');})()"); await page.wait_for_timeout(6000); o["whileDead"]=await page.evaluate(st)
        o['dead']=await page.evaluate("window.__poi.dead")
        await page.evaluate("(()=>{const g=window.__poi; g.respawn(); if(g.hud.mquiz.isOpen) g.hud.mquiz.close();})()")
        for i in range(4):
            await page.wait_for_timeout(1500); o['after%d'%i]=await page.evaluate(st)
        await page.screenshot(path='/home/claude/qa/respawn_after.png')
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:5])
        await b.close()
asyncio.run(main())

import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560})
        await ctx.add_init_script("localStorage.setItem('poi.quality','mid')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        st="(()=>{const g=window.__poi,p=g.player; return {dim:g.dim, pos:[+p.x.toFixed(1),+p.y.toFixed(1),+p.z.toFixed(1)], up:p.up, grav:p.gravityMul, below:g.world.get(Math.floor(p.x),Math.floor(p.y)-1,Math.floor(p.z)), surf:g.world.surfaceY(Math.floor(p.x),Math.floor(p.z)), tp:g.tpHold, ch: !!g.world.getChunk(Math.floor(p.x/16),Math.floor(p.z/16)), ground:p.onGround, hp:g.health.hp}})()"
        o={}
        for variant in ['base','rift']:
            await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('normal'); g.time=6000;})()")
            if variant=='base':
                # walk far, register base there
                await page.evaluate("(()=>{const g=window.__poi,p=g.player; p.x=300.5; p.z=300.5; p.y=120; })()"); await page.wait_for_timeout(6000)
                await page.evaluate("(()=>{const g=window.__poi,p=g.player; p.y=g.world.surfaceY(300,300)+1; g.registerBase();})()"); await page.wait_for_timeout(500)
                await page.evaluate("(()=>{const g=window.__poi,p=g.player; p.x=0.5; p.z=0.5; p.y=120;})()"); await page.wait_for_timeout(5000)
            await page.evaluate("(()=>{const g=window.__poi; g.armor[0]={key:'space_helmet',count:1}; g.armor[1]={key:'space_suit',count:1}; g.travel('space');})()"); await page.wait_for_timeout(3000)
            # free flight far away and die by zombie-like damage
            await page.evaluate("(()=>{const g=window.__poi,p=g.player; p.x=40; p.y=75; p.z=60;})()"); await page.wait_for_timeout(1500)
            await page.evaluate("(()=>{const g=window.__poi; for(let i=0;i<30;i++){ g.health.invuln=0; g.hurtPlayer(g['enemyDmg'](6),'zombie'); }})()"); await page.wait_for_timeout(5000)
            o[variant+'_dead']=await page.evaluate("window.__poi.dead")
            await page.click('#death [data-act="respawn"]')
            await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close();})()")
            seq=[]
            for i in range(6): await page.wait_for_timeout(1000); seq.append(await page.evaluate(st))
            o[variant]=seq
            await page.screenshot(path=f'/home/claude/qa/respawn_{variant}.png')
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:5])
        await b.close()
asyncio.run(main())

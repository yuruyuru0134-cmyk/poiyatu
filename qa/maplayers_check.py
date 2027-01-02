import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':600}, has_touch=True)
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('peaceful'); g.creative=true; g.time=6000;})()")
        o={}
        # dig a long tunnel at y=40 with a side branch, walking along it
        await page.evaluate("""(async()=>{const g=window.__poi,p=g.player,W=ms=>new Promise(r=>setTimeout(r,ms)); p.gravityMul=0;
          const X0=Math.floor(p.x), Z0=Math.floor(p.z), Y=40;
          for (let i=0;i<40;i++){ for(const dy of [0,1]) g.world.set(X0+i, Y+dy, Z0, 0); p.x=X0+i+0.5; p.y=Y; p.z=Z0+0.5; if(i%4===0) await W(120); }
          for (let j=0;j<20;j++){ for(const dy of [0,1]) g.world.set(X0+20, Y+dy, Z0+j, 0); p.x=X0+20.5; p.z=Z0+j+0.5; if(j%4===0) await W(120); }
          await W(500); window.__T=[X0,Z0];})()""")
        await page.click('#btn-map'); await page.wait_for_timeout(700)
        o['layer1']=await page.inner_text('#mp-layer')
        await page.screenshot(path='/home/claude/qa/map_cave.png')
        await page.click('[data-act="mp-up"]'); await page.wait_for_timeout(300); o['up']=await page.inner_text('#mp-layer')
        await page.click('[data-act="mp-down"]'); await page.wait_for_timeout(300); o['down']=await page.inner_text('#mp-layer')
        # pinch zoom via evaluate pointer events
        o['pinch']=await page.evaluate("""(()=>{const m=window.__poi.hud.map, cv=document.getElementById('mp-canvas'); const r=cv.getBoundingClientRect(); const ev=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true})); const s0=m.scale; ev('pointerdown',1,r.left+300,r.top+200); ev('pointerdown',2,r.left+400,r.top+200); ev('pointermove',2,r.left+500,r.top+200); ev('pointerup',1,0,0); ev('pointerup',2,0,0); return [s0, m.scale];})()""")
        await page.click('[data-act="mp-close"]')
        o['saved']=await page.evaluate("(async()=>{const g=window.__poi; await g.saveNow(); return [...g.layerMaps.keys()];})()")
        # nether
        await page.evaluate("(()=>{const g=window.__poi; g.travel('nether');})()"); await page.wait_for_timeout(4000)
        await page.evaluate("(async()=>{const g=window.__poi,p=g.player; for(let i=0;i<12;i++){ p.x+=3; await new Promise(r=>setTimeout(r,200)); }})()"); await page.wait_for_timeout(800)
        await page.click('#btn-map'); await page.wait_for_timeout(700)
        o['nether']=await page.inner_text('#mp-layer')
        await page.screenshot(path='/home/claude/qa/map_nether.png'); await page.click('[data-act="mp-close"]')
        # space
        await page.evaluate("(()=>{const g=window.__poi; g.travel('over'); g.travel('space');})()"); await page.wait_for_timeout(4000)
        await page.click('#btn-map'); await page.wait_for_timeout(500); await page.click('[data-act="mp-all"]'); await page.wait_for_timeout(700)
        o['space']=await page.inner_text('#mp-layer')
        await page.screenshot(path='/home/claude/qa/map_space.png')
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

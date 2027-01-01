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
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('peaceful'); g.creative=true; g.travel('space');})()")
        await page.wait_for_timeout(3000)
        o={}
        W=page.wait_for_timeout
        # ring course: place player before each ring then after
        await page.evaluate("(()=>{const p=window.__poi.player; p.x=0.5; p.y=70; p.z=18; p.yaw=Math.PI; p.pitch=0;})()")
        await W(2500); await page.screenshot(path='/home/claude/qa/space_rings.png')
        rings = [[round(7*__import__('math').sin(i*0.9)), 70+round(6*__import__('math').sin(i*0.7)), 22+i*13] for i in range(8)]
        for (x,y,z) in rings:
            await page.evaluate(f"(()=>{{const p=window.__poi.player; p.x={x}+0.5; p.y={y}-0.9+0.5; p.z={z}-1; p.vx=p.vy=p.vz=0;}})()"); await W(150)
            await page.evaluate(f"(()=>{{const p=window.__poi.player; p.z={z}+1;}})()"); await W(250)
        o['ring']=await page.evaluate("JSON.stringify(window.__poi.info.space)")
        # station
        await page.evaluate("(()=>{const p=window.__poi.player; p.x=0.5; p.y=80; p.z=140; p.yaw=0; p.pitch=-0.3;})()"); await W(5000)
        await page.screenshot(path='/home/claude/qa/space_station.png')
        o['astro']=await page.evaluate("window.__poi.mobs.list.filter(m=>m.kind==='uchu_hikoushi').length")
        # treasures
        got=[]
        for (k,x,y,z) in [('hotoke_hachi',170,70,20),('horai_eda',-160,80,60),('hinezumi_kawa',120,55,-150),('ryu_tama',-140,66,-170),('tsubame_kai',60,88,210)]:
            await page.evaluate(f"(()=>{{const p=window.__poi.player; p.x={x}+3.5; p.y={y}+8; p.z={z}+3.5;}})()"); await W(2500)
            r = await page.evaluate(f"(()=>{{const g=window.__poi; const cy=Math.floor({y}+5/1.8)+2; const id=g.world.get({x},cy,{z}); g.openTreasure('{k}'); return [id, g.hasItem('{k}')];}})()")
            got.append(r)
        o['treasures']=got
        await page.screenshot(path='/home/claude/qa/space_treasure.png')
        # moon
        await page.evaluate("(()=>{const p=window.__poi.player; p.x=0.5; p.y=90; p.z=-225; p.yaw=0; p.pitch=-0.25;})()"); await W(6000)
        await page.screenshot(path='/home/claude/qa/space_moon.png')
        o['moonNpc']=await page.evaluate("window.__poi.mobs.list.filter(m=>['kaguyahime','tsuki_usagi'].includes(m.kind)).map(m=>m.kind)")
        o['kaguya']=await page.evaluate("""(()=>{const g=window.__poi; g.kaguyaTalk(); const txt=document.getElementById('talk').innerText; const b=[...document.querySelectorAll('#talk .btn')].find(b=>/宝を/.test(b.textContent)); if(b) b.click(); const t2=document.getElementById('talk').hidden?'':document.getElementById('talk').innerText; return {txt: txt.slice(0,300), after: t2.slice(0,200), hagoromo: g.hasItem('hagoromo'), kusuri: g.hasItem('fushi_kusuri')};})()""")
        await page.evaluate("document.querySelector('#talk .btn:last-child')?.click()")
        o['usagi']=await page.evaluate("""(()=>{const g=window.__poi; g.usagiTalk(); const b=[...document.querySelectorAll('#talk .btn')].find(b=>/おもち/.test(b.textContent)); if(b) b.click(); return g.hasItem('tsuki_mochi');})()""")
        # shower
        o['shower']=await page.evaluate("""(async()=>{const g=window.__poi,p=g.player; const before=g.slots.concat(g.storage).filter(s=>s.key==='star_shard').reduce((a,s)=>a+s.count,0); g.startShower(); for(let i=0;i<60;i++){ const s=g.shower[0]; if(s){p.x=s.x; p.y=s.y-0.9; p.z=s.z;} await new Promise(r=>setTimeout(r,100)); } return g.slots.concat(g.storage).filter(s=>s.key==='star_shard').reduce((a,s)=>a+s.count,0)-before;})()""")
        # fuji burn
        await page.evaluate("(()=>{const g=window.__poi; g.travel('over'); })()"); await W(2000)
        await page.evaluate("(()=>{const g=window.__poi; g.secretWord('ふじさん',0,0,0);})()"); await W(8000)
        o['burn']=await page.evaluate("""(()=>{const g=window.__poi; g.kannushiTalk(); const b=[...document.querySelectorAll('#talk .btn')].find(b=>/不死/.test(b.textContent)); if(!b) return 'nobtn'; b.click(); return [g.info.space.burned, g.hasItem('fushi_kusuri'), document.getElementById('talk').innerText.slice(0,160)];})()""")
        await W(2500); await page.screenshot(path='/home/claude/qa/fuji_smoke.png')
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

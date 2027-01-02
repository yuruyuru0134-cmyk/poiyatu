import asyncio, json, math
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560})
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        o={}
        # ---- armor repair ----
        o['table']=await page.evaluate("""(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('peaceful');
          g.armor[1]={key:'iron_chestplate',count:1,dur:40}; g.armor[0]={key:'kame_helmet',count:1,dur:10};
          g.slots[g.selected]={key:'dirt',count:5}; g.gift('iron_ingot',3); g.gift('kame_kara',1);
          g.repairAtTable(); return {chest:g.armor[1].dur, helm:g.armor[0].dur, ingots:g.allSlots().filter(s=>s.key==='iron_ingot').reduce((n,s)=>n+s.count,0)};})()""")
        o['kit']=await page.evaluate("""(()=>{const g=window.__poi; g.armor[3]={key:'iron_boots',count:1,dur:5}; g.gift('repair_kit',1); g.useRepairKit(); return g.armor[3].dur;})()""")
        await page.evaluate("(()=>{const g=window.__poi; g.armor[2]={key:'iron_leggings',count:1,dur:20}; g.gift('iron_ingot',4); g.xp=500; g.hud.inv.open('anvil');})()"); await page.wait_for_timeout(400)
        o['anvilTarget']=await page.evaluate("document.querySelector('.etarget span')?.textContent")
        await page.screenshot(path='/home/claude/qa/anvil_armor.png')
        btn = page.locator('.enchant button.recipe').first
        await btn.click(); await page.wait_for_timeout(200)
        o['anvilAfter']=await page.evaluate("window.__poi.armor[2].dur")
        await page.evaluate("window.__poi.hud.inv.close()")
        # ---- space steering ----
        await page.evaluate("(()=>{const g=window.__poi; g.creative=true; g.travel('space');})()"); await page.wait_for_timeout(4000)
        await page.mouse.click(500,280)
        await page.keyboard.down('Space'); await page.wait_for_timeout(120); await page.keyboard.up('Space'); await page.wait_for_timeout(200)
        await page.keyboard.down('Space'); await page.wait_for_timeout(120); await page.keyboard.up('Space'); await page.wait_for_timeout(1200)
        look = "(()=>{const g=window.__poi,p=g.player,m=g.sp.frame; const l=[-Math.sin(p.yaw)*Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw)*Math.cos(p.pitch)]; return {free:!g.sp.rock, up:g.sp.up, pitch:+p.pitch.toFixed(2), w:[m[0]*l[0]+m[1]*l[1]+m[2]*l[2], m[3]*l[0]+m[4]*l[1]+m[5]*l[2], m[6]*l[0]+m[7]*l[1]+m[8]*l[2]].map(v=>+v.toFixed(3))}})()"
        o['free0']=await page.evaluate(look)
        # hold W (up) 5s -> should loop past vertical
        seq=[]
        await page.keyboard.down('KeyW')
        for i in range(10): await page.wait_for_timeout(500); seq.append(await page.evaluate(look))
        await page.keyboard.up('KeyW')
        o['pitchLoop']=[(s['up'],s['pitch']) for s in seq]
        # left/right while looking up 60deg
        await page.evaluate("(()=>{const p=window.__poi.player; p.pitch=0.9;})()")
        a=await page.evaluate(look)
        await page.keyboard.down('KeyD'); await page.wait_for_timeout(300); b1=await page.evaluate(look); await page.wait_for_timeout(1200); b2=await page.evaluate(look); await page.keyboard.up('KeyD')
        ang=lambda x,y: math.degrees(math.acos(max(-1,min(1,sum(i*j for i,j in zip(x['w'],y['w']))))))
        o['turn0.3s']=round(ang(a,b1),1); o['turn1.5s']=round(ang(a,b2),1)
        await page.screenshot(path='/home/claude/qa/space_steer.png')
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

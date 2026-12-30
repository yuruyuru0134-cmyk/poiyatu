import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1100,'height':620})
        await ctx.add_init_script("localStorage.setItem('poi.quality','mid')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('peaceful'); g.time=5000; g.creative=true; g.secretWord('ふじさん',0,0,0);})()")
        await page.wait_for_timeout(9000)
        o={}
        o['mobs']=await page.evaluate("window.__poi.mobs.list.filter(m=>m.kind==='kannushi'||m.kind==='koyaban').map(m=>[m.kind,Math.round(m.x),Math.round(m.y),Math.round(m.z)])")
        # 5合目: go to hut, talk
        st = await page.evaluate("(()=>{const g=window.__poi; return g.mobs.list.filter(m=>m.kind==='koyaban').length})()")
        # teleport near 5th station keeper (lowest) via home
        async def talk(kind, idx=None):
            return await page.evaluate(f"""(()=>{{const g=window.__poi; const ms=g.mobs.list.filter(m=>m.kind==='{kind}').sort((a,b)=>b.z-a.z); const m=ms[{idx if idx is not None else 0}]; if(!m) return 'none'; if('{kind}'==='kannushi') g.kannushiTalk(); else g.koyabanTalk(m); return document.getElementById('talk').innerText; }})()""")
        o['summitTalk']=await talk('kannushi')
        await page.screenshot(path='/home/claude/qa/fuji_talk.png')
        await page.evaluate("document.querySelector('#talk .btn:last-child').click()")
        # walk to huts: need chunks loaded; teleport down slope to each keeper and talk/stamp
        res=[]
        for i in range(5):
            await page.evaluate(f"(()=>{{const g=window.__poi,p=g.player; const F={{x:{2072},z:{-49+7}}}; }})()")
        # get keeper positions from plan
        hs = await page.evaluate("window.__poi.info.fuji ? 1 : 0")
        keep = await page.evaluate("(()=>{const g=window.__poi; return g.mobs.list.filter(m=>m.kind==='koyaban').map(m=>[m.x,m.y,m.z])})()")
        o['keepers']=len(keep)
        # if keepers not spawned (chunks far), teleport down to station positions
        for i in range(5):
            await page.evaluate(f"""(()=>{{const g=window.__poi,p=g.player; const S=[[-4,58],[3,47],[-3,37],[3,29],[-2,21]][{i}]; p.x=2072+S[0]+0.5; p.z=-42+S[1]+4.5; p.y=125; p.vy=0;}})()""")
            await page.wait_for_timeout(4000)
            r = await page.evaluate("""(()=>{const g=window.__poi,p=g.player; const ms=g.mobs.list.filter(m=>m.kind==='koyaban').sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)); const m=ms[0]; if(!m) return 'none'; g.koyabanTalk(m); const txt=document.getElementById('talk').innerText; const btn=[...document.querySelectorAll('#talk .btn')].find(b=>/もらう|焼印を/.test(b.textContent)); if(btn) btn.click(); else document.querySelector('#talk .btn:last-child').click(); // second time stamp
              if (btn && /もらう/.test(btn.textContent)) { g.koyabanTalk(m); const b2=[...document.querySelectorAll('#talk .btn')].find(b=>/焼印を/.test(b.textContent)); if(b2) b2.click(); else document.querySelector('#talk .btn:last-child').click(); }
              return txt.split('\\n')[0]+' | stamps='+g.info.fuji.stamps.length; })()""")
            res.append(r)
        o['huts']=res
        if i==0: await page.screenshot(path='/home/claude/qa/fuji_hut.png')
        # back to summit, priest stamp + ohachi + goraiko
        await page.evaluate("(()=>{const g=window.__poi; g.secretWord('ふじさん',0,0,0);})()"); await page.wait_for_timeout(5000)
        r = await page.evaluate("""(async()=>{const g=window.__poi,p=g.player; const W=ms=>new Promise(r=>setTimeout(r,ms));
          g.kannushiTalk(); const b=[...document.querySelectorAll('#talk .btn')].find(b=>/御朱印/.test(b.textContent)); if(b) b.click(); else document.querySelector('#talk .btn:last-child').click();
          const staff=g.hasItem('kongo_zue_full');
          // ohachi: visit 8 lanterns
          const F={x:2072,z:-42}; for (let k=0;k<8;k++){ const a=k/8*Math.PI*2; p.x=Math.round(F.x+Math.sin(a)*6)+0.5; p.z=Math.round(F.z-Math.cos(a)*6)+0.5; p.y=g.world.surfaceY(Math.floor(p.x),Math.floor(p.z))+1.2; await W(1300);} 
          const oh=g.info.fuji.ohachi.length;
          // goraiko: stand at summit, wait dawn via priest
          p.x=F.x+0.5; p.z=F.z+4.5; p.y=g.world.surfaceY(Math.floor(p.x),Math.floor(p.z))+1.2; await W(500);
          g.kannushiTalk(); const w=[...document.querySelectorAll('#talk .btn')].find(b=>/日の出/.test(b.textContent)); if(w) w.click(); else document.querySelector('#talk .btn:last-child').click();
          await W(5000); const gr=g.info.fuji.goraiko;
          g.kannushiTalk(); const c=[...document.querySelectorAll('#talk .btn')].find(b=>/お守り/.test(b.textContent)); if(c) c.click(); else document.querySelector('#talk .btn:last-child').click();
          const charms=['tozan_omamori','hinode_omamori','ohachi_omamori'].filter(k=>g.hasItem(k));
          return {staff, oh, gr, charms, atTop: g.onFuji, p:[Math.round(p.x),Math.round(p.y),Math.round(p.z)]};})()""")
        o['summit']=r
        await page.screenshot(path='/home/claude/qa/fuji_dawn.png')
        # post
        r = await page.evaluate("""(async()=>{const g=window.__poi; const pl=g.world.gen; g.postTalk(); [...document.querySelectorAll('#talk .btn')].find(b=>/出す/.test(b.textContent)).click(); const n=g.info.fuji.letters; const s=g.spawnPoint; const p=g.player; p.x=s.x; p.z=s.z; p.y=s.y+1; await new Promise(r=>setTimeout(r,5000)); return {sent:n, arrived: g.hasItem('fuji_letter'), left: g.info.fuji.letters};})()""")
        o['post']=r
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

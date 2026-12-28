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
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();} g.setRules('normal'); g.creative=true;})()")
        out={}
        for key in ['kyoto','tokyo','osaka','izumo']:
            r = await page.evaluate("""(async(k)=>{const g=window.__poi,p=g.player; p.gravityMul=1; const kana={kyoto:'きょうと',tokyo:'とうきょう',osaka:'おおさか',izumo:'いずも'}[k];
              g['secretWord'](kana, Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
              for(let i=0;i<60;i++){ await new Promise(r=>setTimeout(r,500)); if(!g.tpHold) break; }
              await new Promise(r=>setTimeout(r,4000));
              p.gravityMul=0; p.y=g.world.surfaceY(Math.floor(p.x),Math.floor(p.z))+28; p.vy=0; p.z+=22; p.pitch=-0.62; p.yaw=0; g.time=6000;
              await new Promise(r=>setTimeout(r,6000));
              const res={pos:[Math.round(p.x),Math.round(p.y),Math.round(p.z)], city:g.inCity, mobs:g.mobs.list.map(m=>m.kind).filter(k=>k.startsWith('mura')).length, orochi:g.mobs.list.some(m=>m.kind==='yamata_orochi')};
              return res;})""", key)
            out[key]=r
            await page.screenshot(path=f'/home/claude/qa/jp_{key}.png')
        # オロチ：酒 → たおす → 宝箱
        r = await page.evaluate("""(async()=>{const g=window.__poi,p=g.player; const o=g.mobs.list.find(m=>m.kind==='yamata_orochi'); if(!o) return 'no orochi';
          g.slots[g.selected]={key:'yashiori_sake',count:1}; const ok=g['interactAnimal'](o); const drunk=o.freeze;
          g['killMob'](o); await new Promise(r=>setTimeout(r,500));
          const iz=g.inCity; return {ok, drunk, done:g.info.orochiDone, drops:g.entities?.list?.map?.(e=>e.key)?.filter?.(k=>k&&k.includes('kusanagi'))?.length};})()""")
        out['orochi']=r
        print(json.dumps(out,ensure_ascii=False)); print('errs',errs[:3])
        await b.close()
asyncio.run(main())

import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1100,'height':620})
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        r = await page.evaluate("""(async()=>{const g=window.__poi,p=g.player; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('baby'); g.time=6000;
          const W=(ms)=>new Promise(r=>setTimeout(r,ms)); const o={label:document.querySelector('[data-act="rules"]')?.textContent};
          const hp=()=>g.health.hp;
          o.hp0=hp(); g.health.invuln=0; g.hurtPlayer(g['enemyDmg'](20),'test'); o.afterBigHit=hp();
          g.hurtPlayer(6,'lava'); o.afterLava=hp();
          for(let i=0;i<15;i++){ g.health.invuln=0; g.hurtPlayer(g['enemyDmg'](8),'t'); } o.afterManyHits=hp(); o.dead=g.dead;
          g.health.hp=20; const sy=g.world.surfaceY(Math.floor(p.x),Math.floor(p.z)); p.y=sy+40; p.vy=0; await W(5000); o.afterFall40=hp();
          const bx=Math.floor(p.x)+2, bz=Math.floor(p.z); const bm=g.mobs.add('bomb_mushroom',bx+0.5,g.world.surfaceY(bx,bz)+1,bz+0.5); bm.angry=999; await W(4000); o.bombAlive=g.mobs.list.includes(bm); o.bombSwell=bm.swell; o.hpAfterBomb=hp();
          g.slots[g.selected]={key:'apple',count:1}; g.eat('apple'); o.appleLeft=g.slots[g.selected].count;
          g.slots[g.selected]={key:'stone',count:1}; g['useOne'](); o.stoneLeft=g.slots[g.selected].count;
          o.babyFly=p.babyFly; o.foodAfter=g.health.food;
          return o;})()""")
        # fly: hold jump
        await page.evaluate("(()=>{const g=window.__poi,p=g.player; p.y=g.world.surfaceY(Math.floor(p.x),Math.floor(p.z))+1; window.__y0=p.y;})()")
        await page.keyboard.down('Space'); await page.wait_for_timeout(2500); await page.keyboard.up('Space')
        r['flyUp'] = await page.evaluate("Math.round(window.__poi.player.y-window.__y0)")
        await page.screenshot(path='/home/claude/qa/baby_fly.png')
        print(json.dumps(r, ensure_ascii=False)); print('errors', errs)
        await b.close()
asyncio.run(main())

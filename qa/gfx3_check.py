import asyncio, json, sys
from playwright.async_api import async_playwright
TAG = sys.argv[1] if len(sys.argv) > 1 else 'new'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
        await ctx.add_init_script("localStorage.setItem('poi.quality','high')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','sakura'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();} g.setRules('normal'); g.creative=true;})()")
        # 舞台：高い所に 草の台・池・たいまつ・木
        await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, I=window.__poiId; const X=Math.floor(p.x), Z=Math.floor(p.z), Y=110;
          for(let dx=-12;dx<=12;dx++)for(let dz=-12;dz<=12;dz++){ g.world.set(X+dx,Y,Z+dz,I('grass')); for(let h=1;h<6;h++) g.world.set(X+dx,Y+h,Z+dz,0); }
          for(let dx=2;dx<=9;dx++)for(let dz=-4;dz<=4;dz++){ g.world.set(X+dx,Y,Z+dz,I('water')); g.world.set(X+dx,Y-1,Z+dz,I('sand')); }
          for(const [dx,dz] of [[-3,-3],[-3,3],[0,-6],[0,6],[-6,0]]) g.world.set(X+dx,Y+1,Z+dz,I('torch'));
          for(let h=1;h<=4;h++) g.world.set(X-5,Y+h,Z-5,I('log')); for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let h=4;h<=6;h++) if(g.world.get(X-5+dx,Y+h,Z-5+dz)===0) g.world.set(X-5+dx,Y+h,Z-5+dz,I('leaves'));
          for(const [dx,dz,k] of [[-2,2,'stone_bricks'],[-2,3,'planks'],[-1,2,'cobblestone']]) g.world.set(X+dx,Y+1,Z+dz,I(k));
          p.x=X-8.5; p.z=Z+0.5; p.y=Y+3; p.vy=0; p.yaw=-Math.PI/2; p.pitch=-0.35; p.flying=true;
          await new Promise(r=>setTimeout(r,2500));})()""")
        for name, js in [('close', "g.time=6000; const I=window.__poiId; p.pitch=-0.15; const e=g.renderer.camera.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz), ux=Math.round(fx/l), uz=Math.round(fz/l), sx=-uz, sz=ux; const bx=Math.floor(p.x), bz=Math.floor(p.z), by=Math.floor(p.y); const ks=['stone','cobblestone','planks','log','sand','dirt','gravel','diamond_ore','gold_block','stone_bricks','wata_red','deepslate']; ks.forEach((k,i)=>{ const c=(i%4)-2, r=Math.floor(i/4); g.world.set(bx+ux*3+sx*c, by+1-r, bz+uz*3+sz*c, I(k)); });"), ('day', "g.time=6000; g.weather.clear(Math.random);"), ('sunset', "g.time=11800;"), ('night', "g.time=18000;"), ('rain', "g.time=6000; g.weather.raining=true; g.weather.level=1;"), ('under', "g.time=6000; g.weather.clear(Math.random); const I=window.__poiId; p.x=Math.floor(p.x)+11.5; p.y=110.2; p.pitch=-0.6;")]:
            await page.evaluate(f"(async()=>{{const g=window.__poi, p=g.player; {js} await new Promise(r=>setTimeout(r,1800));}})()")
            await page.screenshot(path=f'/home/claude/qa/g3_{TAG}_{name}.png')
        print('errs', errs[:3])
        await b.close()
asyncio.run(main())

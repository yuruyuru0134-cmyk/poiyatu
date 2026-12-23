import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();}})()")
        r = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, c=g.renderer.camera, out={};
          const bx=Math.floor(p.x), bz=Math.floor(p.z);
          for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++){ g.world.set(bx+x,99,bz+z,2); for(let y=100;y<108;y++) g.world.set(bx+x,y,bz+z,0); }
          p.x=bx+0.5; p.y=100; p.z=bz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,600));
          const e=c.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz), ux=Math.round(fx/l), uz=Math.round(fz/l), sx=-uz, sz=ux;
          const at=(f,s)=>[bx+ux*f+sx*s, bz+uz*f+sz*s];
          g.setRules('normal');
          const z=g.mobs.add('zombie', bx+2.5, 100, bz+0.5);
          out.xp0=g.xp; g.mobs.hurt(z, 999, bx, bz, 0); g['killMob'](z);
          out.orbs=g.xpOrbs.list.map(o=>o.value).join(',');
          await new Promise(r=>setTimeout(r,2500));
          out.orbsLeft=g.xpOrbs.list.length; out.xp1=g.xp;
          g.mobs.add('zombie', bx+5.5, 100, bz+0.5);
          out.before=g.mobs.list.filter(m=>m.kind==='zombie').length;
          g.setRules('peaceful'); out.after=g.mobs.list.filter(m=>m.kind==='zombie').length;
          g.health.food=5; await new Promise(r=>setTimeout(r,1100)); out.food=g.health.food;
          g.setRules('hard'); out.label=document.querySelector('[data-act="rules"]').textContent;
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/xporb.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

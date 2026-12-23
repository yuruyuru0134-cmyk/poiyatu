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
          // 前に水たまり
          const e2=c.matrixWorld.elements; for(let f=2;f<=6;f++) for(let s2=-2;s2<=2;s2++){ const x=bx+Math.round(-e2[8]/Math.hypot(e2[8],e2[10]))*f + s2*0, z=bz+Math.round(-e2[10]/Math.hypot(e2[8],e2[10]))*f + s2; g.world.set(x,99,z,10); }
          await new Promise(r=>setTimeout(r,500));
          g.slots[0]={key:'fishing_rod',count:1,dur:64}; g.hud.renderHotbar(); g.select(0);
          g.tryShoot(window.innerWidth/2, window.innerHeight*0.72); await new Promise(r=>setTimeout(r,300));
          out.casting=!!g.fish; if(g.fish) g.fish.wait=2;
          await new Promise(r=>setTimeout(r,250));
          out.bite=g.fish?.bite; out.toast1=document.getElementById('toast').innerText;
          g.tryShoot(window.innerWidth/2, window.innerHeight*0.72); await new Promise(r=>setTimeout(r,200));
          out.toast2=document.getElementById('toast').innerText; out.dur=g.slots[0].dur; out.items=g.slots.filter(s=>s.key).map(s=>s.key).join(',');
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/fishing.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

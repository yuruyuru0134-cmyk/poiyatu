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
          const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
          g.openRiftNear(3,5); const [rx,ry,rz]=g.riftAt;
          const goIn=async()=>{ p.x=rx+0.5; p.y=ry; p.z=rz+0.5; p.vx=p.vy=p.vz=0; await wait(800); };
          await goIn(); out.noSuit=g.dim;
          g.armor[0]={key:'space_helmet',count:1,dur:300}; g.armor[1]={key:'space_suit',count:1,dur:400};
          await wait(3200); await goIn(); out.withSuit=g.dim;
          await wait(1500);
          g.player.yaw=2.6; g.toggleView(); await wait(1200);
          window.__ok=1;
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/suit.png')
        r2 = await page.evaluate("(async()=>{const g=window.__poi; g.toggleView(); g.armor[1]={key:'',count:0}; await new Promise(r=>setTimeout(r,4500)); return g.dim;})()")
        print('afterRemove', r2)
        print('errs', errs)
        await b.close()
asyncio.run(main())

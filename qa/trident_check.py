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
          for(let x=-14;x<=14;x++)for(let z=-14;z<=14;z++){ g.world.set(bx+x,99,bz+z,3); for(let y=100;y<106;y++) g.world.set(bx+x,y,bz+z,0); }
          p.x=bx+0.5; p.y=100; p.z=bz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,800));
          const W=window.innerWidth/2, H=window.innerHeight/2;
          g.slots[0]={key:'trident',count:1,dur:250,ench:{loyalty:3}}; g.hud.renderHotbar(); g.select(0);
          g.tryShoot(W,H-20); out.afterThrow=g.slots[0].key||'(空)';
          let back=false; for(let i=0;i<60;i++){ await new Promise(r=>setTimeout(r,100)); if(g.slots.some(s=>s.key==='trident')){back=true;break;} }
          out.loyaltyBack=back; out.durAfter=g.slots.find(s=>s.key==='trident')?.dur;
          // 激流：水に立って
          const sl=g.slots.findIndex(s=>s.key==='trident'); g.slots[sl]={key:'trident',count:1,dur:250,ench:{riptide:3}}; g.select(sl);
          g.tryShoot(W,H); out.dryToast=document.getElementById('toast').innerText;
          g.world.set(Math.floor(p.x),100,Math.floor(p.z),10); await new Promise(r=>setTimeout(r,300));
          const x0=p.x,z0=p.z; g.tryShoot(W,H+60); await new Promise(r=>setTimeout(r,1500));
          out.riptideMoved=Math.hypot(p.x-x0,p.z-z0).toFixed(1);
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/trident.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

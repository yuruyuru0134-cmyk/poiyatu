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
        r = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, c=g.renderer.camera;
          ['flame_sword','ice_sword','wind_sword'].forEach((k,i)=>{g.slots[i]={key:k,count:1};}); g.hud.renderHotbar();
          const bx=Math.floor(p.x), bz=Math.floor(p.z);
          for(let x=-12;x<=12;x++)for(let z=-12;z<=12;z++){ g.world.set(bx+x,99,bz+z,3); for(let y=100;y<104;y++) g.world.set(bx+x,y,bz+z,0); }
          p.x=bx+0.5; p.y=100; p.z=bz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,800));
          g.hud.zukanPop?.close?.(); document.querySelectorAll('.zk-pop,.zukan-pop').forEach(e=>e.remove());
          const e=c.matrixWorld.elements; const fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz);
          const at=(d,s)=>[p.x+fx/l*d - fz/l*s, p.y, p.z+fz/l*d + fx/l*s];
          const mk=(d,s)=>{const [x,y,z]=at(d,s); return g.mobs.add('zombie',x,y+0.5,z);};
          const a=mk(4,-2), a2=mk(4.5,-3), b=mk(4,0), b2=mk(5,0.8), w=mk(4,2.2), w2=mk(5,3);
          const out={}; let out0;
          g.elementHit(a,'flame'); g.elementHit(b,'ice'); const w2x=w2.x, w2z=w2.z; g.elementHit(w,'wind'); await new Promise(r=>setTimeout(r,250)); out0=document.body.innerText.includes('ふきとべ');
          await new Promise(r=>setTimeout(r,900));
          out.burnA=a.burn; out.burnA2=a2.burn; out.freezeB=b.freeze; out.slowB2=b2.slow; out.toast=out0; out.w2moved=Math.hypot(w2.x-w2x,w2.z-w2z).toFixed(2);
          return out;})()""")
        print(json.dumps(r))
        await page.screenshot(path='/home/claude/qa/element.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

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
          // 前の畑：植えるテスト
          const h0=g.pick(window.innerWidth/2, window.innerHeight*0.8); const px0=h0.x, pz0=h0.z; g.world.set(px0,99,pz0,42); out.hit=h0.y;
          g.slots[0]={key:'carrot',count:5}; g.hud.renderHotbar(); g.select(0);
          await new Promise(r=>setTimeout(r,200));
          g.use(window.innerWidth/2, window.innerHeight*0.8);
          await new Promise(r=>setTimeout(r,200));
          out.planted=g.world.get(px0,100,pz0); out.toast=document.getElementById('toast').innerText; out.farmland=g.world.get(px0,99,pz0); out.left=g.slots[0].count;
          // 段階を並べる
          const base={carrot:185,potato:193,beetroot:201};
          let row=0; for (const k of ['carrot','potato','beetroot']) { for(let i=0;i<8;i+=2){ const [x,z]=at(4+row,i/2-2); g.world.set(x,99,z,42); g.world.set(x,100,z,base[k]+ (i===6?7:i)); } row++; }
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/crops.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

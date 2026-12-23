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
          for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++){ g.world.set(bx+x,99,bz+z,3); for(let y=100;y<108;y++) g.world.set(bx+x,y,bz+z,0); }
          p.x=bx+0.5; p.y=100; p.z=bz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,600));
          const e=c.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz), ux=Math.round(fx/l), uz=Math.round(fz/l), sx=-uz, sz=ux;
          // 101 stone_bricks... ids: find by name via slots trick
          const ids=[95,96,97,98,99,100].map(i=>i+21); // stone_bricks group starts at 95+21=116
          [116,117,118,119,120,121].forEach((id,i)=>g.world.set(bx+ux*4+sx*(i-3), 100, bz+uz*4+sz*(i-3), id));
          // 階段の道：前へ 1マスごとに ハーフ→ブロック
          g.world.set(bx+ux*1,100,bz+uz*1,95); g.world.set(bx+ux*2,100,bz+uz*2,3); g.world.set(bx+ux*2,101,bz+uz*2,95);
          await new Promise(r=>setTimeout(r,900));
          const y0=p.y; g.input.forward=1; await new Promise(r=>setTimeout(r,900)); g.input.forward=0;
          out.climbed=(p.y-y0).toFixed(2);
          p.x=bx+0.5; p.y=100; p.z=bz+0.5;
          await new Promise(r=>setTimeout(r,600));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/slab.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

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
          const at=(f,s)=>[bx+ux*f+sx*s, bz+uz*f+sz*s];
          // フェンスの列（門入り）、塀、ガラス板、トラップドア
          for(let s=-4;s<=-1;s++){ const [x,z]=at(4,s); g.world.set(x,100,z, s===-2?136:131); }
          for(let s=1;s<=3;s++){ const [x,z]=at(4,s); g.world.set(x,100,z,133); }
          for(let s=1;s<=3;s++){ const [x,z]=at(6,s); g.world.set(x,100,z,135); g.world.set(x,101,z,135); }
          { const [x,z]=at(2,-1); g.world.set(x,100,z,140); }
          { const [x,z]=at(2,1); g.world.set(x,100,z,141); }
          await new Promise(r=>setTimeout(r,900));
          // 前のフェンスへ歩いてジャンプしても越えられない
          const [fx2,fz2]=at(4,-1); p.x=fx2-ux*2+0.5; p.z=fz2-uz*2+0.5; p.y=100;
          g.input.forward=1; g.input.jump=true; await new Promise(r=>setTimeout(r,1500)); g.input.forward=0; g.input.jump=false;
          const along=(p.x-(bx+0.5))*ux+(p.z-(bz+0.5))*uz; out.passedFence = along>4.5; out.along=along.toFixed(2); out.y=p.y.toFixed(2);
          p.x=bx+0.5; p.y=100; p.z=bz+0.5;
          await new Promise(r=>setTimeout(r,700));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/fence.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

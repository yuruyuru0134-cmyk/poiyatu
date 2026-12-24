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
          await wait(2500);
          let f=null; const X=Math.floor(p.x),Z=Math.floor(p.z);
          for(let dx=-90;dx<=90&&!f;dx++)for(let dz=-90;dz<=90&&!f;dz++){ const x=X+dx,z=Z+dz; if(!g.world.getChunk(Math.floor(x/16),Math.floor(z/16))) continue; for(let y=50;y<110;y++) if(g.world.get(x,y,z)===361){f=[x,y,z];break;} }
          out.found=f; out.dist=f&&Math.round(Math.hypot(f[0]-p.x,f[2]-p.z));
          // 近くに立って 見る（宇宙服なし）
          p.x=f[0]+0.5; p.z=f[2]-3.5; p.y=f[1]+1.5; p.yaw=Math.PI; p.pitch=-0.6; p.vy=0;
          await wait(1800);
          window.__f=f;
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/rift_ground.png')
        r2 = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, f=window.__f, wait=(ms)=>new Promise(r=>setTimeout(r,ms)); const o={};
          p.x=f[0]+0.5; p.z=f[2]+0.5; p.y=f[1]+0.2; await wait(900); o.noSuit=g.dim;
          g.armor[0]={key:'space_helmet',count:1,dur:300}; g.armor[1]={key:'space_suit',count:1,dur:400}; await wait(3300);
          p.x=f[0]+0.5; p.z=f[2]+0.5; p.y=f[1]+0.2; await wait(1200); o.suit=g.dim; o.back=g.info.riftBack;
          await wait(1500); const sp=g.world.space.homeRift(); p.x=sp[0]+0.5; p.z=sp[2]+0.5; p.y=sp[1]+0.2; await wait(1500);
          o.returned=g.dim; o.pos=[Math.round(p.x),Math.round(p.y),Math.round(p.z)];
          await wait(2500); o.stillOver=g.dim; return o;})()""")
        print(json.dumps(r2))
        await page.evaluate("(()=>{window.__poi.hud.openMap ? window.__poi.hud.openMap() : document.getElementById('btn-map')?.click();})()")
        await page.wait_for_timeout(1200)
        await page.screenshot(path='/home/claude/qa/rift_map.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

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
          // 1) ひみつの言葉で 裂け目
          g.secretWord('うちゅうへ', bx, 100, bz); out.rift=!!g.riftAt;
          // 2) 宝の地図
          g.readMap(); out.tr=JSON.stringify(g.info.treasure);
          const tr=g.info.treasure; p.x=tr.x+0.5; p.z=tr.z+0.5; p.y=g.world.surfaceY(tr.x,tr.z)+1;
          for(let i=0;i<30 && !g.world.getChunk(Math.floor(tr.x/16),Math.floor(tr.z/16));i++) await wait(200);
          await wait(1500); out.trFound=!!g.info.treasure.found;
          // 3) プレゼント
          g.info.presentDay=undefined; g.tickCount=1000; p.onGround=true; await wait(1500); out.present=g.info.presentDay||'none';
          // 4) じゅうたん
          const v=g.vehicles.add('flying_carpet', p.x, p.y+0.5, p.z, p.yaw); g.vehicle=v; v.ridden=true; window.__v=v; window.__vy=v.y;
                    return out;})()""")
        await page.keyboard.down('Space'); await page.wait_for_timeout(900); await page.keyboard.up('Space')
        out2 = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, out={}; const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
          out.carpetUp=Math.round((window.__v.y-window.__vy)*10)/10; g.leaveVehicle();
          // 5) 流れ星
          g.dropMeteor(); out.meteor=!!g.meteor; await wait(3500); out.meteorDone=!g.meteor;
          // 6) 宇宙へ
          g.travel('space'); await wait(2500);
          out.dim=g.dim; out.grav=g.player.gravityMul; out.pos=[Math.round(p.x),Math.round(p.y),Math.round(p.z)];
          window.__jy=p.y;
          return out;})()""")
        await page.keyboard.down('Space'); await page.wait_for_timeout(120); await page.keyboard.up('Space')
        out3 = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player; let top=p.y; for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r,50)); top=Math.max(top,p.y); } return {jumpH: Math.round((top-window.__jy)*10)/10, fps: g.fps};})()""")
        print(json.dumps(r, ensure_ascii=False), json.dumps(out2, ensure_ascii=False), json.dumps(out3))
        r = await page.evaluate("""(async()=>{ await new Promise(r=>setTimeout(r,1500));
          return 1;})()""")
        await page.screenshot(path='/home/claude/qa/space.png')
        await page.evaluate("(async()=>{const g=window.__poi; g.player.pitch=0.25; g.player.yaw=0.9; await new Promise(r=>setTimeout(r,1200));})()")
        await page.screenshot(path='/home/claude/qa/space2.png')
        r2 = await page.evaluate("(async()=>{const g=window.__poi; g.travel('over'); await new Promise(r=>setTimeout(r,1500)); return [g.dim, Math.round(g.player.x), Math.round(g.player.z), JSON.stringify(g.info.riftBack)];})()")
        print(r2)
        print('errs', errs)
        await b.close()
asyncio.run(main())

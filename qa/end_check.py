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
          const I={"end_portal_frame": 349, "end_portal_frame_eye": 350, "end_portal": 351, "end_crystal": 353, "obsidian": 88, "bedrock": 19, "end_stone": 345, "end_gateway": 352, "dragon_egg": 354, "shulker_box": 356, "stone": 3};
          const ox=bx+4, oz=bz, oy=100;
          for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){ g.world.set(ox+i,oy,oz+j,(Math.abs(i)===2||Math.abs(j)===2)&&!(Math.abs(i)===2&&Math.abs(j)===2)?I.end_portal_frame_eye:0); }
          g.world.set(ox+2,oy,oz,I.end_portal_frame);
          out.open0=g.checkEndPortal(ox+2,oy,oz);
          g.world.set(ox+2,oy,oz,I.end_portal_frame_eye);
          out.open1=g.checkEndPortal(ox+2,oy,oz); out.center=g.world.get(ox,oy,oz)===I.end_portal;
          g.slots[g.selected]={key:'ender_eye',count:3}; g.throwEye(); out.eye=!!g.eye;
          await new Promise(r=>setTimeout(r,2400)); out.eyeDone=!g.eye;
          p.x=ox+0.5; p.y=oy+0.2; p.z=oz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,800));
          out.dim=g.dim; out.pos=[Math.round(p.x),Math.round(p.y),Math.round(p.z)];
          const dr=g.mobs.list.find(m=>m.kind==='kurotatsu'); out.dragon=!!dr; out.dhp=dr&&dr.hp;
          await new Promise(r=>setTimeout(r,3000));
          window.__shot1=true;
          if(dr){ dr.hp=150; await new Promise(r=>setTimeout(r,1500)); out.healed=dr.hp; dr.x=0; dr.y=90; dr.z=0; g.mobs.hurt(dr,999,0,0,0); g['killMob'](dr); }
          out.dead=g.info.dragonDead; let ey=-1; for(let y=40;y<110;y++) if(g.world.get(0,y,0)===I.dragon_egg) ey=y; out.egg=ey;
          let pt=0; for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)for(let y=40;y<110;y++) if(g.world.get(x,y,z)===I.end_portal) pt++; out.exitPortal=pt;
          let gw=0; for(let x=-100;x<=100;x++)for(let z=-100;z<=100;z++) if(g.world.get(x,74,z)===I.end_gateway) gw++; out.gateway=gw;
          out.mobs=[...new Set(g.mobs.list.map(m=>m.kind))].join(',');
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/end.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

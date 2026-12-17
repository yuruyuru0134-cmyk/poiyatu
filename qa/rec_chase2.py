import asyncio, base64
from playwright.async_api import async_playwright
import sys
FR=24; SEC=6
TEST=len(sys.argv)>1; SZ=float(sys.argv[1]) if TEST else -0.9
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':960,'height':540})).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','20261213'); await page.click('[data-mode="creative"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.add_style_tag(content='#hud,#toast,#vital,#clock{visibility:hidden!important}')
        await page.evaluate(('''(()=>{const g=window.__poi,p=g.player;
          g.settings.view='third'; g.time=3500; g.weather.raining=false; g.weather.level=0; g.weather.left=1e9;
          g.mobs.tick=()=>{}; g.mobs.trySpawn=()=>false; g.mobs.trySpawnAnimal=()=>false;
          for (const m of [...g.mobs.list]) g.mobs.remove(m);
          g.slots[g.selected]={key:'',count:0}; window.__P2=false;
          p.update=()=>{}; for (let x=10;x<72;x++) for (let z=0;z<22;z++) for (let y=60;y<100;y++) { const id=g.world.get(x,y,z); if (id===5||id===7) g.world.set(x,y,z,0); }
          p.x=16; p.z=11.5; p.y=g.world.surfaceY(16,11)+1; p.yaw=-Math.PI/2; p.pitch=0;
          window.__chasers=[['zombie',1.9,0.0],['bomb_mushroom',3.4,0.6],['zombie',4.8,-0.5]].map(([k,off,dz])=>{ g.mobs.add(k,p.x-off,p.y,p.z+dz); const m=g.mobs.list[g.mobs.list.length-1]; return {m,off,dz}; });
          window.__SZ=%s; window.__T=performance.now(); const realNow=performance.now.bind(performance); performance.now=()=>window.__T;
          const of=g.mobs.frame.bind(g.mobs); g.mobs.frame=(al,tm)=>{ of(al,tm); const t=window.__t||0, u=window.__u||0; for (const c of window.__chasers) { const m=c.m; if (m.parts.armL && u>0.5) { m.parts.armL.rotation.x=Math.PI-0.2+Math.sin(t*24+c.off)*0.3; m.parts.armR.rotation.x=Math.PI-0.2-Math.sin(t*24+c.off)*0.3; } } };
          const orig=g.updateCamera.bind(g);
          g.updateCamera=(dt)=>{ orig(dt); const a=g.avatar, t=window.__t||0, cam=g.renderer.camera;
            // 両手を挙げてバタバタ
            const u=window.__u||0;
            if (u < 0.35) { // 急ブレーキ：前のめりで両手を挙げたまま
              a.armL.rotation.x = Math.PI - 0.1; a.armR.rotation.x = Math.PI - 0.1; a.armL.rotation.z = -0.45; a.armR.rotation.z = 0.45;
              a.root.rotation.z = 0; a.root.rotation.x = -0.25*Math.sin(u/0.35*Math.PI);
            } else if (u < 1.0) { // 振り返って剣を振り上げる
              const k=Math.min(1,(u-0.35)/0.25); a.root.rotation.x=0;
              a.armL.rotation.x = 0.3; a.armL.rotation.z = -0.3; a.armR.rotation.z = 0.6;
              a.armR.rotation.x = Math.PI*0.95*k + Math.sin(u*30)*0.08*k;
              a.root.position.y += (u>0.6 && u<0.85) ? Math.sin((u-0.6)/0.25*Math.PI)*0.35 : 0;
            } else { // 剣をぶんぶん振り回して追いかける
              a.armR.rotation.x = Math.PI*0.75 + Math.sin(t*14)*1.0; a.armR.rotation.z = 0.5 + Math.sin(t*7)*0.3;
              a.armL.rotation.x = 1.2 + Math.sin(t*11)*0.4; a.armL.rotation.z = -0.25;
              a.root.position.y += Math.abs(Math.sin(t*11))*0.16;
            }
            a.head.rotation.y = 0; a.head.rotation.x = 0.05; if (g.avatarHeld) g.avatarHeld.scale.setScalar(2.0);
            if (u < 1.0) { cam.position.set(window.__X0+3.3, p.y+2.0, p.z+3.7); cam.lookAt(window.__X0-2.0, p.y+0.95, p.z); }
            else { const cx=p.x-2.0; cam.position.set(cx-1.8, p.y+1.9, p.z+4.6); cam.lookAt(cx, p.y+0.8, p.z); }
            if (!window.__marks) { const sl=a.armL.children[0]; window.__marks=window.__chasers.map(()=>{ const g2=new sl.constructor(new sl.geometry.constructor(0.12,0.42,0.12), new sl.material.constructor({color:0xffe14a, emissive:0x806010})); const d=new sl.constructor(new sl.geometry.constructor(0.12,0.12,0.12), g2.material); d.position.y=-0.34; g2.add(d); a.root.parent.add(g2); return g2; }); }
            window.__marks.forEach((mk,i)=>{ const m=window.__chasers[i].m; const on = u>0.5 && u<1.25; mk.visible=on; mk.position.set(m.x, m.y+(m.kind==='zombie'?2.6:1.8)+Math.sin(t*20)*0.05, m.z); });
          };
        })()''') % SZ)
        await page.wait_for_timeout(3000)
        X0=18+5.2*6
        await page.evaluate(f'window.__X0={X0}')
        N=24*7
        for f in (range(-6, int(sys.argv[2]) if len(sys.argv)>2 else N) if True else 0):
            u=max(0,f)/FR; t=6+u
            await page.evaluate(f"""(()=>{{const g=window.__poi,p=g.player,u={u},t={t},X0={X0};
              window.__t=t; window.__u=u; const W=g.world; const sy=(x,z)=>W.surfaceY(Math.floor(x),Math.floor(z))+1;
              if (u>=0.45 && g.slots[g.selected].key!=='iron_sword') g.slots[g.selected]={{key:'iron_sword',count:1}};
              let px, back=false;
              if (u<1.0) {{ px = X0 + 1.2*Math.min(1,u/0.3) - 0.6*Math.min(1,u/0.3)**2; p.vx=0; p.yaw = u<0.35 ? -Math.PI/2 : -Math.PI/2 + Math.PI*Math.min(1,(u-0.35)/0.2); }}
              else {{ px = X0+0.6 - 5.8*(u-1.0); p.vx=-5.8; p.yaw=Math.PI/2; }}
              p.vz=0; p.onGround=true; p.x=px; p.y += (sy(px,p.z)-p.y)*0.5;
              for (const c of window.__chasers) {{ const m=c.m;
                let mx, yaw;
                if (u<0.5) {{ mx = X0-c.off + 5.2*u*(1-u); yaw=-Math.PI/2; }}
                else if (u<1.0) {{ mx = X0-c.off + 5.2*0.25 - 1.5*(u-0.5); yaw = (u<0.8 ? -Math.PI/2 : Math.PI/2); }}
                else {{ const lead=1.4+c.off*0.55, from=X0-c.off+5.2*0.25-0.75, k=Math.min(1,(u-1.0)/0.5); mx = (from*(1-k) + (px-lead)*k) - (u<1.5? 3.0*(u-1.0)*(1-k):0); yaw=Math.PI/2; }}
                m.x = mx + Math.sin(t*3+c.off)*0.2; m.z=p.z+c.dz; const ty=sy(m.x,m.z);
                let hop = 0; if (u>0.5 && u<0.85) hop = Math.sin((u-0.5)/0.35*Math.PI)*0.9;
                c.by = (c.by ?? ty); c.by += (ty-c.by)*0.5; m.y = c.by + hop;
                if (m.kind==='bomb_mushroom' && u>=1.0) m.y = ty + Math.abs(Math.sin(t*10))*0.5;
                m.yaw=yaw; m.walk=(m.walk||0)+(u<1?0.5:6.4)/{FR}; m.px=m.x; m.py=m.y; m.pz=m.z; }}
              window.__T += 1000/{FR}; }})()""")
            await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            if f>=0: await page.screenshot(path=f'rec2/f{f:04d}.jpg', type='jpeg', quality=92)
        print('errors', errs)
        await b.close()
asyncio.run(main())

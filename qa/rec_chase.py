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
          g.slots[g.selected]={key:'',count:0};
          p.update=()=>{}; for (let x=10;x<72;x++) for (let z=0;z<22;z++) for (let y=60;y<100;y++) { const id=g.world.get(x,y,z); if (id===5||id===7) g.world.set(x,y,z,0); }
          p.x=16; p.z=11.5; p.y=g.world.surfaceY(16,11)+1; p.yaw=-Math.PI/2; p.pitch=0;
          window.__chasers=[['zombie',1.9,0.0],['bomb_mushroom',3.4,0.6],['zombie',4.8,-0.5]].map(([k,off,dz])=>{ g.mobs.add(k,p.x-off,p.y,p.z+dz); const m=g.mobs.list[g.mobs.list.length-1]; return {m,off,dz}; });
          window.__SZ=%s; window.__T=performance.now(); const realNow=performance.now.bind(performance); performance.now=()=>window.__T;
          const orig=g.updateCamera.bind(g);
          g.updateCamera=(dt)=>{ orig(dt); const a=g.avatar, t=window.__t||0, cam=g.renderer.camera;
            // 両手を挙げてバタバタ
            a.armL.rotation.x = Math.PI - 0.1 + Math.sin(t*22)*0.25; a.armR.rotation.x = Math.PI - 0.1 - Math.sin(t*22)*0.25;
            a.armL.rotation.z = window.__SZ; a.armR.rotation.z = -window.__SZ;
            // ときどき後ろを振り返る
            const look = Math.max(0, Math.sin(t*1.6 - 0.8)); a.head.rotation.y = -look*1.1; a.head.rotation.x = 0.1;
            a.root.position.y += Math.abs(Math.sin(t*11))*0.18;
            cam.position.set(p.x+3.3, p.y+2.0, p.z+3.7); cam.lookAt(p.x-2.0, p.y+0.95, p.z);
            // 汗のしずく（水色の小さな粒が頭から飛ぶ）
            if (!window.__sweat) { const sl=a.armL.children[0]; window.__sweat=[0,1,2].map(()=>{ const m=new sl.constructor(new sl.geometry.constructor(0.07,0.12,0.07), new sl.material.constructor({color:0x8fdcff, emissive:0x204060})); a.root.parent.add(m); return m; }); }
            const sw=window.__sweat; if (sw) sw.forEach((d,i)=>{ const ph=((t*2.2+i*0.33)%%1); d.position.set(p.x-0.1+ph*0.5, p.y+1.95+Math.sin(ph*Math.PI)*0.35+ (Math.abs(Math.sin(t*11))*0.18), p.z+(i-1)*0.32*(1+ph)); d.scale.setScalar(1-ph*0.6); d.visible=true; });
          };
        })()''') % SZ)
        await page.wait_for_timeout(3000)
        speed=5.2
        for f in (range(-12, 20) if TEST else range(-12, FR*SEC)):
            t=max(0,f)/FR
            await page.evaluate(f'''(()=>{{const g=window.__poi,p=g.player,t={t},sp={speed};
              window.__t=t; const W=g.world; const sy=(x,z)=>W.surfaceY(Math.floor(x),Math.floor(z))+1;
              const nx=18+sp*t; p.vx=sp; p.vz=0; p.onGround=true; p.x=nx; p.y+= (sy(nx,p.z)-p.y)*0.5;
              for (const c of window.__chasers) {{ const m=c.m; m.px=m.x; m.pz=m.z; m.py=m.y;
                m.x=nx-c.off + Math.sin(t*3+c.off)*0.2; m.z=p.z+c.dz; const ty=sy(m.x,m.z); m.y += (ty-m.y)*0.5;
                if (m.kind==='bomb_mushroom') m.y = ty + Math.abs(Math.sin(t*9))*0.45;
                m.yaw=-Math.PI/2; m.walk=(m.walk||0)+sp/{FR}; m.px=m.x; m.py=m.y; m.pz=m.z; }}
              window.__T += 1000/{FR}; }})()''')
            await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            if f>=0: await page.screenshot(path=f'rec/f{f:04d}.jpg', type='jpeg', quality=92)
        print('errors', errs)
        await b.close()
asyncio.run(main())

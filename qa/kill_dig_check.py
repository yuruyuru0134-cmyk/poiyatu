import asyncio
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
        await page.wait_for_timeout(1500)
        await page.wait_for_timeout(1500)
        g='window.__poi'
        info = await page.evaluate('''(()=>{const g=window.__poi,p=g.player,w=g.world; g.hud.showTip=()=>{};
          // 平らな場所：足元を石でならす
          const bx=Math.floor(p.x), bz=Math.floor(p.z), by=Math.floor(p.y)-1;
          for(let dx=-3;dx<=3;dx++)for(let dz=-6;dz<=2;dz++){w.set(bx+dx,by,bz+dz,2); for(let k=1;k<4;k++) w.set(bx+dx,by+k,bz+dz,0);}
          p.x=bx+0.5;p.z=bz+0.5;p.y=by+1;p.yaw=0;p.pitch=-0.25;
          const m=g.mobs.add('zombie',bx+0.5,by+1,bz-2.0+0.5); m.hp=3; window.__z=m;
          return [bx,by,bz];})()''')
        print('setup', info)
        await page.wait_for_timeout(500)
        # 敵をタップして倒す（指を押してすぐ離す）
        for k in range(8):
            alive = await page.evaluate("window.__poi.mobs.list.includes(window.__z)")
            if not alive: break
            zx = await page.evaluate("(()=>{const g=window.__poi,m=window.__z,v=new window.__poi.renderer.camera.position.constructor(m.x,m.y+1,m.z);v.project(g.renderer.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];})()")
            await page.mouse.move(zx[0], zx[1]); await page.mouse.down(); await page.wait_for_timeout(120); await page.mouse.up(); await page.wait_for_timeout(600)
        print('killed', not await page.evaluate("window.__poi.mobs.list.includes(window.__z)"))
        # 敵がいた所の足元のブロックを長押しで壊す
        tgt = await page.evaluate('''(()=>{const g=window.__poi,[bx,by,bz]=%s;const THREE_V=g.renderer.camera.position.constructor;const v=new THREE_V(bx+0.5,by+1.0,bz-2+0.5);v.project(g.renderer.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight, g.world.get(bx,by,bz-2)];})()''' % info)
        print('target', tgt)
        await page.mouse.move(tgt[0], tgt[1]+8); await page.mouse.down(); await page.wait_for_timeout(4000); await page.mouse.up()
        print('after', await page.evaluate("window.__poi.world.get(%d,%d,%d)" % (info[0], info[1], info[2]-2)), 'hold', await page.evaluate("JSON.stringify(window.__poi.hold)"))
        # 敵を押さえたまま倒して、そのまま押し続けた場合
        await page.evaluate('''(()=>{const g=window.__poi,[bx,by,bz]=%s; g.world.set(bx,by,bz-2,2); const m=g.mobs.add('zombie',bx+0.5,by+1,bz-2+0.5); m.hp=2; window.__z=m;})()''' % info)
        await page.wait_for_timeout(300)
        zx = await page.evaluate("(()=>{const g=window.__poi,m=window.__z,v=new g.renderer.camera.position.constructor(m.x,m.y+0.4,m.z);v.project(g.renderer.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];})()")
        await page.mouse.move(zx[0], zx[1]); await page.mouse.down(); await page.wait_for_timeout(2500)
        print('held kill', not await page.evaluate("window.__poi.mobs.list.includes(window.__z)"), 'hold', await page.evaluate("JSON.stringify(window.__poi.hold)"))
        await page.mouse.move(tgt[0], tgt[1]+8); await page.wait_for_timeout(3000)
        print('held then dig', await page.evaluate("window.__poi.world.get(%d,%d,%d)" % (info[0], info[1], info[2]-2)))
        await page.mouse.up()
        print('errors', errs)
        await b.close()
asyncio.run(main())

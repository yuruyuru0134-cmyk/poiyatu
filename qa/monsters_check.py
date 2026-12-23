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
          g.setRules('normal'); g.time=Math.floor(g.time/24000)*24000+6000;
          const ks=['honeyumi','yatsuashi','noppokage','kusurimajo','purupuru_l','purupuru_m','purupuru_s','shizumi','yozoraei'];
          const ms=ks.map((k,i)=>{const [x,z]=at(5,(i-4)*1.3); const m=g.mobs.add(k,x+0.5,100,z+0.5); m.yaw=Math.atan2(ux,uz); return m;});
          ms[8].y=101.5;
          g.paused=true; await new Promise(r=>setTimeout(r,500));
          out.n=ms.length;
          return out;})()""")
        await page.screenshot(path='/home/claude/qa/monsters.png')
        r2 = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, out={};
          g.paused=false; for(const m of [...g.mobs.list]) g.mobs.remove(m);
          const bx=Math.floor(p.x), bz=Math.floor(p.z);
          // ホネユミ：撃つ
          const sk=g.mobs.add('honeyumi', bx+8.5, 100, bz+0.5); sk.angry=200; g.time=Math.floor(g.time/24000)*24000+18000;
          const hp0=g.health.hp; await new Promise(r=>setTimeout(r,3500)); out.skHit=hp0-g.health.hp; out.shots=g.enemyShots.list.length;
          g.mobs.remove(sk); g.health.hp=20; g.health.invuln=0;
          // クスリマジョ
          const w=g.mobs.add('kusurimajo', bx+6.5, 100, bz+0.5); w.angry=200; await new Promise(r=>setTimeout(r,3600));
          out.poison=g.health.poisonLeft; out.slow=g.slowLeft; out.hpW=g.health.hp; g.mobs.remove(w);
          // プルプル分かれる
          const sl=g.mobs.add('purupuru_l', bx+4.5, 100, bz+3.5); g.mobs.hurt(sl,99,bx,bz,0); g['killMob'](sl);
          out.split=g.mobs.list.filter(m=>m.kind==='purupuru_m').length;
          // ノッポカゲ：ワープ
          const e=g.mobs.add('noppokage', bx+3.5, 100, bz-3.5); const ex=e.x; g.mobs.hurt(e,1,bx,bz,0); e.blinkNext=true; await new Promise(r=>setTimeout(r,200)); out.tele=Math.abs(e.x-ex)>0.01||Math.abs(e.z-(bz-3.5))>0.01;
          // ワープだま
          g.bowCooldown=0; g.slots[0]={key:'warp_dama',count:2}; g.select(0); const px0=p.x, pz0=p.z; out.ret=g.tryShoot(window.innerWidth/2, window.innerHeight*0.45); out.arr=g.arrows.list.map(a=>a.kind).join(','); await new Promise(r=>setTimeout(r,1500)); out.warped=Math.hypot(p.x-px0,p.z-pz0); out.left=g.slots[0].count;
          return out;})()""")
        print(json.dumps(r2, ensure_ascii=False))
        r = await page.evaluate("""(async()=>{const out={};
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/monsters_after.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

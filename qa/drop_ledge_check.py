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
        js = '''(([dx,dz,kind])=>{const g=window.__poi,p=g.player,w=g.world;
          const x=Math.floor(p.x)+dx+0.5,z=Math.floor(p.z)+dz+0.5; let y=110; while(y>0 && !(w.get(Math.floor(x),y-1,Math.floor(z))!==0 && (window.__isSolid?true:true))) y--;
          const m=g.mobs.add(kind,x,y,z); g.killMob(m);
          return {x,y,z, items:g.entities.items.length};})'''
        for kind,dx,dz in [('shadow',0,5)]:
            r = await page.evaluate(js,[dx,dz,kind]); print('kill',kind,r)
        await page.wait_for_timeout(4000)
        st = await page.evaluate('''(()=>{const g=window.__poi,w=g.world;return g.entities.items.map(it=>{const bx=Math.floor(it.x),bz=Math.floor(it.z);let gy=-1;for(let y=Math.floor(it.y);y>0;y--){const id=w.get(bx,y,bz); const d=window.__poi.constructor; if(id!==0){gy=y;break;}} return [it.key,+it.x.toFixed(2),+it.y.toFixed(2),+it.z.toFixed(2),'below',gy, w.get(bx,Math.floor(it.y-0.2),bz), +it.vy.toFixed(2)];});})()''')
        for s_ in st: print('item', s_)
        # 2段の段差の上の物：段差のとなりに立って拾えるか
        r2 = await page.evaluate('''(()=>{const g=window.__poi,p=g.player,w=g.world;const x=Math.floor(p.x)+8,z=Math.floor(p.z);
          let y=110; while(y>0&&w.get(x,y,z)===0)y--; const S=w.get(x,y,z);
          w.set(x,y+1,z,S); w.set(x,y+2,z,S); for(const dx of [1]){ w.set(x+1,y+1,z,0); w.set(x+1,y+2,z,0); w.set(x+1,y+3,z,0);}
          g.entities.dropItem('coal',1,x+0.5,y+3.2,z+0.5,0);
          p.x=x+1.5; p.z=z+0.5; p.y=y+1; p.vy=0; return [x,y];})()''')
        await page.wait_for_timeout(1500)
        print('ledge picked', await page.evaluate("!window.__poi.entities.items.some(i=>i.key==='coal' && Math.abs(i.y-(%d+3.12))<0.3)" % (r2[1])), await page.evaluate("window.__poi.allSlots().filter(s=>s.key==='coal').reduce((a,s)=>a+s.count,0)"))
        print('errors', errs)
        await b.close()
asyncio.run(main())

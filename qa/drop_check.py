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
        for kind,dx,dz in [('zombie',4,0),('zombie',-4,3),('shadow',0,5),('giant',6,6),('pig',-5,-5),('chicken',3,-6)]:
            r = await page.evaluate(js,[dx,dz,kind]); print('kill',kind,r)
        await page.wait_for_timeout(4000)
        st = await page.evaluate('''(()=>{const g=window.__poi,w=g.world;return g.entities.items.map(it=>{const bx=Math.floor(it.x),bz=Math.floor(it.z);let gy=-1;for(let y=Math.floor(it.y);y>0;y--){const id=w.get(bx,y,bz); const d=window.__poi.constructor; if(id!==0){gy=y;break;}} return [it.key,+it.x.toFixed(2),+it.y.toFixed(2),+it.z.toFixed(2),'below',gy, w.get(bx,Math.floor(it.y-0.2),bz), +it.vy.toFixed(2)];});})()''')
        for s_ in st: print('item', s_)
        print('errors', errs)
        await b.close()
asyncio.run(main())

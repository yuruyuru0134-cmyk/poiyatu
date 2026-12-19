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
        import sys
        tag=sys.argv[1]
        await page.wait_for_timeout(1500)
        await page.evaluate('''(()=>{const g=window.__poi,p=g.player,w=g.world;
          const kinds=['zombie','hakase','nohara_gyu','homura','pig','giant'];
          kinds.forEach((k,i)=>{const x=p.x+(i-2.5)*1.6, z=p.z-5-(i%2)*1.5; const m=g.mobs.add(k,x,w.surfaceY(Math.floor(x),Math.floor(z))+1,z); m.frozen=1; m.yaw=0;});
          p.yaw=0; p.pitch=-0.05; window.__f=setInterval(()=>{for(const m of g.mobs.list){m.vx=0;m.vz=0;}},16);})()''')
        await page.wait_for_timeout(1500)
        await page.screenshot(path=f'/home/claude/qa/mobs_{tag}.png')
        await page.click('#btn-view'); await page.wait_for_timeout(300); await page.click('#btn-view'); await page.wait_for_timeout(900)
        await page.screenshot(path=f'/home/claude/qa/me_{tag}.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

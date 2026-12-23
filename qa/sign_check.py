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
          g.slots[0]={key:'sign',count:3}; g.hud.renderHotbar(); g.select(0);
          g.use(window.innerWidth/2, window.innerHeight*0.8);
          await new Promise(r=>setTimeout(r,300));
          out.editorOpen=!document.getElementById('sign-editor').hidden; out.toast=document.getElementById('toast').innerText; out.cnt=g.slots[0].count; out.hit=JSON.stringify(g.pick?g.pick(window.innerWidth/2, window.innerHeight*0.8):null);
          return out;})()""")
        print(r)
        await page.fill('#sign-editor textarea', 'ようこそ\nポイヤツ村へ\n→ 東に家')
        await page.click('#sign-editor .se-ok')
        await page.wait_for_timeout(500)
        r2 = await page.evaluate("(()=>{const g=window.__poi; return {signs:[...g.signs.values()], count:g.slots[0].count, closed:document.getElementById('sign-editor').hidden};})()")
        r.update(r2)
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/sign.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

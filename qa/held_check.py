import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','sakura'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();}})()")
        r = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, c=g.renderer.camera, out={};
          const bx=Math.floor(p.x), bz=Math.floor(p.z);
          
          await new Promise(r=>setTimeout(r,600));
          const e=c.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz), ux=Math.round(fx/l), uz=Math.round(fz/l), sx=-uz, sz=ux;
          const at=(f,s)=>[bx+ux*f+sx*s, bz+uz*f+sz*s];
          g.setRules('normal'); g.time=6000;
          ['diamond_pickaxe','iron_sword','iron_axe','bow','kureria_shield','eiyu_sword','iron_shovel','trident','netherite_pickaxe'].forEach((k,i)=>g.slots[i]={key:k,count:1,dur:100}); g.selected=0; g.hud.renderHotbar();
          await new Promise(r=>setTimeout(r,1500));
          window.__step=1;
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/held1.png')
        await page.evaluate("""(async()=>{const g=window.__poi; g.armor[0]={key:'eiyu_helmet',count:1,dur:100}; g.armor[1]={key:'eiyu_chestplate',count:1,dur:100}; g.armor[2]={key:'gold_leggings',count:1,dur:100}; g.armor[3]={key:'diamond_boots',count:1,dur:100}; g.slots[g.selected]={key:'eiyu_sword',count:1,dur:100}; g.toggleView(); g.player.pitch=-0.2; await new Promise(r=>setTimeout(r,1500)); })()""")
        await page.screenshot(path='/home/claude/qa/held2.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

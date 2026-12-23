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
        import sys
        keys=sys.argv[1].split(',') if len(sys.argv)>1 else ['iron_dagger','iron_katana','iron_rapier','iron_spear','iron_greatsword','iron_warhammer']
        r = await page.evaluate("""(async(keys)=>{const g=window.__poi; const out=[];
          keys.forEach((k,i)=>{g.slots[i]={key:k,count:1};});
          g.hud.renderHotbar();
          for(let i=0;i<keys.length;i++){g.select(i); await new Promise(r=>setTimeout(r,150)); out.push(document.querySelector('#toast')?.innerText||document.body.innerText.match(/威力[^\\n]*/)?.[0]);}
          g.select(0);
          return out;})""", keys)
        print(json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(400)
        await page.screenshot(path='/home/claude/qa/weapons.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

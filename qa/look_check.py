import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        out={}
        for (w,h,name) in [(1180,820,'ipad_air'),(1024,768,'ipad'),(1366,1024,'ipad_pro')]:
            ctx = await b.new_context(viewport={'width':w,'height':h}, has_touch=True)
            await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
            page = await ctx.new_page()
            errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
            await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
            await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
            await page.click('[data-act="save"]')
            await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
            await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.hud.togglePause();})()")
            await page.wait_for_timeout(400)
            r = await page.evaluate("(()=>{const b=document.querySelector('#pause [data-act=\"resume\"]').getBoundingClientRect(); const all=[...document.querySelectorAll('#pause > .btn')].map(e=>e.getBoundingClientRect()); return {resumeTop: Math.round(b.top), resumeVisible: b.top>=0 && b.bottom<=innerHeight, lastBottom: Math.round(Math.max(...all.map(r=>r.bottom))), h: innerHeight}})()")
            out[name]=r
            await page.screenshot(path=f'/home/claude/qa/pause_{name}.png')
            if name=='ipad_air':
                await page.click('#pause [data-act="look"]'); await page.wait_for_timeout(600)
                # pick pony, kimono, crown
                for lab in ['ポニーテール','着物','かんむり']:
                    await page.click(f'#opts .chip:text-is("{lab}")'); await page.wait_for_timeout(200)
                await page.wait_for_timeout(800)
                await page.screenshot(path='/home/claude/qa/look_edit.png')
                await page.click('#charedit [data-act="save"]'); await page.wait_for_timeout(500)
                out['after']=await page.evaluate("(()=>{const g=window.__poi; return {st: g.character.topStyle, hs: g.character.hairStyle, acc: g.character.accessory, info: g.info.character.topStyle, pauseVisible: !document.getElementById('pause').hidden, editHidden: document.getElementById('charedit').hidden}})()")
            out[name+'_err']=errs[:2]
            await ctx.close()
        print(json.dumps(out, ensure_ascii=False))
        await b.close()
asyncio.run(main())

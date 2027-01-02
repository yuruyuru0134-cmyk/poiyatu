import asyncio, json, math
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560}, has_touch=True)
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        st="(()=>{const p=window.__poi.player; return {yaw:+p.yaw.toFixed(2), pitch:+p.pitch.toFixed(2)}})()"
        o={}
        o['none']=await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.mobs.list.length=0; g.setRules('normal'); g.player.yaw=0; g.player.pitch=0; g.faceEnemy(); return document.querySelector('#toast')?.textContent||''})()")
        await page.evaluate("(()=>{const g=window.__poi,p=g.player; g.mobs.add('zombie', p.x+0.5, p.y, p.z+8); g.mobs.add('zombie', p.x-12, p.y, p.z-0.5); })()")
        o['before']=await page.evaluate(st)
        await page.screenshot(path='/home/claude/qa/face_before.png')
        await page.tap('#btn-face-enemy'); await page.wait_for_timeout(700)
        o['after1']=await page.evaluate(st); o['toast1']=await page.evaluate("document.querySelector('#toast')?.textContent||''")
        await page.screenshot(path='/home/claude/qa/face_after.png')
        await page.tap('#btn-face-enemy'); await page.wait_for_timeout(700)
        o['after2']=await page.evaluate(st); o['mobs']=await page.evaluate("window.__poi.mobs.list.map(m=>[m.kind,+(m.y-window.__poi.player.y).toFixed(1),+(m.x-window.__poi.player.x).toFixed(1),+(m.z-window.__poi.player.z).toFixed(1)])"); o['toast2']=await page.evaluate("document.querySelector('#toast')?.textContent||''")
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

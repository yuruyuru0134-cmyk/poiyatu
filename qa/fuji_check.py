import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1100,'height':620})
        await ctx.add_init_script("localStorage.setItem('poi.quality','mid')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.creative=true; g.setRules('peaceful'); g.time=5000; g.secretWord('ふじさん',0,0,0);})()")
        await page.wait_for_timeout(9000)
        o = await page.evaluate("(()=>{const g=window.__poi,p=g.player; return {pos:[Math.round(p.x),Math.round(p.y),Math.round(p.z)], toast: document.getElementById('toast')?.innerText}})()")
        # distant view: stand south-east far away on ground and look at Fuji
        await page.evaluate("(()=>{const g=window.__poi,p=g.player; const F={x:Math.round(p.x),z:Math.round(p.z)+7}; window.__F=F; p.gravityMul=0; p.x=F.x+20; p.z=F.z+80; p.y=90; p.yaw=Math.atan2(20,80); p.pitch=0.12;})()")
        await page.wait_for_timeout(9000)
        await page.screenshot(path='/home/claude/qa/fuji_far.png')
        await page.evaluate("(()=>{const p=window.__poi.player; p.x=window.__F.x+3; p.z=window.__F.z+14; p.y=124; p.yaw=0; p.pitch=-0.6;})()")
        await page.wait_for_timeout(5000)
        await page.screenshot(path='/home/claude/qa/fuji_top.png')
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

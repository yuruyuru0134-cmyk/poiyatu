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
        info = await page.evaluate('''(()=>{const g=window.__poi;const m=g.mobs.list.find(m=>m.kind==='hakase'||(window.__poi.mobs.list.length&&false));
          const all=g.mobs.list.map(m=>m.kind); return {all, has: !!m};})()''')
        print('mobs', info)
        ok = await page.evaluate('''(()=>{const g=window.__poi,p=g.player;const m=g.mobs.list.find(m=>m.kind==='hakase'); if(!m) return false;
          m.x=p.x; m.z=p.z-2.2; m.y=p.y; m.vx=0; m.vz=0; m.frozen=1; p.yaw=0; p.pitch=-0.1; return [m.x,m.y,m.z,p.x,p.y,p.z];})()''')
        print('placed', ok)
        for k in range(3):
            await page.evaluate("(()=>{const g=window.__poi,p=g.player;const m=g.mobs.list.find(m=>m.kind==='hakase');m.x=p.x;m.z=p.z-2.2;m.y=p.y;})()")
            await page.wait_for_timeout(150)
        await page.screenshot(path='/home/claude/qa/npc_before.png')
        # 画面の真ん中を指で押さえ続ける（長押し）
        await page.mouse.move(422,215); await page.mouse.down()
        await page.wait_for_timeout(400)
        lines=[]
        for k in range(6):
            lines.append(await page.evaluate("document.getElementById('inventory').hidden ? 'closed' : document.getElementById('inv-left').innerText.slice(0,40)"))
            await page.wait_for_timeout(300)
        await page.mouse.up()
        print('lines', lines)
        print('hold', await page.evaluate('window.__poi.hold'))
        await page.screenshot(path='/home/claude/qa/npc_open.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

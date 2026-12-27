import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();}})()")
        out={}
        await page.wait_for_timeout(9000)  # 最初の見回り（8秒）
        st = "(()=>{const n=document.getElementById('notice'); if(!n) return {none:true, time:window.__poi.time, ls:localStorage.getItem('poi.newsSeen')}; return {open:!n.hidden, title:n.querySelector('h3').textContent, cls:n.className, time:window.__poi.time}})()"
        out['first']=await page.evaluate(st)
        await ctx.set_offline(True); await page.wait_for_timeout(300)
        out['offline']=await page.evaluate(st)
        t0=out['offline']['time']; await page.wait_for_timeout(1500); out['frozen']=(await page.evaluate(st))['time']==t0
        await page.screenshot(path='/home/claude/qa/notice.png')
        await page.click('#notice button'); await page.wait_for_timeout(200)
        out['after1']=await page.evaluate(st)
        await ctx.set_offline(False); await page.wait_for_timeout(300)
        out['online']=await page.evaluate(st)
        for i in range(4):
            cur=await page.evaluate(st)
            if not cur.get('open') or '新しい版' in cur.get('title',''): break
            await page.click('#notice button'); await page.wait_for_timeout(200)
            out[f'next{i}']=await page.evaluate(st)
        print(json.dumps(out,ensure_ascii=False)); print('errs',errs[:3])
        await b.close()
asyncio.run(main())

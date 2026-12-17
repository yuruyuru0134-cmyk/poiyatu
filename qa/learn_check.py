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
        # 鉱石のブロックを目の前に並べる
        await page.evaluate('''(()=>{const g=window.__poi,p=g.player; g.time=3000; p.yaw=0; p.pitch=-0.15; g.settings.view='first';
          const keys=['tin_ore','zinc_ore','quartz_ore','diamond_ore','mithril_ore','kureria_ore','orichalcum_ore','hihiirokane_ore'];
          const ids=keys.map(k=>window.__poiBlock?window.__poiBlock(k):0);
          const x0=Math.floor(p.x)-4, z0=Math.floor(p.z)-4, y0=Math.floor(p.y);
          const reg = g.constructor; 
          window.__place=(id,i)=>g.world.set(x0+i,y0+1,z0,id);
        })()''')
        ids = await page.evaluate('''(()=>{ const out=[]; for (let id=1; id<120; id++){ } return 0; })()''')
        print('errors so far', errs)
        # 豆知識（持ち物に入れる）
        await page.evaluate('''(()=>{const g=window.__poi; g.slots[1]={key:'diamond',count:1}; g.slots[2]={key:'raw_orichalcum',count:1}; g.slots[3]={key:'quartz',count:3}; g.slots[4]={key:'copper_ingot',count:6}; g.slots[5]={key:'tin_ingot',count:2}; g.hud.renderHotbar();})()''')
        await page.wait_for_timeout(1600)
        await page.screenshot(path='/home/claude/qa/l_tip.png')
        print('tip', await page.evaluate('document.getElementById("tip").innerText'))
        print('found', await page.evaluate('[...window.__poi.discovered]'))
        # 一時停止 → 図鑑
        await page.click('#btn-pause'); await page.wait_for_timeout(400)
        await page.screenshot(path='/home/claude/qa/l_pause.png')
        await page.click('[data-act="learn"]'); await page.wait_for_timeout(200)
        print('learn', await page.evaluate('document.querySelector(\'[data-act="learn"]\').textContent'))
        await page.click('[data-act="learn"]'); await page.click('[data-act="learn"]')
        await page.click('[data-act="zukan"]'); await page.wait_for_timeout(300)
        await page.click('#zk-tabs button:nth-child(3)'); await page.wait_for_timeout(200)
        await page.click('#zk-list .zk-item:nth-child(2)'); await page.wait_for_timeout(300)
        await page.screenshot(path='/home/claude/qa/l_zukan.png')
        await page.click('#zk-tabs button:nth-child(1)'); await page.wait_for_timeout(200)
        await page.evaluate("[...document.querySelectorAll('#zk-list .zk-item')].find(b=>b.innerText.includes('ダイヤ')).click()")
        await page.wait_for_timeout(300)
        await page.screenshot(path='/home/claude/qa/l_zukan2.png')
        await page.click('[data-act="zk-close"]'); await page.click('[data-act="resume"]')
        # はかせ
        await page.wait_for_timeout(2500)
        print('mobs', await page.evaluate('window.__poi.mobs.list.map(m=>m.kind)'))
        await page.evaluate("window.__poi.hud.inv.open('trade','hakase')"); await page.wait_for_timeout(300)
        await page.screenshot(path='/home/claude/qa/l_hakase.png')
        await page.click('.quizbtn'); await page.wait_for_timeout(300)
        await page.click('.qchoice'); await page.wait_for_timeout(500)
        await page.screenshot(path='/home/claude/qa/l_quiz.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

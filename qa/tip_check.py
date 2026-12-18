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
        await page.evaluate("window.__poi.hud.showTip({kind:'legend',label:'図鑑に追加 ─ でんせつ',title:'ミスリル',body:'ミスリルは、トールキンの物語に出てくる空想の金属。銀のように光り、鋼より強いとされる。本当にはない金属だよ。'}, 60000)")
        await page.wait_for_timeout(600)
        await page.screenshot(path='/home/claude/qa/tip_legend.png')
        await page.evaluate("window.__poi.hud.showTip({kind:'mineral',label:'図鑑に追加 ─ こうぶつ・岩',title:'石英',body:'石英は、地面の中でいちばんよく見つかる鉱物の1つ。ガラスの材料になる。'}, 60000)")
        await page.wait_for_timeout(600)
        await page.screenshot(path='/home/claude/qa/tip_mineral.png')
        await page.evaluate("window.__poi.gainSkill('dig',40)")
        await page.wait_for_timeout(600)
        await page.screenshot(path='/home/claude/qa/tip_level.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())

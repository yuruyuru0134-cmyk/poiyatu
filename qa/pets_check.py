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
        r = await page.evaluate('''(()=>{const g=window.__poi,p=g.player; g.time=3000; g.settings.view='third'; g.mobs.trySpawn=()=>false;
          for (const m of [...g.mobs.list]) g.mobs.remove(m);
          const horse=g.mobs.add('kakeuma',p.x+2,p.y,p.z); const wolf=g.mobs.add('yamainu',p.x-2,p.y,p.z); const sheep=g.mobs.add('watamoko',p.x,p.y,p.z+2.5); const cow=g.mobs.add('nohara_gyu',p.x,p.y,p.z-2.5);
          window.__m={horse,wolf,sheep,cow};
          g.slots[0]={key:'kura',count:1}; g.select(0); const a=g.interactAnimal(horse);
          g.slots[0]={key:'bone',count:20}; let tries=0; while(!wolf.tamed && tries<20){ g.interactAnimal(wolf); tries++; }
          g.slots[0]={key:'hasami',count:1,dur:100}; const sh=g.interactAnimal(sheep);
          g.slots[0]={key:'bucket',count:1}; const mk=g.interactAnimal(cow);
          return {saddled:horse.saddled, a, wolf:wolf.tamed, tries, sheared:sheep.sheared, mk, slots:g.allSlots().filter(s=>s.key).map(s=>s.key+':'+s.count)};})()''')
        print('setup', r)
        await page.wait_for_timeout(800)
        await page.screenshot(path='/home/claude/qa/p_setup.png')
        await page.evaluate("(()=>{const g=window.__poi; g.slots[0]={key:'',count:0}; g.interactAnimal(window.__m.horse);})()")
        print('riding', await page.evaluate('[!!window.__poi.riding, window.__poi.player.speedMul, window.__poi.player.seat]'))
        x0 = await page.evaluate('window.__poi.player.x')
        await page.keyboard.down("KeyW")
        await page.wait_for_timeout(1500)
        await page.keyboard.up("KeyW")
        await page.screenshot(path='/home/claude/qa/p_ride.png')
        print('moved', await page.evaluate(f'[Math.abs(window.__poi.player.x-{x0}) + 0, Math.hypot(window.__m.horse.x-window.__poi.player.x, window.__m.horse.z-window.__poi.player.z), window.__m.wolf.x, window.__poi.player.x]'))
        await page.evaluate("window.__poi.input.sneak=true"); await page.wait_for_timeout(200); await page.evaluate("window.__poi.input.sneak=false")
        print('after dismount', await page.evaluate('[!!window.__poi.riding, window.__poi.player.speedMul]'))
        await page.evaluate("window.__poi.saveNow()"); await page.wait_for_timeout(800)
        print('pets saved', await page.evaluate('JSON.stringify(window.__poi.info.pets)'))
        print('errors', errs)
        await b.close()
asyncio.run(main())

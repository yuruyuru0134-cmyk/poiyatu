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
        r = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, gen=g.world.gen, out={};
          const find=(b)=>{ for(let rad=200;rad<4000;rad+=200) for(let a=0;a<24;a++){ const x=Math.round(Math.cos(a/24*6.283)*rad), z=Math.round(Math.sin(a/24*6.283)*rad); if(gen.biomeAt(x,z,gen.heightAt(x,z))===b) return [x,z]; } return null; };
          for (const b of ['swamp']) out[b]=find(b);
          window.__spots=out; return out;})()""")
        print(r)
        for b in ['swamp']:
            if not r.get(b): continue
            await page.evaluate("""(async(b)=>{const g=window.__poi, p=g.player, [x,z]=window.__spots[b]; const h=g.world.gen.heightAt(x,z); p.x=x+0.5; p.z=z+0.5; p.y=h+3; p.vy=0; await new Promise(r=>setTimeout(r,9000)); g.slots[0]={key:'snowball',count:5}; g.hud.renderHotbar(); g.select(0); g.tryShoot(window.innerWidth/2, window.innerHeight/2); await new Promise(r=>setTimeout(r,300)); window.__sb=g.slots[0].count; })""", b)
            print('snowball left', await page.evaluate('window.__sb'))
            await page.screenshot(path=f'/home/claude/qa/biome_{b}.png')
        r={}
        

        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/sign.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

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
        r = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, c=g.renderer.camera, out={};
          const bx=Math.floor(p.x), bz=Math.floor(p.z);
          for(let x=-12;x<=12;x++)for(let z=-12;z<=12;z++){ g.world.set(bx+x,99,bz+z,3); for(let y=100;y<104;y++) g.world.set(bx+x,y,bz+z,0); }
          p.x=bx+0.5; p.y=100; p.z=bz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,800));
          g.slots[3]={key:'shield',count:1,dur:336}; g.hud.renderHotbar(); g.select(5);
          const e=c.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz);
          g.input.guard=false; await new Promise(r=>setTimeout(r,400));
          const m=g.mobs.add('masakari', p.x+fx/l*1.3, p.y, p.z+fz/l*1.3);
          const hits=[]; const oh=g.hurtPlayer.bind(g); g.hurtPlayer=(n,c,b)=>{hits.push(n+':'+c); return oh(n,c,b);}; const hp0=g.health.hp; let off=0;
          for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r,100)); off=Math.max(off,g.shieldOff); }
          out.hits=hits.join(','); out.hits=hits.join(','); out.rules=g.settings.rules; out.hp=hp0+'→'+g.health.hp; out.maxShieldOff=off; out.btnOff=document.querySelector('.pad.guard').classList.contains('off');
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/masakari.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

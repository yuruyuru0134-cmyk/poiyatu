import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="hardcore"]'); await page.wait_for_timeout(200)
        await page.click('#confirm [data-act="no"]'); await page.wait_for_timeout(200)
        rej = await page.evaluate("document.querySelector('[data-mode=hardcore]').classList.contains('on')")
        await page.click('[data-mode="hardcore"]'); await page.wait_for_timeout(200)
        t1 = await page.inner_text('#confirm-text'); await page.click('#confirm [data-act="yes"]'); await page.wait_for_timeout(200)
        await page.click('#confirm [data-act="yes"]'); await page.wait_for_timeout(200)
        on = await page.evaluate("document.querySelector('[data-mode=hardcore]').classList.contains('on')")
        print('reject', rej, 'on', on, t1[:20])
        await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();}})()")
        r = await page.evaluate("""(async()=>{const g=window.__poi, p=g.player, c=g.renderer.camera, out={};
          const bx=Math.floor(p.x), bz=Math.floor(p.z);
          for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++){ g.world.set(bx+x,99,bz+z,2); for(let y=100;y<108;y++) g.world.set(bx+x,y,bz+z,0); }
          p.x=bx+0.5; p.y=100; p.z=bz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,600));
          const e=c.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz), ux=Math.round(fx/l), uz=Math.round(fz/l), sx=-uz, sz=ux;
          const at=(f,s)=>[bx+ux*f+sx*s, bz+uz*f+sz*s];
          out.hc=g.hardcore; out.diff=g.diff; g.setRules('peaceful'); out.diff2=g.diff;
          g.hud.togglePause(); out.label=document.querySelector('[data-act="rules"]').textContent; out.disabled=document.querySelector('[data-act="rules"]').disabled; g.hud.togglePause();
          g.health.invuln=0; g.hurtPlayer(999,'test');
          out.dead=g.dead; out.deathText=document.getElementById('death-cause').innerText; out.btn=document.querySelector('#death [data-act="respawn"]').textContent;
          out.over=g.info.hardcoreOver;
          document.querySelector('#death [data-act="respawn"]').click(); await new Promise(r=>setTimeout(r,300));
          out.spec=g.spectator; out.dead2=g.dead; const hp=g.health.hp; g.hurtPlayer(5,'x'); out.hpSame=g.health.hp===hp;
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/hardcore.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

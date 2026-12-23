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
          const W=window.innerWidth/2, H=window.innerHeight/2;
          g.slots[0]={key:'bow',count:1,dur:384}; g.slots[1]={key:'arrow',count:2}; g.slots[2]={key:'trident',count:1,dur:250}; g.slots[3]={key:'shield',count:1,dur:336}; g.slots[4]={key:'crossbow',count:1,dur:465};
          g.hud.renderHotbar(); g.select(0);
          g.tryShoot(W,H-40); await new Promise(r=>setTimeout(r,800)); g.tryShoot(W,H-40); await new Promise(r=>setTimeout(r,800));
          out.arrowsLeft=g.slots[1].count+'/'+g.slots[1].key;
          g.tryShoot(W,H-40); out.noAmmoToast=document.getElementById('toast').innerText;
          await new Promise(r=>setTimeout(r,2500));
          out.droppedArrows=g.entities.items.filter(i=>i.key==='arrow').length;
          g.select(2); await new Promise(r=>setTimeout(r,100));
          g.tryShoot(W,H-60); out.tridentSlotAfterThrow=g.slots[2].key||'(空)';
          await new Promise(r=>setTimeout(r,2500));
          const tr=g.entities.items.find(i=>i.key==='trident'); out.tridentOnGround=!!tr; out.tridentDur=tr?.extra?.dur;
          out.guardBtnShown=!document.querySelector('.pad.guard').hidden;
          // 盾：前にゾンビを置いて構える
          const e=c.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz);
          g.select(5);
          g.input.guard=true; await new Promise(r=>setTimeout(r,400));
          const z=g.mobs.add('zombie', p.x+fx/l*1.2, p.y, p.z+fz/l*1.2);
          const hp0=g.health.hp; await new Promise(r=>setTimeout(r,3000));
          out.hpWhileGuard=hp0+'→'+g.health.hp; out.shieldDur=g.slots[3].dur;
          g.input.guard=false; await new Promise(r=>setTimeout(r,2500));
          out.hpNoGuard=g.health.hp;
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/ranged.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

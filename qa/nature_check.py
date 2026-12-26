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
          for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++){ g.world.set(bx+x,99,bz+z,2); for(let y=100;y<108;y++) g.world.set(bx+x,y,bz+z,0); }
          p.x=bx+0.5; p.y=100; p.z=bz+0.5; p.vy=0;
          await new Promise(r=>setTimeout(r,600));
          const e=c.matrixWorld.elements, fx=-e[8], fz=-e[10], l=Math.hypot(fx,fz), ux=Math.round(fx/l), uz=Math.round(fz/l), sx=-uz, sz=ux;
          const at=(f,s)=>[bx+ux*f+sx*s, bz+uz*f+sz*s];
          g.setRules('normal');
          const I=window.__poiId;
          const keys0=['cherry_log','cherry_leaves','bamboo','pumpkin','jack_o_lantern','melon','amethyst_block','amethyst_cluster','deepslate','dripstone_block','pointed_dripstone','powder_snow','packed_ice','coral_red','coral_fan_blue','sponge','firefly_bush','leaf_litter','mangrove_roots','melon_stem_7','cherry_planks','bamboo_planks','calcite','tinted_glass'];
          keys0.forEach((k,i)=>{ const [x,z]=at(5, i-12); g.world.set(x,100,z,I(k)); if(k==='bamboo'){g.world.set(x,101,z,I(k));g.world.set(x,102,z,I(k));} });
          // 火：板材の上に
          const [qx,qz]=at(3,-3); g.world.set(qx,100,qz,I("planks")); g.world.set(qx+sx,100,qz+sz,I("planks")); g.setFire(qx,101,qz);
          out.fires=g.fires.size; await new Promise(r=>setTimeout(r,1500)); out.fires15=g.fires.size; out.planksLeft=[g.world.get(qx,100,qz),g.world.get(qx+sx,100,qz+sz)];
          g.weather.raining=true; g.weather.thunder=true; g.weather.level=1;
          const [tx,tz]=at(8,4); g.thunderStrike(tx,tz);
          out.thunder=g.weather.thunder;
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/nature1.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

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
          const keys0=['cauldron_water','composter','stonecutter','smoker','blast_furnace','loom','banner_red','banner_blue_mark','lectern','bell','scaffolding','beacon','armor_stand','respawn_anchor_2','suspicious_sand','note_block','jukebox','potted_poppy','concrete_orange','concrete_powder_blue','gold_block','prismarine_bricks','sea_lantern','trial_spawner','vault','gilded_blackstone','tuff_bricks','dark_planks'];
          keys0.forEach((k,i)=>{ const [x,z]=at(6, i-14); g.world.set(x,100,z,I(k)); });
          const kinds=['tetsu_mamori','yuki_bouzu','hikarabi','koori_hone','zombie_murabito','youganaruki','kibainoshishi','yobidashi','chibioni','abare_gyu','mitsukubi','togeuo','oo_togeuo','kazemaru'];
          out.mobs=[];
          kinds.forEach((k,i)=>{ const [x,z]=at(10+ (i%2)*3, (i-7)*2); try{ const m=g.mobs.add(k,x+0.5,101,z+0.5); m.angry=0; out.mobs.push(k);}catch(e){out.err=(out.err||'')+k+':'+e.message;} });
          // ステーションを開く
          const [sx2,sz2]=at(6,-12); const hit={x:sx2,y:100,z:sz2,nx:0,ny:1,nz:0,id:I('stonecutter')};
          g.hud.inv.open('station','stonecutter');
          out.inv=document.getElementById('inv-title')?.textContent;
          g.hud.inv.close();
          // ゴーレムを作る
          const [gx,gz]=at(3,4); g.world.set(gx,100,gz,I('iron_block')); g.world.set(gx,101,gz,I('iron_block')); g.world.set(gx+sx,101,gz+sz,I('iron_block')); g.world.set(gx-sx,101,gz-sz,I('iron_block')); g.world.set(gx,102,gz,I('pumpkin')); g['afterPlaced'](gx,102,gz,'pumpkin');
          out.golems=g.mobs.list.filter(m=>m.kind==='tetsu_mamori').length;
          out.totem=(g.slots[0]={key:'totem_of_undying',count:1}, g.health.hp=1, g.hurtPlayer(50,'test',true), g.health.hp);
          g['windBurst'](p.x,p.y,p.z); out.vy=p.vy;
          for(const m of g.mobs.list) m.angry=0; await new Promise(r=>setTimeout(r,300));
          out.alive=kinds.map(k=>g.mobs.list.some(m=>m.kind===k)?1:0).join('');
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/bcd1.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

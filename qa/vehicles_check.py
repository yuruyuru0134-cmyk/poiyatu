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
          const I={"grass": 1, "dirt": 2, "stone": 3, "cobblestone": 4, "log": 5, "planks": 6, "leaves": 7, "sand": 8, "gravel": 9, "water": 10, "coal_ore": 11, "iron_ore": 12, "glass": 13, "crafting_table": 15, "chest": 17, "bedrock": 19, "bomb_small": 21, "bomb": 22, "bomb_big": 23, "repair_table": 24, "flowing_water_1": 25, "flowing_water_2": 26, "flowing_water_3": 27, "flowing_water_4": 28, "flowing_water_5": 29, "flowing_water_6": 30, "flowing_water_7": 31, "falling_water": 32, "magma_block": 33, "copper_ore": 34, "gold_ore": 35, "crystal_ore": 36, "red_granite": 37, "gray_tuff": 38, "raw_iron_block": 39, "raw_copper_block": 40, "furnace": 41, "farmland": 42, "wheat_0": 43, "wheat_1": 44, "wheat_2": 45, "wheat_3": 46, "wheat_4": 47, "wheat_5": 48, "wheat_6": 49, "wheat_7": 50, "tall_grass": 51, "torch": 52, "straw_bed": 53, "door_x": 54, "door_z": 55, "door_x_open": 56, "door_z_open": 57, "enhance_table": 58, "ruin_brick": 59, "mossy_ruin_brick": 60, "deep_brick": 61, "ancient_rock": 62, "hikari_ishi": 63, "tin_ore": 64, "zinc_ore": 65, "quartz_ore": 66, "diamond_ore": 67, "mithril_ore": 68, "kureria_ore": 69, "orichalcum_ore": 70, "hihiirokane_ore": 71, "sea_brick": 72, "sky_brick": 73, "cloud_stone": 74, "kureria_block": 75, "tower_brick": 76, "kinoko_stem": 77, "kinoko_cap": 78, "ladder_n": 79, "ladder_s": 80, "ladder_e": 81, "ladder_w": 82, "lava": 83, "flowing_lava_1": 84, "flowing_lava_2": 85, "flowing_lava_3": 86, "falling_lava": 87, "obsidian": 88, "clay": 89, "bricks": 90, "stone_bricks": 91, "smooth_stone": 92, "sandstone": 93, "wata_block": 94, "planks_slab": 95, "planks_slab_top": 96, "planks_stairs": 97, "planks_stairs_s": 98, "planks_stairs_e": 99, "planks_stairs_w": 100, "cobblestone_slab": 101, "cobblestone_slab_top": 102, "cobblestone_stairs": 103, "cobblestone_stairs_s": 104, "cobblestone_stairs_e": 105, "cobblestone_stairs_w": 106, "stone_slab": 107, "stone_slab_top": 108, "stone_stairs": 109, "stone_stairs_s": 110, "stone_stairs_e": 111, "stone_stairs_w": 112, "stone_bricks_slab": 113, "stone_bricks_slab_top": 114, "stone_bricks_stairs": 115, "stone_bricks_stairs_s": 116, "stone_bricks_stairs_e": 117, "stone_bricks_stairs_w": 118, "bricks_slab": 119, "bricks_slab_top": 120, "bricks_stairs": 121, "bricks_stairs_s": 122, "bricks_stairs_e": 123, "bricks_stairs_w": 124, "sandstone_slab": 125, "sandstone_slab_top": 126, "sandstone_stairs": 127, "sandstone_stairs_s": 128, "sandstone_stairs_e": 129, "sandstone_stairs_w": 130, "fence": 131, "cobblestone_wall": 132, "stone_bricks_wall": 133, "bricks_wall": 134, "glass_pane": 135, "fence_gate": 136, "fence_gate_open": 137, "fence_gate_z": 138, "fence_gate_z_open": 139, "trapdoor": 140, "trapdoor_open_n": 141, "trapdoor_s": 142, "trapdoor_open_s": 143, "trapdoor_e": 144, "trapdoor_open_e": 145, "trapdoor_w": 146, "trapdoor_open_w": 147, "dandelion": 148, "poppy": 149, "cornflower": 150, "allium": 151, "oxeye_daisy": 152, "orange_tulip": 153, "wata_red": 154, "wata_orange": 155, "wata_yellow": 156, "wata_green": 157, "wata_blue": 158, "wata_purple": 159, "wata_black": 160, "terracotta": 161, "terracotta_white": 162, "terracotta_red": 163, "terracotta_orange": 164, "terracotta_yellow": 165, "terracotta_green": 166, "terracotta_blue": 167, "terracotta_purple": 168, "terracotta_black": 169, "sign": 170, "sign_n": 171, "sign_e": 172, "sign_w": 173, "birch_log": 174, "birch_planks": 175, "birch_leaves": 176, "spruce_log": 177, "spruce_planks": 178, "spruce_leaves": 179, "snowy_grass": 180, "snow_block": 181, "ice": 182, "cactus": 183, "lily_pad": 184, "carrot_0": 185, "carrot_1": 186, "carrot_2": 187, "carrot_3": 188, "carrot_4": 189, "carrot_5": 190, "carrot_6": 191, "carrot_7": 192, "potato_0": 193, "potato_1": 194, "potato_2": 195, "potato_3": 196, "potato_4": 197, "potato_5": 198, "potato_6": 199, "potato_7": 200, "beetroot_0": 201, "beetroot_1": 202, "beetroot_2": 203, "beetroot_3": 204, "beetroot_4": 205, "beetroot_5": 206, "beetroot_6": 207, "beetroot_7": 208, "sugar_cane": 209, "cake": 210, "cake_1": 211, "cake_2": 212, "cake_3": 213, "cake_4": 214, "cake_5": 215, "cake_6": 216, "barrel": 217, "anvil": 218, "grindstone": 219, "lantern": 220, "glowstone": 221, "iron_block": 222, "bookshelf": 223, "item_frame_n": 224, "item_frame_s": 225, "item_frame_e": 226, "item_frame_w": 227, "painting_n": 228, "painting_s": 229, "painting_e": 230, "painting_w": 231, "emerald_ore": 232, "rail": 233, "rail_ew": 234, "rail_ne": 235, "rail_nw": 236, "rail_se": 237, "rail_sw": 238, "rail_an": 239, "rail_as": 240, "rail_ae": 241, "rail_aw": 242, "gold_rail": 243, "gold_rail_ew": 244, "gold_rail_an": 245, "gold_rail_as": 246, "gold_rail_ae": 247, "gold_rail_aw": 248};
          // レール：前へ12マス、途中で右に曲がる。最初の2マスは金のレール
          const rail=(f,s0,k)=>{ const [x,z]=at(f,s0); g['placeRail'](k,{x,y:99,z,nx:0,ny:1,nz:0}); };
          g.slots[0]={key:'rail',count:64};
          for(let f=1;f<=8;f++) rail(f,0,f<=2?'gold_rail':'rail');
          for(let s0=1;s0<=4;s0++) rail(8,s0,'rail');
          out.shapes=[1,4,8].map(f=>{const [x,z]=at(f,0);return g.world.get(x,100,z);}).join(',');
          const [cx,cz]=at(1,0); const cart=g.vehicles.add('minecart',cx+0.5,100.06,cz+0.5,p.yaw);
          g.vehicle=cart; cart.ridden=true;
          await new Promise(r=>setTimeout(r,2500));
          out.cartMoved=Math.hypot(cart.x-(cx+0.5),cart.z-(cz+0.5)).toFixed(1); out.cartSpeed=(cart.speed||0).toFixed(1);
          const [ex,ez]=at(8,4); out.endDist=Math.hypot(cart.x-(ex+0.5),cart.z-(ez+0.5)).toFixed(1);
          g.leaveVehicle();
          // エリトラ
          g.armor[1]={key:'elytra',count:1,dur:432}; await new Promise(r=>setTimeout(r,100));
          p.y=125; p.vy=-2; p.pitch=-0.2; const x0=p.x,z0=p.z; p.gliding=true;
          await new Promise(r=>setTimeout(r,1500));
          out.glideDist=Math.hypot(p.x-x0,p.z-z0).toFixed(1); out.glideY=p.y.toFixed(1); out.gliding=p.gliding; out.elytraDur=g.armor[1].dur;
          await new Promise(r=>setTimeout(r,900));
          return out;})()""")
        print(json.dumps(r, ensure_ascii=False))
        await page.screenshot(path='/home/claude/qa/vehicles.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())

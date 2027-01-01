import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1000,'height':560})
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen) g.hud.mquiz.close(); g.setRules('peaceful'); g.creative=true; g.travel('space');})()")
        await page.wait_for_timeout(4000)
        st = "(()=>{const g=window.__poi,p=g.player; return {pos:[+p.x.toFixed(1),+p.y.toFixed(1),+p.z.toFixed(1)], up:g.sp.up, rock: g.sp.rock? [g.sp.rock.x,g.sp.rock.y,g.sp.rock.z,g.sp.rock.r]:null, ground:p.onGround, esc: !!g.sp.escaping}})()"
        o={'start': await page.evaluate(st)}
        await page.mouse.click(500,280)
        # walk forward for a while to go over the edge
        await page.evaluate("(()=>{const p=window.__poi.player; p.yaw=0; p.pitch=-0.2;})()")
        ups=[]
        await page.keyboard.down('KeyW')
        for i in range(16):
            await page.wait_for_timeout(500); ups.append(await page.evaluate(st))
            if i==8: await page.screenshot(path='/home/claude/qa/space_side.png')
        await page.keyboard.up('KeyW')
        o['walk']=[ (u['up'], u['ground'], u['pos']) for u in ups]
        await page.screenshot(path='/home/claude/qa/space_walk_end.png')
        # single jump -> should come back
        await page.keyboard.down('Space'); await page.wait_for_timeout(150); await page.keyboard.up('Space'); await page.wait_for_timeout(300); o['midJump']=await page.evaluate(st); await page.wait_for_timeout(2500); o['afterJump']=await page.evaluate(st)
        # double jump -> escape
        await page.keyboard.down('Space'); await page.wait_for_timeout(120); await page.keyboard.up('Space'); await page.wait_for_timeout(200)
        await page.keyboard.down('Space'); await page.wait_for_timeout(120); await page.keyboard.up('Space'); await page.wait_for_timeout(1500)
        o['afterDouble']=await page.evaluate(st)
        # aim at another rock and thrust until captured
        o['target']=await page.evaluate('''(()=>{const g=window.__poi,p=g.player; const rs=g.rocksNear().filter(r=>!(r.x===0&&r.z===0)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z)-Math.hypot(b.x-p.x,b.y-p.y,b.z-p.z)); const r=rs[0]; window.__T=r; return r;})()''')
        for k in range(40):
            await page.evaluate('''(()=>{const g=window.__poi,p=g.player,r=window.__T; if(!r||g.sp.rock) return; const d=[r.x+0.5-p.x, r.y+r.r-p.y, r.z+0.5-p.z]; const l=Math.hypot(...d); const sg=g.sp; const a=(function(m,v){const x=m[0]*v[0]+m[3]*v[1]+m[6]*v[2], y=m[1]*v[0]+m[4]*v[1]+m[7]*v[2], z=m[2]*v[0]+m[5]*v[1]+m[8]*v[2]; return {yaw:Math.atan2(-x,-z), pitch:Math.asin(y)};})(sg.frame, d.map(v=>v/l)); p.yaw=a.yaw; p.pitch=a.pitch;})()''')
            await page.keyboard.down('Space'); await page.wait_for_timeout(500)
            if await page.evaluate("!!window.__poi.sp.rock"): break
        await page.keyboard.up('Space'); await page.wait_for_timeout(3000)
        o['afterThrust']=await page.evaluate(st)
        await page.screenshot(path='/home/claude/qa/space_free.png')
        print(json.dumps(o, ensure_ascii=False)); print('errors', errs[:3])
        await b.close()
asyncio.run(main())

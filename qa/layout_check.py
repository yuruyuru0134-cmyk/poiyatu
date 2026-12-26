# 91 章：いろいろな画面の大きさで、ボタンと表示が 重ならないか しらべる
import asyncio, json
from playwright.async_api import async_playwright
SIZES = [('phoneSE_L',667,375),('phone_L',844,390),('phoneMax_L',932,430),('phone_P',390,844),('phoneSE_P',375,667),('tab_L',1180,820),('ipad_L',1024,768),('tab_P',820,1180),('ipad_P',768,1024),('pc',1440,900),('pcSmall',1280,720),('fold',884,1104),('old_L',568,320)]
JS = """(()=>{const vis=e=>{const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return e.offsetParent!==null && cs.display!=='none' && cs.visibility!=='hidden' && r.width>0 && r.height>0;};
const sel=['#btn-pause','#btn-view','#btn-map','#vital','#clock','#bottom','#dpad','.pad.jump','.pad.guard','#btn-turn-l','#btn-turn-r','#btn-look-up','#btn-look-front','#btn-look-down','.pad.act.break','.pad.act.place'];
const R=[]; for(const s of sel){const e=document.querySelector(s); if(e&&vis(e)){const r=e.getBoundingClientRect(); R.push([s,r.x,r.y,r.width,r.height]);}}
const bad=[]; for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j]; if(a[1]<b[1]+b[3]-1&&b[1]<a[1]+a[3]-1&&a[2]<b[2]+b[4]-1&&b[2]<a[2]+a[4]-1) bad.push(a[0]+' x '+b[0]);}
const W=innerWidth,H=innerHeight; const out=R.filter(a=>a[1]<-1||a[2]<-1||a[1]+a[3]>W+1||a[2]+a[4]>H+1).map(a=>a[0]);
const u=getComputedStyle(document.documentElement).getPropertyValue('--u'); const slot=getComputedStyle(document.documentElement).getPropertyValue('--slot');
return {bad,out,u,slot};})()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        await page.click('[data-act="save"]')
        await page.wait_for_function('window.__poi && !document.getElementById("hud").hidden', timeout=90000)
        await page.evaluate("(()=>{const g=window.__poi; if(g.hud.mquiz.isOpen){g.hud.mquiz.close();} g.offhand={key:'shield',count:1}; })()")
        await page.wait_for_timeout(800)
        res={}
        for mode in ['tap','crosshair']:
            await page.evaluate(f"window.__poi.setControl('{mode}')")
            for name,w,h in SIZES:
                await page.set_viewport_size({'width':w,'height':h}); await page.wait_for_timeout(350)
                r=await page.evaluate(JS); res[f'{mode}:{name}']=r
                if mode=='tap' or name in ('phone_L','tab_P'): await page.screenshot(path=f'/home/claude/qa/lay_{mode}_{name}.png')
        print(json.dumps(res,ensure_ascii=False)); print('errs',errs[:3])
        await b.close()
asyncio.run(main())

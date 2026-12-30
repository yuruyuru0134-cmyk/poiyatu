import asyncio
from playwright.async_api import async_playwright
from PIL import Image
CFG=[['ツインテール','着物','めがね'],['おだんご','パーカー','スカート','リボン'],['ツンツン','しましま','半ズボン','花'],['おかっぱ','ワンピース','なし'],['ポニーテール','ジャケット','長ズボン','かんむり']]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':1180,'height':820})
        await ctx.add_init_script("localStorage.setItem('poi.quality','low')")
        page = await ctx.new_page()
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(600)
        await page.fill('#seed','777'); await page.click('[data-mode="survival"]'); await page.click('#btn-play'); await page.wait_for_timeout(800)
        rows=[]
        for cfg in CFG:
            for lab in cfg: await page.click(f'#opts .chip:text-is("{lab}")'); await page.wait_for_timeout(100)
            await page.click('#opts .sw[aria-label="髪の色 7"]')
            frames=[]
            # make model face camera at fixed angles by overriding rotation via time offsets
            for k in range(4):
                await page.wait_for_timeout(1960)
                el = await page.query_selector('#preview'); path=f'/tmp/f{len(rows)}_{k}.png'; await el.screenshot(path=path); frames.append(path)
            rows.append(frames)
        ims=[[Image.open(f) for f in r] for r in rows]
        w,h=ims[0][0].size; out=Image.new('RGB',(w*4,h*len(ims)))
        for i,r in enumerate(ims):
            for j,im in enumerate(r): out.paste(im.convert('RGB'),(j*w,i*h))
        out.thumbnail((1400,2000)); out.save('/home/claude/qa/look_gallery.png')
        await b.close()
asyncio.run(main())

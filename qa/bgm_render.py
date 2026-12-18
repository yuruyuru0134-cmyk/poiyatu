import asyncio, base64, sys
from playwright.async_api import async_playwright
SCENES = sys.argv[1].split(',')
SEC = float(sys.argv[2])
JS = """async ([k,s]) => {
 const buf = await window.__Bgm.renderPreview(k, s, '777');
 const L=buf.getChannelData(0), R=buf.getChannelData(1), n=L.length;
 let peak=0, sum=0; for(let i=0;i<n;i++){const a=Math.abs(L[i]); if(a>peak)peak=a; sum+=L[i]*L[i];}
 const pcm=new Int16Array(n*2); for(let i=0;i<n;i++){pcm[2*i]=Math.max(-1,Math.min(1,L[i]))*32767; pcm[2*i+1]=Math.max(-1,Math.min(1,R[i]))*32767;}
 const bytes=new Uint8Array(pcm.buffer); let bin=''; for(let i=0;i<bytes.length;i+=0x8000) bin+=String.fromCharCode.apply(null, bytes.subarray(i,i+0x8000));
 return {peak, rms: Math.sqrt(sum/n), b64: btoa(bin)};
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = await b.new_page(); errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:5173/index.html'); await page.wait_for_timeout(800)
        for k in SCENES:
            r = await page.evaluate(JS, [k, SEC])
            open(f'/home/claude/qa/bgm/{k}.raw','wb').write(base64.b64decode(r['b64']))
            print(k, 'peak %.3f rms %.4f' % (r['peak'], r['rms']))
        print('errors', errs); await b.close()
asyncio.run(main())

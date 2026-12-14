from PIL import Image, ImageDraw
def grid(rows, pal, bg):
    n=len(rows); im=Image.new('RGBA',(n,n),bg)
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch in pal: im.putpixel((x,y),pal[ch])
    return im
# A：ボムキノコ（オリジナルのマスコット）
A=[
"................................",
"................................",
"...............ff...............",
"..............fof...............",
"...............k................",
"...............k................",
"...........RRRRkRRRRR...........",
"........RRRRRRRRRRRRRRRR........",
"......RRRYYRRRRRRRRRRYYRRR......",
".....RRRYYYYRRRRRRRRYYYYRRR.....",
"....RRRRRYYRRRRRRRRRRYYRRRRR....",
"...RRRRRRRRRRRRYYRRRRRRRRRRRR...",
"...RRRRRRRRRRRYYYYRRRRRRRRRRR...",
"..RRRYYRRRRRRRRYYRRRRRRRRYYRRR..",
"..RRYYYYRRRRRRRRRRRRRRRRYYYYRR..",
"..dRRYYRRRRRRRRRRRRRRRRRRYYRRd..",
"...ddddddddddddddddddddddddd....",
".........WWWWWWWWWWWWWW.........",
".........WWWWWWWWWWWWWW.........",
".........WWKKWWWWWWKKWW.........",
".........WWKKWWWWWWKKWW.........",
".........WWKKWWWWWWKKWW.........",
".........WWWWWWWWWWWWWW.........",
".........WWWWWKKKKWWWWW.........",
".........WWWWWWWWWWWWWW.........",
".........wWWWWWWWWWWWWw.........",
"..........wwwwwwwwwwww..........",
"..........SS........SS..........",
".........SSS........SSS.........",
"................................",
"................................",
"................................"]
palA={'R':(216,64,46,255),'d':(150,38,30,255),'Y':(255,210,63,255),'W':(241,234,216,255),'w':(205,195,175,255),'K':(34,34,34,255),'k':(29,29,29,255),'f':(255,160,32,255),'o':(255,240,150,255),'S':(217,207,184,255)}
a=grid(A,palA,(0,0,0,0))
# B：爆弾（黒い丸＋導火線）
B=[]
im=Image.new('RGBA',(32,32),(0,0,0,0)); d=ImageDraw.Draw(im)
d.ellipse((6,9,26,29),fill=(40,42,48,255)); d.ellipse((9,12,14,17),fill=(110,115,125,255))
d.rectangle((14,6,18,10),fill=(90,90,96,255)); d.line((16,6,19,3),fill=(140,100,60,255)); d.point((20,2),fill=(255,170,30,255)); d.point((21,1),fill=(255,240,150,255)); d.point((19,1),fill=(255,120,20,255)); d.point((21,3),fill=(255,120,20,255))
b=im.quantize(colors=16).convert('RGBA')
# C：草と土のブロック（正面）に P
C=["................................"]*32
c=Image.new('RGBA',(32,32),(0,0,0,0)); d=ImageDraw.Draw(c)
d.rectangle((4,4,27,27),fill=(134,96,62,255)); d.rectangle((4,4,27,10),fill=(95,170,60,255))
for x in range(4,28,3): d.rectangle((x,11,x+1,12+(x%2)*2),fill=(95,170,60,255))
for (x,y) in [(7,18),(20,22),(12,25),(24,15)]: d.rectangle((x,y,x+1,y),fill=(105,74,46,255))
P=["####.","#...#","#...#","####.","#....","#....","#...."]
for y,r in enumerate(P):
    for x,ch in enumerate(r):
        if ch=='#': d.rectangle((11+x*2,13+y*2,12+x*2,14+y*2),fill=(255,255,255,255))
def icon(src, bg, size, name):
    base=Image.new('RGBA',(32,32),bg)
    base.alpha_composite(src)
    base.resize((size,size),Image.NEAREST).save(name)
bgs={'A':(46,110,74,255),'B':(70,120,200,255),'C':(120,180,230,255)}
for k,src in [('A',a),('B',b),('C',c)]:
    icon(src,bgs[k],256,f'/tmp/cand_{k}.png')
# 並べて見せる
sheet=Image.new('RGBA',(256*3+40*4,256+80),(43,44,48,255))
d=ImageDraw.Draw(sheet)
for i,k in enumerate('ABC'):
    t=Image.open(f'/tmp/cand_{k}.png'); sheet.paste(t,(40+i*296,20))
sheet.save('/tmp/icon_candidates.png')

# 採用：C（2026-12-15 に A から変更）。public/ に各サイズを書き出す
import os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public'); os.makedirs(out,exist_ok=True)
ADOPT, src = 'C', c
bg=bgs[ADOPT]
def full(size,name,pad=0):
    # pad：まわりの余白（マス）。丸く切り抜かれる端末向け（maskable）は内側 80% に収める
    n=32+pad*2
    base=Image.new('RGBA',(n,n),bg); base.alpha_composite(src,(pad,pad))
    base.resize((size,size),Image.NEAREST).save(f'{out}/{name}')
full(180,'apple-touch-icon.png'); full(192,'icon-192.png'); full(512,'icon-512.png')
full(512,'icon-maskable-512.png',pad=5)
full(48,'favicon-48.png'); full(32,'favicon-32.png')

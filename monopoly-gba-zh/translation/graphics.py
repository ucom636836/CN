"""圖案中文化：暫停選單、棋盤（角落、地名、價格）。圖都從原版 ROM 讀出再重畫，這裡不含原圖。"""
import struct
import engine as E
from rom import b
from collections import Counter

MAP,TILES,W,H=0x1a64cc,0x1de4cc,224,128          # 英國棋盤：1792x1024，8x8 8bpp 圖塊
NEW=TILES+(0x4a0000-TILES+63)//64*64             # 新圖塊放在擴充區，沿用同一個起點編號
SITES=dict(l.split('|') for l in open('translation/sites.txt',encoding='utf8').read().splitlines() if '|' in l)
N=lambda k:SITES[k]
SIDES=[ # (第一格內側起點, 邊的方向, 往盤內的方向, 九格內容)
 ((226.7,452),(1,-.5),(1,.5),[(N('OLD KENT ROAD'),60),'命運',(N('WHITECHAPEL ROAD'),60),'所得稅',(N('KINGS CROSS STATION'),200,1),(N('THE ANGEL, ISLINGTON'),100),'機會',(N('EUSTON ROAD'),100),(N('PENTONVILLE ROAD'),120)]),
 ((989.3,164),(1,.5),(-1,.5),[(N('PALL MALL'),140),(N('ELECTRIC COMPANY'),150,1),(N('WHITEHALL'),140),(N('NORTHUMBERLAND AVENUE'),160),(N('MARYLEBONE STATION'),200,1),(N('BOW STREET'),180),'命運',(N('MARLBOROUGH STREET'),180),(N('VINE STREET'),200)]),
 ((1565.3,548),(-1,.5),(-1,-.5),[(N('STRAND'),220),'機會',(N('FLEET STREET'),220),(N('TRAFALGAR SQUARE'),240),(N('FENCHURCH STREET STATION'),200,1),(N('LEICESTER SQUARE'),260),(N('COVENTRY STREET'),260),(N('WATER WORKS'),150,1),(N('PICCADILLY'),280)]),
 ((802.7,836),(-1,-.5),(1,-.5),[(N('REGENT STREET'),300),(N('OXFORD STREET'),300),'命運',(N('BOND STREET'),320),(N('LIVERPOOL STREET STATION'),200,1),'機會',(N('PARK LANE'),350),'奢侈稅',(N('MAYFAIR'),400)]),
]

def board():
 m=list(struct.unpack_from('<%dH'%(W*H),b,MAP))
 px=[bytearray(W*8) for _ in range(H*8)]
 for i,t in enumerate(m):
  x,y=i%W*8,i//W*8
  for j in range(8):px[y+j][x:x+8]=b[TILES+t*64+j*8:TILES+t*64+j*8+8]
 old=[bytes(r) for r in px]
 BG=px[600][700]
 # 格線顏色以 GO 格旁的線為準
 INK=next(px[y][263] for y in range(466,474) if px[y][263]!=BG)
 def glyph(c,x,y,col=None,k=1,rim=None,ok=None):
  col=INK if col is None else col
  g=E.bitmap(c);pts=[(x+i*k+p,y+j*k+q) for j in range(10) for i in range(10) if g[j][i] for p in range(k) for q in range(k)]
  if rim is not None:
   for u,v in pts:
    for p in(-1,0,1):
     for q in(-1,0,1):
      if ok is None or (u+p,v+q) in ok:px[v+q][u+p]=rim
  for u,v in pts:px[v][u]=col
 CHANCE={px[575][1405],px[633][500]}      # 問號的紅、藍
 def clear(x0,y0,x1,y1,bg):
  for y in range(y0,y1):
   for x in range(x0,x1):px[y][x]=bg
 for (ox,oy),e,D,cells in SIDES:
  for i,cell in enumerate(cells):
   O=(ox+64*i*e[0],oy+64*i*e[1])
   def td(x,y):   # 螢幕座標 -> (沿邊距離, 往內距離)
    u,v=x+.5-O[0],y+.5-O[1];det=e[0]*D[1]-e[1]*D[0]
    return (u*D[1]-v*D[0])/det,(e[0]*v-e[1]*u)/det
   at=lambda t,d:(O[0]+t*e[0]+d*D[0],O[1]+t*e[1]+d*D[1])
   prop=isinstance(cell,tuple) and len(cell)==2
   deep=60.5 if prop else 90.5
   cs=[at(t,d) for t in(0,64) for d in(0,93)]
   inside={(x,y) for y in range(int(min(c[1] for c in cs)),int(max(c[1] for c in cs))+1) for x in range(int(min(c[0] for c in cs)),int(max(c[0] for c in cs))+1) if (lambda q:2.5<q[0]<61.5 and 2.5<q[1]<deep)(td(x,y))}
   left={p for p in inside if px[p[1]][p[0]]!=BG}
   while left:      # 清掉原本的假字，保留圖示
    st=[left.pop()];c=list(st)
    while st:
     u,v=st.pop()
     for p in(-1,0,1):
      for q in(-1,0,1):
       n=(u+p,v+q)
       if n in left:left.remove(n);st.append(n);c.append(n)
    ds=[td(*p)[1] for p in c]
    if cell=='機會' and Counter(px[v][u] for u,v in c).most_common(1)[0][0] in CHANCE:continue
    if prop or min(ds)>(52 if cell=='所得稅' else 66) or max(ds)<(30 if cell=='所得稅' else 27):
     for u,v in c:px[v][u]=BG
   if prop:
    name,price=cell;cx,cy=at(32,32)
    x=round(cx-5*len(name))
    for k,c in enumerate(name):glyph(c,x+10*k,round(cy)-11)
    s='£%d'%price;x=round(cx-2.5*len(s))
    for k,c in enumerate(s):glyph(c,x+5*k,round(cy)+1)
   else:
    slope=.5 if e[0]*e[1]>0 else -.5
    def slant(s,t,d,adv):
     cx,cy=at(t,d);n=len(s)
     for k,c in enumerate(s):
      x=cx-adv*n/2+adv*k
      glyph(c,round(x),round(cy+slope*(x+adv/2-cx)-5),rim=BG,ok=inside)
    if isinstance(cell,tuple):slant(cell[0],32,83,10);slant('£%d'%cell[1],32,14,5)
    else:slant(cell,32,83,10)
 # 起點
 go=px[488][196];clear(193,480,242,520,BG)
 for k,c in enumerate('起點'):glyph(c,193+22*k,490,go,2,INK)
 # 監獄
 red=px[173][848]
 clear(880,151,913,162,red);clear(887,196,906,207,red)
 for k,c in enumerate('監獄'):glyph(c,886+10*k,151)
 # 免費停車（直排，由右至左）
 clear(1609,487,1626,512,BG);clear(1517,481,1537,519,BG)
 for k in(0,1):glyph('免費'[k],1612,489+11*k);glyph('停車'[k],1522,489+11*k)
 # 前往監獄
 clear(867,801,922,813,BG);clear(876,854,911,864,BG)
 for k in(0,1):glyph('前往'[k],884+11*k,801);glyph('監獄'[k],884+11*k,855)
 # 只把有變動的圖塊寫到擴充區
 used={};
 for i in range(W*H):
  x,y=i%W*8,i//W*8
  if all(px[y+j][x:x+8]==old[y+j][x:x+8] for j in range(8)):continue
  d=b''.join(bytes(px[y+j][x:x+8]) for j in range(8))
  if d not in used:
   used[d]=(NEW-TILES)//64+len(used);E.put(TILES+used[d]*64,d)
  assert used[d]<65536
  E.put(MAP+i*2,struct.pack('<H',used[d]))
 print('棋盤新圖塊',len(used))
 return px

def pause():
 # 兩個畫面（選繼續／選退出），各 3 個 64x16 按鈕
 for f,base in enumerate((0xedc78,0xee280)):
  for r,s in enumerate(('暫停','繼續','退出')):
   a=base+r*512
   def at(x,y):return a+(y//8*8+x//8)*32+y%8*4+x%8//2
   get=lambda x,y:b[at(x,y)]>>(x%2*4)&15
   clean=[[get(4+x%4,y) for x in range(64)] for y in range(16)]
   ink=Counter(get(x,y) for y in range(3,13) for x in range(8,56) if get(x,y)!=clean[y][x]).most_common(1)[0][0]
   g=[E.bitmap(c) for c in s]
   for y in range(2,14):
    for x in range(4,60):
     v=clean[y][x]
     for k in(0,1):
      i,j=x-(21+12*k),y-3
      if 0<=i<10 and 0<=j<10 and g[k][j][i]:v=ink
     p=at(x,y);E.out[p]=E.out[p]&(15 if x%2 else 240)|v<<(x%2*4)

def install():
 pause();return board()

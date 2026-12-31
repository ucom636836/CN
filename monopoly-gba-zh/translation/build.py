"""由原版歐版 ROM 產生繁中 ROM。用法: 設定環境變數 MONOPOLY_ROM 為原版 ROM 路徑，再於專案根目錄執行 python translation/build.py"""
import sys,hashlib,re
from pathlib import Path
sys.path.insert(0,'translation')
import engine as E
from rom import b,u
D=Path('translation')
assert hashlib.sha256(b).hexdigest()=='12095abd84a66c972b0a5390a04984c585cb76476c66047fa55a9d867ccf9638','需要歐版 (BUMP) ROM'
cursor=E.TEXT;cache={}
def orig(x):
 p=u(x)-0x8000000;return b[p:b.index(0,p)].decode('latin1')
def trans(x,t):
 global cursor
 t=t.replace('\\n','\n').replace('\\t','\t')
 a=sorted(re.findall('¦[^¬]|#',orig(x)));z=sorted(re.findall('¦[^¬]|#',t))
 assert a==z,(hex(x),orig(x),t)
 if t not in cache:
  d=E.encode(t);E.put(cursor,d);cache[t]=cursor;cursor=(cursor+len(d)+3)&~3
 E.put(x,E.ptr(cache[t]))
def lines(f):return [l for l in (D/f).read_text('utf8').splitlines() if l.strip() and l[0]!='#']
main=lines('main.txt');n=(0xaa660-0xa924c)//20
assert len(main)==n,(len(main),n)
for i,t in enumerate(main):
 if t!='-':trans(0xa924c+20*i,t)
for l in lines('help.txt'):
 x,t=l.split(' ',1);trans(int(x,16),t)
for f,ranges in (('heads.txt',((0xa7390,0xa7768,12),)),('sites.txt',((0xaa660,0xaa700,4),(0xaa840,0xaa8e0,4)))):
 table=dict(l.split('|') for l in lines(f));used=set()
 for lo,hi,step in ranges:
  for x in range(lo,hi,step):
   if 0x826a000<=u(x)<0x8282000 and orig(x) in table:used.add(orig(x));trans(x,table[orig(x)])
 assert used==set(table),set(table)-used
E.install();E.finish()
import graphics
graphics.install()
assert cursor<0x4a0000
Path('Monopoly-zh-TW.gba').write_bytes(E.out)
# 網頁用修補檔：gzip( 重複 [位移 u32, 長度 u32, 內容] )，只含新增與變更的部分，不含原版 ROM
import gzip,struct
def patch():
 o=E.out;r=bytearray();i=0;n=len(o);old=b+b'\xff'*(n-len(b))
 while i<n:
  if o[i:i+4096]==old[i:i+4096]:i+=4096;continue
  if o[i]==old[i]:i+=1;continue
  j=i+1;same=0
  while j<n and same<16:
   same=same+1 if o[j]==old[j] else 0
   j+=1
  j-=same;r+=struct.pack('<II',i,j-i)+o[i:j];i=j
 return bytes(r)
pt=patch();chk=bytearray(b+b'\xff'*(len(E.out)-len(b)));k=0
while k<len(pt):
 a,l=struct.unpack_from('<II',pt,k);chk[a:a+l]=pt[k+8:k+8+l];k+=8+l
assert chk==E.out
z=gzip.compress(pt,9,mtime=0)
for d in ('.','mobile/web','official/.sites-checkout/web'):
 if Path(d).is_dir():Path(d,'monopoly-zh.data').write_bytes(z)
print('修補檔',len(z),'bytes  成品 SHA-256',hashlib.sha256(E.out).hexdigest())
print('用字',len(E.chars),'文字區',cursor-E.TEXT,'bytes')
if '-v' in sys.argv:
 for i,t in enumerate(main):print('%x'%(0xa924c+20*i),repr(orig(0xa924c+20*i))[:44],'=>',t)

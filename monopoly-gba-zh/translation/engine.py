"""中文引擎：雙位元組編碼 (0x80-0x8F, 0x40-0x7F)，10px 點陣字，支援 sprite 與點陣兩套繪字常式。"""
from rom import b,struct
from keystone import Ks,KS_ARCH_ARM,KS_MODE_THUMB
from pathlib import Path
CODE,ZERO,SPR,BMP,TEXT=0x400000,0x400800,0x401000,0x450000,0x490000
ADV=10
NOBREAK='，。、！？：；）」％'
out=bytearray(b)+bytearray(b'\xff'*0x400000)
def put(a,s):out[a:a+len(s)]=s
def ptr(a):return struct.pack('<I',0x8000000+a)
_ks=Ks(KS_ARCH_ARM,KS_MODE_THUMB)
_pc=CODE
def asm(a,src):
 d=bytes(_ks.asm(src,addr=a)[0]);put(a,d);return len(d)
def func(src):
 global _pc
 a=_pc;_pc=(a+asm(a,src)+7)&~7
 assert _pc<ZERO
 return a

def font():
 g={};cp=None;asc=0
 for l in (Path(__file__).parent/'font/fusion-pixel-10px-monospaced-zh_tw.bdf').read_text('utf8').splitlines():
  k,*v=l.split()
  if k=='FONT_ASCENT':asc=int(v[0])
  elif k=='ENCODING':cp=int(v[0])
  elif k=='BBX':w,h,x,y=map(int,v)
  elif k=='BITMAP':rows=[]
  elif k=='ENDCHAR':g[cp]=(w,h,x,y,rows);rows=None
  elif cp is not None and 'rows' in locals() and rows is not None:rows.append(l)
 return g,asc
GLYPH,ASC=font()
def bitmap(c):
 w,h,x,y,rows=GLYPH[ord(c)]
 top=9-h-y                       # 基線在第 9 列
 px=[[0]*10 for _ in range(10)]
 for j,r in enumerate(rows):
  bits=int(r,16);n=len(r)*4
  for i in range(w):
   if bits>>(n-1-i)&1 and 0<=top+j<10 and 0<=x+i<10:px[top+j][x+i]=1
 return px
chars=list(NOBREAK)
def code(c):
 if ord(c)<128 or c in '¦£':return c.encode('latin1')
 if c not in chars:
  if ord(c) not in GLYPH:raise KeyError('字型沒有這個字: '+c)
  chars.append(c)
 i=chars.index(c);assert i<1024
 return bytes([128+i//64,64+i%64])
def encode(t):return b''.join(map(code,t))+b'\0'

def finish():
 head=bytearray(b[0xc69f0:0xc69f0+0x48]);head[8+4]=0x1d   # 借用現有 16x16 sprite 的檔頭，調色盤旗標同原字型
 assert SPR+len(chars)*256<=BMP
 for i,c in enumerate(chars):
  px=[r+[0]*6 for r in bitmap(c)]
  px=[[0]*16]*YOFF+px;px+=[[0]*16]*(16-len(px))
  t=bytearray()
  for ty in (0,8):
   for tx in (0,8):
    for y in range(8):
     r=px[ty+y][tx:tx+8]
     t+=bytes((11 if r[x] else 0)|(176 if r[x+1] else 0) for x in range(0,8,2))
  put(SPR+i*256,bytes(head)+t)
  put(BMP+i*100,bytes(v for r in bitmap(c) for v in r))
YOFF=0

def install():
 put(ZERO,bytes(256))
 # 1. 計算要配置幾個字元 sprite（中文兩個 byte 算一個）
 f=func('''
 movs r2,#0
l: ldrb r1,[r0]
 adds r0,#1
 cmp r1,#0
 beq e
 cmp r1,#0x20
 beq l
 adds r2,#1
 cmp r1,#0x80
 blo l
 cmp r1,#0x8f
 bhi l
 ldrb r1,[r0]
 cmp r1,#0x40
 blo l
 adds r0,#1
 b l
e: adds r0,r2,#0
 bx lr''')
 asm(0xa3514,f'push {{lr}};bl #{f};pop {{r1}};bx r1')
 # 2. 計算字串寬度
 f=func(f'''
 push {{r4,r5,r6,r7,lr}}
 movs r4,#0
 cmp r0,#0
 beq e
 adds r5,r1,#0
l: ldrb r1,[r0]
 adds r0,#1
 cmp r1,#0
 beq e
 cmp r1,#10
 beq l
 cmp r1,#8
 beq s1
 cmp r1,#7
 beq s2
 cmp r1,#0x20
 beq sp1
 cmp r1,#0x80
 blo n
 cmp r1,#0x8f
 bhi n
 ldrb r6,[r0]
 cmp r6,#0x40
 blo n
 adds r4,#{ADV}
s1: adds r0,#1
 b l
s2: adds r0,#2
 b l
sp1: adds r4,r4,r3
 b l
n: ldr r6,=0x80ab1a8
 ldrb r1,[r6,r1]
 ldrb r1,[r5,r1]
 subs r1,r2,r1
 adds r4,r4,r1
 b l
e: adds r0,r4,#0
 pop {{r4,r5,r6,r7}}
 pop {{r1}}
 bx r1''')
 asm(0xa2914,f'push {{lr}};bl #{f};pop {{r1}};bx r1')
 # 3. sprite 文字：每個中文字換用自己的 16x16 圖，並標記可在此斷行
 f=func(f'''
 cmp r4,#0x80
 blo n
 cmp r4,#0x8f
 bhi n
 mov r0,r9
 ldrb r1,[r0]
 cmp r1,#0x40
 blo n
 adds r0,#1
 mov r9,r0
 subs r4,#0x80
 lsls r4,r4,#6
 subs r1,#0x40
 adds r4,r4,r1
 cmp r4,#{len(NOBREAK)}
 blo nb
 movs r0,#0x80
 lsls r0,r0,#8
 str r0,[sp,#0x20]
nb: lsls r1,r4,#8
 ldr r0,={0x8000000+SPR}
 adds r1,r1,r0
 movs r4,#0
 movs r5,#{ADV}
 ldr r0,[sp,#0x18]
 cmp r0,#0
 beq z
 ldrb r0,[r0]
 adds r5,r5,r0
z: bx lr
n: ldr r0,=0x80ab1a8
 ldrb r4,[r0,r4]
 ldr r1,[r7,#0x24]
 bx lr''')
 asm(0xa05f0,f'bl #{f};mov r8,r8;mov r8,r8')
 # 4. 點陣文字：暫時把字型換成中文字模，呼叫原繪字函式後還原。r4=字元 r5=下一個 byte
 f=func(f'''
 push {{r4,r6,r7,lr}}
 cmp r4,#0x80
 blo n
 cmp r4,#0x8f
 bhi n
 ldrb r1,[r5]
 cmp r1,#0x40
 blo n
 adds r5,#1
 subs r4,#0x80
 lsls r4,r4,#6
 subs r1,#0x40
 adds r4,r4,r1
 movs r0,#100
 muls r4,r0,r4
 ldr r0,={0x8000000+BMP}
 adds r4,r4,r0
 ldr r6,=0x3004000
 ldr r0,[r6,#0x0c]
 ldr r1,[r6,#0x10]
 ldr r2,[r6,#0x18]
 ldr r3,[r6,#0x24]
 push {{r0,r1,r2,r3}}
 str r4,[r6,#0x0c]
 ldr r0,={0x8000000+ZERO}
 str r0,[r6,#0x10]
 ldr r0,={ADV|10<<16}
 str r0,[r6,#0x18]
 subs r3,#1
 str r3,[r6,#0x24]
 movs r0,#0x41
 ldr r1,=0x80ab194
 ldr r1,[r1]
 bl t
 pop {{r0,r1,r2,r3}}
 str r0,[r6,#0x0c]
 str r1,[r6,#0x10]
 str r2,[r6,#0x18]
 str r3,[r6,#0x24]
 b e
n: adds r0,r4,#0
 ldr r1,=0x80ab194
 ldr r1,[r1]
 bl t
e: pop {{r4,r6,r7}}
 pop {{r0}}
 bx r0
t: bx r1''')
 asm(0xa2cfe,f'bl #{f};mov r8,r8;mov r8,r8;mov r8,r8')
 # 5. 斷詞：中文逐字成詞，後面的標點跟著走；換行符號併入前一個詞
 f=func(f"""
 push {{r4,r5,r6,r7,lr}}
 movs r3,#0
 movs r4,#0
 movs r7,#0
k: ldrb r5,[r0,r3]
 cmp r5,#0x20
 bne l
 adds r3,#1
 b k
l: ldrb r5,[r0,r3]
 cmp r5,#0
 beq e
 cmp r5,#0x20
 beq e
 cmp r4,#58
 bhs e
 cmp r5,#10
 beq nl
 cmp r5,#0x80
 blo a
 cmp r5,#0x8f
 bhi a
 adds r6,r3,#1
 ldrb r6,[r0,r6]
 cmp r6,#0x40
 blo a
 cmp r4,#0
 beq two
 cmp r5,#0x80
 bne e
 cmp r6,#{0x40+len(NOBREAK)}
 bhs e
two: strb r5,[r1,r4]
 adds r4,#1
 strb r6,[r1,r4]
 adds r4,#1
 adds r3,#2
 movs r7,#1
 b l
a: cmp r7,#0
 bne e
 strb r5,[r1,r4]
 adds r4,#1
 adds r3,#1
 b l
nl: strb r5,[r1,r4]
 adds r4,#1
 adds r3,#1
e: movs r5,#0
 strb r5,[r1,r4]
 adds r0,r3,#0
 pop {{r4,r5,r6,r7}}
 pop {{r1}}
 bx r1""")
 asm(0xa289c,f'push {{lr}};bl #{f};pop {{r1}};bx r1')
 # 6. 原文有空格時才在詞與詞之間補空格。r0=行緩衝 r5=目前的詞 r7=原文位置
 f=func("""
 push {r3,lr}
 movs r1,#0
c: ldrb r2,[r5,r1]
 adds r1,#1
 cmp r2,#0
 bne c
 subs r1,r7,r1
 ldrb r1,[r1]
 cmp r1,#0x20
 bne x
 ldr r2,[sp,#0x4c]
 bl #0xa2348
 ldr r0,[sp,#0x18]
 add r10,r0
x: pop {r3}
 pop {r0}
 bx r0""")
 asm(0xa2826,f'bl #{f};mov r8,r8;mov r8,r8;mov r8,r8;mov r8,r8')
 # 7. 多行文字的行高由 8px 改成 10px
 for a in (0x8856c,0x885ee,0x887b0,0x88832,0x89ed0,0x8bfc8,0x8c0f4,0x90b1c,0x90d28,0x8317a):
  assert b[a]==8 and b[a+1]>>3==6,hex(a)
  out[a]=10
 for a in (0x818c4,0x81926,0x8194a,0x819aa,0x81a12):
  assert b[a]==8 and b[a+1]==0x35;out[a]=9
 # 8. 地契各列的 y 座標
 rows={0x2a:39,0x32:49,0x3a:59,0x42:69,0x4a:79,0x52:89,0x62:101,0x6a:111,0x7a:122}
 for a in range(0x87e84,0x88100,2):
  if b[a+1]==0x21 and b[a] in rows and b[a+3]>>3==0x1e and b[a-1]==0x20:out[a]=rows[b[a]]
 # 9. 小張地契（遊戲狀況、管理）的三列
 for a,o,n in ((0x88d6a,62,58),(0x88dde,70,68),(0x88cf6,78,77)):
  assert b[a]==o and b[a+1]==0x21;out[a]=n
 # 放大測試用：map[0x41] 必為 0，字模才會從第 0 格取
 assert b[0xab1a8+0x41]==0

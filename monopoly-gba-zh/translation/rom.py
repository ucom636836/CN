import sys,os,struct,re
sys.path.insert(0,'.tools/arm')
from capstone import *
b=open(os.environ.get('MONOPOLY_ROM','Monopoly (Europe) (En,Fr,De,Es).gba'),'rb').read()
u=lambda a:struct.unpack_from('<I',b,a)[0]
def refs(a):return [m.start() for m in re.finditer(re.escape(struct.pack('<I',0x8000000+a)),b) if not m.start()%4]
def dis(a,n=100):
 for i in Cs(CS_ARCH_ARM,CS_MODE_THUMB).disasm(b[a:a+n],a):
  lit=''
  if '[pc' in i.op_str:lit=hex(u((i.address+4&~3)+int(i.op_str.split('#')[-1][:-1],0))) if '#' in i.op_str else ''
  print('%06x'%i.address,i.mnemonic,i.op_str,lit)
if __name__=='__main__':
 for t in [b'Standard Game',b'Add human player',b'Add Players',b'PRESS START',b'Roll dice']:
  a=b.find(t);print(t,hex(a),[hex(x) for x in refs(a)])
  for x in refs(a)[:1]: print([hex(u(i)) for i in range(x-16,x+24,4)])

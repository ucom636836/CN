"""套用中文修補檔。用法: python apply.py <原版歐版.gba> <輸出.gba>"""
import sys,gzip,struct,hashlib
from pathlib import Path
rom=Path(sys.argv[1]).read_bytes()
if hashlib.sha256(rom).hexdigest()!='12095abd84a66c972b0a5390a04984c585cb76476c66047fa55a9d867ccf9638':
 sys.exit('ROM 不符，需要 Monopoly (Europe) (En,Fr,De,Es)')
out=bytearray(rom)+bytearray(b'\xff'*0x400000)
p=gzip.decompress(Path(__file__).with_name('monopoly-zh.data').read_bytes());i=0
while i<len(p):
 at,n=struct.unpack_from('<II',p,i);out[at:at+n]=p[i+8:i+8+n];i+=8+n
Path(sys.argv[2]).write_bytes(out)
print('完成',sys.argv[2])

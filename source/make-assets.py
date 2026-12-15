from pathlib import Path
import base64,json,re
r=Path('../verify133')
def load(n):return (r/n).read_bytes()
def enc(b):return base64.b64encode(b).decode()
b=load('USRDIR-CONTENT-EBOOT.PBP')
p=bytearray(b[:98304+16384])
for addr,size in [(304,16),(856,128),(65536+0x264,11),(65536+0x30c,128),(98304+0x400,11),(98304+0x122c,128)]:
 p[addr:addr+size]=bytes(size)
def strip(b):return b.replace(b'MEDAL OF HONOR',bytes(14)).replace(b'SLUS00974',bytes(9))
a={'pre':enc(p),'tail':enc(b[7482752:]),'sfo':enc(strip(load('PARAM.SFO'))),'cfg':enc(load('USRDIR-CONFIG')),'logo':enc(load('PS3LOGO.DAT')),'mc':enc(load('USRDIR-SAVEDATA-SCEVMC0.VMP')),'save':enc(strip(load('USRDIR-SAVEDATA-PARAM.SFO')))}
a['db']={f.stem.replace('-',''):enc(f.read_bytes()[8:]) for f in (r/'engines/pop-fe/ps3configs').rglob('*') if f.is_file() and re.match(r'^[A-Z]{4}-?\d{5}$',f.stem)}
print(len(a['db']),list(a['db'])[:3],a['db'].get('SLUS00974'))
print([(i,p[i:i+12]) for i in range(65536,98304,16) if any(p[i:i+16])][:15])
Path('web/pop-assets.mjs').write_text('export const popAssets='+json.dumps(a,separators=(',',':'))+';\n')

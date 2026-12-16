# Adapt only SalsaDS 0.0.5 homebrew. Input is the upstream PPU ELF.
import hashlib,struct,sys
b=bytearray(open(sys.argv[1],'rb').read())
assert hashlib.sha256(b).hexdigest()=='df90979fbf77854003ed5f2ca6b873fd493563978d0d284dd464b44805547961'
def put(addr,*ops):
 struct.pack_into('>'+'I'*len(ops),b,addr-65536,*ops)
# Hide show_osd by default, keeping the normal L3+R3 toggle.
assert b[0x170010:0x170014]==bytes.fromhex('00000001')
struct.pack_into('>I',b,0x170010,0)
# Keep argv in the startup caller parameter area. main does not use r4.
put(0x105f4,0x93c10030)
start=0x1e458
ops=[]; labels={}; refs=[]
def pc():return start+4*len(ops)
def mark(name):labels[name]=pc()
def emit(*v):ops.extend(v)
def jump(name,op=0x48000000):
 refs.append((len(ops),name));emit(op)
def literal(data,reg):
 data+=bytes(-len(data)%4)
 emit(0x48000005+len(data),*struct.unpack('>%dI'%(len(data)//4),data),0x7c0802a6+(reg<<21))
eq=0x41820000;ne=0x40820000;lt=0x41800000;gt=0x41810000
# Scan all 64 bytes, including a possible separator after the four-letter code.
emit(0x38611130,0x3960001e,0x44000002,0x2c030000)
jump('argv',ne)
emit(0x38c11130,0x38e00040,0x39400000)
jump('reset')
mark('argv')
emit(0x80c11670,0x2c060000)
jump('fail',eq)
emit(0x80c60000,0x2c060000)
jump('fail',eq)
emit(0x38e00200,0x39400001)
mark('reset')
emit(0x39200000)
mark('next')
emit(0x2c070000)
jump('end',eq)
emit(0x38e7ffff,0x89060000,0x38c60001,0x2c080000)
jump('check',ne)
emit(0x2c0a0000)
jump('fail',ne)
jump('reset')
mark('end')
emit(0x2c0a0000)
jump('argv',eq)
mark('fail')
literal(b'NDS: no NU title ID in SFO/argv'+bytes(1),3)
jump(0x21200,0x48000001)
jump(0x1d490)
mark('check')
emit(0x2c090004)
jump('letter',lt)
jump('digit',gt)
emit(0x2c08002d)
jump('next',eq)
mark('digit')
emit(0x28080030)
jump('reset',lt)
emit(0x28080039)
jump('reset',gt)
jump('save')
mark('letter')
emit(0x28080041)
jump('reset',lt)
emit(0x2808005a)
jump('reset',gt)
mark('save')
emit(0x39611090,0x7d0b49ae,0x39290001,0x2c090009)
jump('next',ne)
emit(0xa10b0000,0x28084e55)
jump('reset',ne)
# Build path with a bounded 9-byte ID in separate selector storage.
emit(0x39000000,0x990b0009,0x7d665b78)
literal(b'/dev_hdd0/game/%s/USRDIR/game.nds'+bytes(1),5)
emit(0x38611130,0x38800078)
jump(0xb43c0,0x48000001)
emit(0x38611130)
jump(0x21200,0x48000001) # log selected absolute path
emit(0x38611130)
jump(0x1f9a8)
assert pc()<=0x1e5bc,hex(pc())
for i,target in refs:
 addr=target if isinstance(target,int) else labels[target]
 delta=addr-start-i*4
 mask=0x3fffffc if ops[i]>>26==18 else 0xfffc
 assert abs(delta)<=mask//2
 ops[i]|=delta&mask
put(start,*ops)
put(0x1d48c,0x60000000)
open(sys.argv[2],'wb').write(b)

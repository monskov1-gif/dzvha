# PNG-лист → .ase (LibreSprite/Aseprite): кадры, теги, чистый слой «правки» поверх. ase.py лист.png выход.ase Ш В теги.json
import sys,struct,zlib,json
from PIL import Image
src,out,W,H,tags=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),json.load(open(sys.argv[5]))
im=Image.open(src).convert('RGBA');cols,rows=im.width//W,im.height//H
st=lambda s:struct.pack('<H',len(s.encode()))+s.encode();chunk=lambda t,d:struct.pack('<IH',len(d)+6,t)+d
layer=lambda n:chunk(0x2004,struct.pack('<HHHHHHB3x',3,0,0,0,0,0,255)+st(n))
frames=[]
for k in range(cols*rows):
    f=im.crop((k%cols*W,k//cols*H,k%cols*W+W,k//cols*H+H));c=[]
    if k==0:
        c+=[layer('рисунок'),layer('правки')];d=struct.pack('<H8x',len(tags))
        for i,t in enumerate(tags): d+=struct.pack('<HHB8x3Bx',i*cols,i*cols+cols-1,0,*[(200,120,90),(110,140,220),(220,170,80)][i%3])+st(t)
        c.append(chunk(0x2018,d))
    c.append(chunk(0x2005,struct.pack('<HhhBH7x',0,0,0,255,2)+struct.pack('<HH',W,H)+zlib.compress(f.tobytes(),9)));b=b''.join(c);frames.append(struct.pack('<IHHH2xI',16+len(b),0xF1FA,len(c),110,0)+b)
b=b''.join(frames);h=struct.pack('<IHHHHHIHIIB3xHBB',128+len(b),0xA5E0,len(frames),W,H,32,1,110,0,0,0,0,1,1);open(out,'wb').write(h+b'\0'*(128-len(h))+b);print(out,len(frames))

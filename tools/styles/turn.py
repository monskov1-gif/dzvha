# лист разворотов: Т-поза по кругу, крупные планы, карточка
import sys; sys.path.insert(0,'.'); import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from sheet import paper
FT=lambda b,s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuS'+('erif-Bold.ttf' if b else 'ans.ttf'),s)
CW,CH=720,896; g=24; W=4*CW+5*g+900+g; H=170+2*(CH+56)+760+2*g+50
Y,X=np.mgrid[:H,:W]; k=(Y/H)[...,None]; bg=np.array([58,50,82])*(1-k)+np.array([88,68,104])*k; S=Image.fromarray(bg.astype('uint8')); d=ImageDraw.Draw(S)
def glow(f,size,box=None,base=(58,50,78)):
    a=Image.open(f).convert('RGBA'); a=a.crop([round(v*a.width/1000) for v in box]) if box else a; a=a.resize(size,Image.LANCZOS); n=np.asarray(a)/255.; c=n[...,:3]*n[...,3:]; hot=np.clip((c.min(-1,keepdims=True)-.93)*14,0,1)*c; G=lambda r:np.asarray(Image.fromarray((hot*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)))/255.; return c,n[...,3:],np.clip(G(5)*.5+G(18)*.6,0,1)
def put(f,x,y,size,box=None,panel=None):
    if panel: d.rounded_rectangle([x,y,x+size[0],y+size[1]],26,fill=panel)
    b=np.asarray(S.crop((x,y,x+size[0],y+size[1])))/255.; c,a,gl=glow(f,size,box); o=b*(1-a)+c; o=1-(1-o)*(1-gl*.8); S.paste(Image.fromarray((o.clip(0,1)*255).astype('uint8')),(x,y))
d.text((g+6,28),'Нона',font=FT(1,92),fill=(250,240,246)); d.text((g+330,62),'бумажный 3D, Т-поза: вид со всех сторон',font=FT(0,44),fill=(206,190,220))
for n,(a,t) in enumerate(((0,'спереди'),(45,'3/4'),(90,'сбоку'),(135,'3/4 сзади'),(180,'сзади'),(225,'3/4 сзади'),(270,'сбоку'),(315,'3/4'))):
    x=g+(n%4)*(CW+g); y=160+(n//4)*(CH+56); put(f't{a}.png',x,y,(CW,CH)); d.text((x+CW//2,y+CH+22),t,font=FT(0,32),fill=(206,190,220),anchor='mm')
y=160+2*(CH+56)+20; P=(74,64,98)
for n,(f,t) in enumerate((('z1.png','лицо'),('z2.png','ворот и корсет'),('z3.png','юбка и банты'),('z4.png','гетры и туфельки'))): x=g+n*(CW+g); put(f,x,y,(CW,700),(0,14,1000,986),P); d.text((x+CW//2,y+728),t,font=FT(0,32),fill=(206,190,220),anchor='mm')
c=paper()[0]; w=900; c=c.resize((w,round(w*1.4)),Image.LANCZOS); S.paste(c,(W-w-g,170)); d.text((W-w//2-g,170+c.height+30),'в позе карты',font=FT(0,32),fill=(206,190,220),anchor='mm')
hh=H-170-c.height-145; k_=min(w,hh); d.rounded_rectangle([W-w-g,170+c.height+70,W-g,170+c.height+70+hh],26,fill=P); put('z5.png',W-w-g+(w-k_)//2,170+c.height+70+(hh-k_)//2,(k_,k_)); d.text((W-w//2-g,H-50),'хвост и волосы сзади',font=FT(0,32),fill=(206,190,220),anchor='mm')
S.save('turn.png'); S.resize((S.width//2,S.height//2),Image.LANCZOS).save('turn_s.png'); print(S.size)

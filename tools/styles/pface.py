# Лицо Ноны слоями. compose(look, lid, pupil) собирает текстуру для любого взгляда:
#   look=(-1..1, -1..1) куда смотрит, lid: 0 обычный сонный прищур, 1 закрыт, -1 широко раскрыт, pupil: размер зрачка
# python3 pface.py [папка] сохраняет face_p.png, lace.png и, если дана папка, отдельные слои глаз
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S=256; Z=8; OUT=1024; N=S*Z; K=(20,8,38); WH=(240,232,255); SK=(226,186,208)
C=lambda q:[(x*Z,y*Z) for x,y in q]
def cr(pts,n=14): # плавная кривая через точки
    q=[pts[0]]+pts+[pts[-1]]; o=[]
    for a,b,c,e in zip(q,q[1:],q[2:],q[3:]):
        for i in range(n): t=i/n; o.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-e[k])*t*t+(3*b[k]-a[k]-3*c[k]+e[k])*t**3) for k in (0,1)))
    return o+[pts[-1]]
def pen(d,pts,w0,w1,c=K,w2=None): # линия с живой толщиной
    q=cr(pts,40); n=len(q)-1
    for i,(x,y) in enumerate(q): t=i/n; w=(w0+(w1-w0)*t if w2 is None else (w0+(w1-w0)*t*2 if t<.5 else w1+(w2-w1)*(t*2-1)))/2; d.ellipse([(x-w)*Z,(y-w)*Z,(x+w)*Z,(y+w)*Z],fill=c)
def layer(): im=Image.new('RGBA',(N,N),(0,0,0,0)); return im,ImageDraw.Draw(im)
def skin(): # кожа, румянец, нос и рот
    im=Image.new('RGB',(S,S),SK); g=Image.new('RGB',(S,S),(240,128,150)); m=Image.new('L',(S,S),0); d=ImageDraw.Draw(m)
    d.polygon([(24,150),(92,150),(86,172),(52,178),(28,168)],fill=115); d.polygon([(232,150),(172,150),(176,172),(206,178),(230,168)],fill=85); d.polygon([(124,160),(138,160),(136,180),(126,180)],fill=35); d.polygon([(60,214),(196,214),(160,252),(96,252)],fill=90); im.paste(g,(0,0),m.filter(ImageFilter.GaussianBlur(5)))
    im=im.resize((N,N),Image.BICUBIC).convert('RGBA'); d=ImageDraw.Draw(im)
    pen(d,[(131,157),(127,164),(130,167)],2.4,2.4,(90,14,54)); pen(d,[(115,186.3),(121,187.3),(127,188.2),(133,187.4),(139,186.2)],1.7,2.7,(50,6,40),1.7); return im
RX,RY=22.5,28.5; IC=(66,119) # радужка: вытянутый овал, центр
mix=lambda a,b,t:np.asarray(a,float)*(1-t)+np.asarray(b,float)*t
def star4(d,x,y,r,c): d.polygon(C([(x+math.cos(math.pi*i/4)*(r if i%2==0 else r*.26)*(.8 if i%4==0 else 1),y+math.sin(math.pi*i/4)*(r if i%2==0 else r*.26)) for i in range(8)]),fill=c)
def iris(red): # слой радужки без зрачка, центр в середине картинки 64x64
    n=64*Z; Y,X=np.mgrid[:n,:n]; u=(X/Z-32)/RX; v=(Y/Z-32)/RY; r=np.hypot(u,v); a=np.arctan2(v,u); o=np.zeros((n,n,4)); t=((v+1)/2)[...,None].clip(0,1)
    edge=(v>(.10+.13*u*u))[...,None]; ray=(.5+.5*np.sin(a*26+np.sin(a*7)*1.3))[...,None]*np.clip((r-.38)/.5,0,1)[...,None]
    if red: up=mix((150,44,54),(122,36,46),t*2); lo=mix((98,22,34),(66,14,26),(t-.5)*2); rim=(52,12,24); rc=(206,74,82); k=.30
    else: up=mix((66,100,184),(104,134,200),t*2); lo=mix((150,176,220),(226,238,248),((t-.5)*2).clip(0,1)**.8); rim=(54,76,140); rc=(206,226,255); k=.34
    c=np.where(edge,lo,up); c=c*(1-ray*k)+np.asarray(rc)*ray*k
    b=np.exp(-((u/.62)**2+((v-.80)/.22)**2))[...,None]; c=c*(1-b*.75)+np.asarray((236,104,104) if red else (255,255,255))*b*.75 # нижний отсвет
    w=np.clip((r-.84)/.05,0,1)[...,None]; c=c*(1-w)+np.asarray(rim)*w; o[...,:3]=c; o[...,3]=255*np.clip((1-r)*RX*2,0,1); return Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA')
def pupil(red,s=1): # красный глаз: тёмный овал, тающий книзу; синий: светлое кольцо; в обоих звёздочка
    n=64*Z; Y,X=np.mgrid[:n,:n]; u=(X/Z-32)/(12.0*s); v=(Y/Z-31)/(18.5*s); r=np.hypot(u,v); t=((v+1)/2).clip(0,1); o=np.zeros((n,n,4)); q=12*s
    if red: o[...,:3]=mix((18,6,16),(74,20,34),t[...,None]); o[...,3]=255*np.clip((1-r)*q*1.5,0,1)*(1-.80*np.clip((t-.45)/.55,0,1)); ins=np.clip(1-abs(r-.66)*q/1.0,0,1)*np.clip((t-.1)*1.6,0,1); o[...,:3]=o[...,:3]*(1-ins[...,None]*.7)+np.array((196,60,72))*ins[...,None]*.7
    else:
        o[...,:3]=(44,62,112); o[...,3]=255*np.clip((1-r)*q,0,1)*(.42-.30*t); ring=np.clip(1.25-abs(r-.90)*q/1.35,0,1)*(1-.12*t); o[...,:3]=o[...,:3]*(1-ring[...,None])+255*ring[...,None]; o[...,3]=np.maximum(o[...,3],255*ring)
    im=Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA'); d=ImageDraw.Draw(im); star4(d,32,36.5,5.2*s,(255,214,206,255) if red else (255,255,255,255)); return im
LOW=[(17,115.5),(33,129.5),(53,142),(74,142.5),(94,131),(106,118),(115,107)]; UP=[(11,117.5),(28,108),(50,103),(84,103),(119,106)]
def lids(lid): # верхнее веко едет от прищура к нижней линии или вверх
    sh=[(12,118),(28,126),(50,140),(84,137),(117,107)]; op=[(11,117),(27,102),(50,92),(84,91),(118,106)]; q=sh if lid>0 else op; t=abs(lid); return [(a+(c-a)*t,b+(e-b)*t) for (a,b),(c,e) in zip(UP,q)]
def eye_layers(m,look=(0,0),lid=0,pup=1): # m=-1 слева (красный), m=1 справа (синий)
    X=(lambda q:list(q)) if m<0 else (lambda q:[(256-x,y) for x,y in q]); red=m<0; U_=lids(lid); R={}
    msk=Image.new('L',(N,N),0); top=[p for p in cr(U_) if 17<=p[0]<=116]; low=[p for p in cr(LOW)]; ImageDraw.Draw(msk).polygon(C(X(top)+X(low)[::-1]),fill=255)
    R['белок'],d=layer(); R['белок'].paste(WH+(255,),(0,0,N,N),msk)
    sh=Image.new('L',(N,N),0); pen(ImageDraw.Draw(sh),X([(x,y+6) for x,y in U_]),13,13,165); sh=sh.filter(ImageFilter.GaussianBlur(Z)); shd=Image.new('RGBA',(N,N),(92,66,130,0)); shd.putalpha(Image.fromarray(np.minimum(np.asarray(sh),np.asarray(msk)))) # тень века
    cx,cy=IC if m<0 else (256-IC[0],IC[1]); cx+=look[0]*11; cy+=look[1]*7
    for nm,src,px,py in (('радужка',iris(red),cx,cy),('зрачок',pupil(red,pup),cx+look[0]*1.5,cy+look[1]*1.2)):
        a,_=layer(); a.alpha_composite(src,(int((px-32)*Z),int((py-32)*Z))); al=np.minimum(np.asarray(a)[...,3],np.asarray(msk)); a.putalpha(Image.fromarray(al)); R[nm]=a
    ds=Image.new('L',(N,N),0); pen(ImageDraw.Draw(ds),X([(x,y+6.5) for x,y in U_]),17,17,235); ds=ds.filter(ImageFilter.GaussianBlur(Z*2.2)); dk=Image.new('RGBA',(N,N),K+(0,)); dk.putalpha(Image.fromarray(np.minimum(np.asarray(ds),np.asarray(R['радужка'])[...,3]))); shd.alpha_composite(dk) # верх радужки уходит под веко: сонный взгляд
    R['тень века']=shd
    R['ресницы'],d=layer(); pen(d,X(LOW),5.2,5.0,K,3.0)
    for a,b in (((26,123),(14,131)),((34,130.5),(23,140)),((45,138.5),(38,148))): pen(d,X([a,((a[0]+b[0])/2-1,(a[1]+b[1])/2),b]),4.4,2.0)
    pen(d,X(U_),6.5,7.5,K,4.0); dy=(U_[1][1]-108)*.35; pen(d,X([(17,115+dy*.5),(8,119+dy*.3),(1,124)]),5,1.5)
    if lid<.6: pen(d,X([(24,115+dy),(11,124+dy*.3)]),4,2)
    R['блики'],d=layer(); gx=look[0]*5
    if lid<.55:
        x,y=cx+8.5,cy-8+max(0,lid)*10; d.rectangle([(x-3.4)*Z,(y-3.4)*Z,(x+3.4)*Z,(y+3.4)*Z],fill=(255,244,250,255)); x-=17; y+=3; d.rectangle([(x-1.5)*Z,(y-1.5)*Z,(x+1.5)*Z,(y+1.5)*Z],fill=(255,236,246,230))
    if lid<.8: x,y=cx-9.5,cy+13; d.rectangle([(x-2.7)*Z,(y-2.7)*Z,(x+2.7)*Z,(y+2.7)*Z],fill=(255,226,226,235) if red else (255,255,255,245)) # нижний блик внутри радужки, не на веке: на веке он читался слезой
    gl=R['блики']; gl.putalpha(Image.fromarray(np.minimum(np.asarray(gl)[...,3],np.asarray(msk))))
    return R
_sk=None
def compose(look=(0,0),lid=0,pup=1):
    global _sk; _sk=_sk or skin(); im=_sk.copy()
    for m in (-1,1):
        for a in eye_layers(m,look,lid,pup).values(): im.alpha_composite(a)
    return im.convert('RGB').resize((OUT,OUT),Image.LANCZOS)
def lace():
    n=64; l=Image.new('RGBA',(n,n),(255,255,255,0)); d=ImageDraw.Draw(l); d.rectangle([0,0,n,12],fill=(255,)*4); random.seed(2)
    for _ in range(70): x,y=random.randrange(n),random.randrange(8,46); d.line([(x,y),(x+random.randint(-9,9),y+random.randint(-4,7))],fill=(255,)*4,width=3)
    for k in range(4): d.arc([k*16,34,k*16+16,62],0,180,fill=(255,)*4,width=4); d.ellipse([k*16+5,42,k*16+11,48],fill=(255,)*4)
    l.save('lace.png')
if __name__=='__main__':
    compose().save('face_p.png'); lace()
    if len(sys.argv)>1:
        import os; D=sys.argv[1]; os.makedirs(D,exist_ok=True); skin().convert('RGB').resize((OUT,OUT),Image.LANCZOS).save(D+'/0_skin.png')
        for m,nm in ((-1,'red'),(1,'blue')):
            for i,(k,a) in enumerate(eye_layers(m).items()): a.resize((OUT,OUT),Image.LANCZOS).save(f"{D}/{i+1}_{nm}_{('white','iris','pupil','lidshade','lashes','glints')[i]}.png")
            iris(m<0).save(f'{D}/sprite_{nm}_iris.png'); pupil(m<0).save(f'{D}/sprite_{nm}_pupil.png')

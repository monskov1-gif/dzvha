# Лица остальных героев на слоях pface.py: python3 cface.py папка [имена]
import sys,os,colorsys,numpy as np
import pface as pf
from PIL import Image,ImageDraw,ImageFilter
from multiprocessing import Pool
pf.Z=4; pf.N=1024; pf.OUT=512; I0,P0=pf.iris,pf.pupil
H=lambda h:tuple(int(h[i:i+2],16) for i in (0,2,4))
# имя: кожа, глаз слева, глаз справа, брови, веко (0 сонное, −1 широко), рот, особое
C=dict(
 kronos=('ecd6d2','8a86a0','8a86a0','3a3038',0,'flat','band'), minerva=('f0dcd2','b9b4a8','b9b4a8','a88a86',.62,'o',''), athena=('ecd4c8','b8a88c','b8a88c','4a3038',.50,'flat',''), chaos=('f4e6e6','c8484c','c8484c','cfc4cc',.15,'small',''), kamila=('ecd2d4','b8485c','b8485c','3a2c44',.12,'smile',''),
 ananael=('f2cdb8','a86a3c','a86a3c','b85a24',0,'smile','glasses'), barakiel=('f0d8c8','8a6a4c','8a6a4c','b8a884',.45,'smile',''), guard=('ecd0c0','7088a8','7088a8','8a7a60',0,'flat',''),
 blond=('f0d8d0','5ca888','5ca888','8a746c',0,'flat',''), violet=('f0d2c8','6c9c64','6c9c64','6a3c6a',0,'smile','freckles'), crow=('e8dce0','7c7c8c','7c7c8c','2a2428',.1,'flat',''), star=('f0d8d2','44aca8','44aca8','2c3484',0,'flat',''), dusk=('a87862','dca844','dca844','2c2224',.05,'smile',''), curly=('ecd0c4','6c7c98','6c7c98','3a2c30',0,'smile',''),
 leila=('f2d4c4','5c9cb8','5c9cb8','a88458',0,'smile',''), lelual=('f0d4d0','5ca09c','5ca09c','3c3468',-.3,'smile',''), gezaria=('f0d4cc','8c6454','8c6454','2c2628',0,'small',''), pale=('f0d8d0','7c6cb0','7c6cb0','b09c90',.3,'smile',''), blue=('f0d8d6','4c8cd0','4c8cd0','2c3c94',-.2,'small',''), duo=('ecd6d4','6c98b0','6c98b0','5c5860',0,'flat',''), wine=('f0d6d2','b8484c','b8484c','3c2c3c',.1,'flat',''),
 azazel=('9c6c5c','e0b048','e0b048','2c2424',0,'flat',''), rafael=('f0d2cc','a04c5c','a04c5c','4c2c58',0,'smile',''), adimus=('f0d8d0','7088a0','7088a0','24384c',0,'smile',''), ramael=('f0d6c8','a8644c','a8644c','6c7c44',.05,'smile',''))
def iris(rgb):
    a=np.asarray(I0(True),float); l=a[...,:3].mean(-1)/74; c=np.asarray(rgb,float); o=a.copy(); o[...,:3]=np.clip(c*(l[...,None]**.9)*.92+np.clip(l-1.25,0,1)[...,None]*90,0,255); return Image.fromarray(o.astype('uint8'),'RGBA')
def pupil(rgb,s):
    a=np.asarray(P0(True,s),float); l=a[...,:3].mean(-1)/255; o=a.copy(); o[...,:3]=np.where((l>.7)[...,None],255,np.clip(np.asarray(rgb)*l[...,None]*1.1+8,0,255)); return Image.fromarray(o.astype('uint8'),'RGBA')
def skin(sk,mouth,sp,brow):
    K=pf.K; pf.SK=H(sk); im=pf.skin_() if 0 else None
    S,N,Z=256,pf.N,pf.Z; d0=H(sk); dark=sum(d0)<460; im=Image.new('RGB',(S,S),d0); m=Image.new('L',(S,S),0); d=ImageDraw.Draw(m); k=.6 if dark else .85
    d.polygon([(24,150),(92,150),(86,172),(52,178),(28,168)],fill=int(100*k)); d.polygon([(232,150),(172,150),(176,172),(206,178),(230,168)],fill=int(88*k)); d.polygon([(60,214),(196,214),(160,252),(96,252)],fill=70)
    im.paste((150,60,52) if dark else (238,126,136),(0,0),m.filter(ImageFilter.GaussianBlur(5))); im=im.resize((N,N),Image.BICUBIC).convert('RGBA'); d=ImageDraw.Draw(im); ln=tuple(int(v*.34) for v in d0)
    pf.pen(d,[(131,157),(127,164),(130,167)],2.2,2.2,ln)
    M={'flat':[(116,187),(128,187.6),(140,187)],'small':[(121,187),(128,188.4),(135,187)],'smile':[(113,184.5),(120,188),(128,189.6),(136,188.2),(143,184.8)],'o':[(122,186),(128,184.5),(134,186),(128,189),(122,186)]}[mouth]; pf.pen(d,M,1.8,2.7,tuple(int(v*.28) for v in d0),1.8)
    if sp=='freckles':
        for x,y in ((58,158),(68,163),(78,158),(50,164),(86,164),(198,158),(188,163),(178,158),(206,164),(170,164)): d.ellipse([(x-1.7)*Z,(y-1.7)*Z,(x+1.7)*Z,(y+1.7)*Z],fill=(176,92,80))
    b=H(brow)
    for q in (lambda x:x,lambda x:256-x): pf.pen(d,[(q(32),92),(q(60),82),(q(96),87)],3.2,4.4,b,2.2)
    return im
def face(n,lid=None,look=(0,0)):
    sk,l,r,brow,l0,mouth,sp=C[n]; pf.iris=lambda red:iris(H(l if red else r)); pf.pupil=lambda red,s=1:pupil(H(l if red else r),s); im=skin(sk,mouth,sp,brow); pf.K=(38,20,40)
    if sp=='band': # повязка Кроноса: ткань и нарисованные на ней глаза
        d=ImageDraw.Draw(im); q=lambda p:[(x*4,y*4) for x,y in p]; d.polygon(q([(-4,92),(60,96),(128,98),(196,96),(260,92),(260,148),(196,142),(128,140),(60,142),(-4,148)]),fill=(214,208,214)); 
        for a,b in (((-4,104),(128,110)),((260,128),(128,122)),((-4,134),(110,130)),((260,112),(150,114))): pf.pen(d,[a,((a[0]+b[0])/2,(a[1]+b[1])/2+2),b],1,2,(168,158,172),1)
        pf.pen(d,[(-4,148),(60,142),(128,140),(196,142),(260,148)],2.6,2.6,(74,62,80)); pf.pen(d,[(-4,92),(60,96),(128,98),(196,96),(260,92)],2.6,2.6,(74,62,80))
        for c in (66,190):
            e=[(c-27,120),(c-12,110),(c+12,110),(c+27,120)]; pf.pen(d,e,2.4,2.8,(52,40,60),2.2); pf.pen(d,[(c-27,120),(c-10,131),(c+10,131),(c+27,120)],2,2.2,(52,40,60),2)
            for rr,w in ((9,2.2),(3.4,2)): pf.pen(d,[(c+rr*np.cos(t),120.5+rr*np.sin(t)) for t in np.linspace(0,6.283,13)],w,w,(52,40,60))
            for dx in (-16,0,16): pf.pen(d,[(c+dx,109-(abs(dx)<2)*1),(c+dx*1.25,102)],2,1.2,(52,40,60))
        return im
    for m in (-1,1):
        for a in pf.eye_layers(m,look,l0 if lid is None else lid,1).values(): im.alpha_composite(a)
    return im
def job(a):
    n,k,D=a; face(n,1 if k=='shut' else None).convert('RGB').resize((512,512),Image.LANCZOS).save(f'{D}/{n}_{k}.webp',quality=86)
if __name__=='__main__':
    D=sys.argv[1]; L=sys.argv[2:] or list(C); Pool(4).map(job,[(n,k,D) for n in L for k in ('open','shut') if k=='open' or C[n][6]!='band'],chunksize=1)

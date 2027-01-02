# Лица героев: у каждого своя форма глаз, радужка, ресницы, брови, нос, рот и макияж. python3 cface.py папка [имена]
# координаты 256×256, левый (на экране) глаз рисуется около x=66, правый зеркально; отличия правого глаза — в ключе R
import sys,math,numpy as np
import pface as pf
from PIL import Image,ImageDraw,ImageFilter
from multiprocessing import Pool
Z=pf.Z=4; S=256; N=pf.N=S*Z
H=lambda h:tuple(int(h[i:i+2],16) for i in (0,2,4)) if isinstance(h,str) else h
mul=lambda c,k:tuple(int(max(0,min(255,v*k))) for v in c)
pen=pf.pen; cr=pf.cr; P=lambda q:[(x*Z,y*Z) for x,y in q]
# глаз: w полуширина, u высота верхнего века в трёх точках (снаружи, середина, у носа), l нижнего, t подъём внешнего угла, n внутреннего, i радужка (rx,ry), iy сдвиг радужки
E0=dict(w=46,u=(14,18,13),l=(12,19,12),t=2,n=-3,i=(20,25),iy=1,cx=66,cy=119,lk=(40,24,44),lw=(5.5,7,3.5),low=3.2,lash='wing',pup='oval',crease=0,sh=None,under=None,smoke=None,liner=None,wh=(244,238,250),wet=0,gl=1)
def e(**k): d=dict(E0); d.update(k); return d
C=dict(
 # школа, мальчики
 blond=dict(sk='f0d8d0',eye='4f9c84',e=e(w=45,u=(9,12,11),l=(13,18,11),t=-4,i=(18,22),lash='soft',lk=(92,66,62),lw=(4,5.5,2.5),sh=('d8908c',.35,13),crease=1),brow=('a88674',[(30,92),(62,88),(94,95)],(3,5,2)),m='pout',lip='c87c78',nose='dot',blush='soft',mole=[(104,150)]),
 violet=dict(sk='f0d2c8',eye='6c9c54',e=e(w=44,u=(13,15,8),l=(9,13,11),t=6,i=(18,21),lash='soft',lk=(74,34,62),sh=('b8709c',.35,14),crease=1),brow=('7a4476',[(26,84),(54,80),(94,92)],(2,4.5,4)),m='smirk',lip='b8646c',nose='hook',blush='none',freckles='b8684c'),
 crow=dict(sk='ece2e6',eye='8c8c9c',e=e(w=46,u=(8,10,9),l=(13,17,10),t=5,i=(16,20),pup='slit',lash='spike',lk=(14,10,16),lw=(7,10,6),low=5.5,smoke=('1c1420',.92),liner=12,under=('7c2434',.35)),brow=('1c181e',[(28,88),(60,86),(98,96)],(3,5.5,5)),m='frown',lip='6c4450',nose='line',blush='none',pierce=1,tearline=1),
 star=dict(sk='f0d8d2',eye='34a8a4',e=e(w=41,u=(22,27,20),l=(17,23,17),t=-2,i=(22,28),pup='star',lash='none',lk=(30,34,92),lw=(5,6.5,4),low=2.6),brow=('2c3494',[(36,82),(62,76),(92,80)],(4,7,5)),m='grin',lip='a8585c',nose='dot',blush='round'),
 dusk=dict(sk='a87862',eye='e0a838',e=e(w=49,u=(8,13,5),l=(7,10,9),t=11,n=4,i=(16,18),pup='slit',lash='none',lk=(34,20,22),lw=(5,7,5),low=3,sh=('5c3034',.5,11)),brow=('231a1e',[(20,84),(50,84),(102,100)],(3,7,7)),m='smile',lip='7c443c',nose='wide',blush='none'),
 curly=dict(sk='ecd0c4',eye='6c84b0',e=e(w=45,u=(8,13,12),l=(15,20,13),t=-9,n=-2,i=(19,23),lash='none',lk=(52,38,46),lw=(4,6,3),crease=1,under=('a87888',.45),gl=.6),brow=('4a3a40',[(28,96),(60,88),(94,86)],(3,5,4)),m='soft',lip='b87c74',nose='hook',blush='nose'),
 adimus=dict(sk='f0dcd4',eye='6c94b8',e=e(w=40,u=(16,19,15),l=(14,19,14),t=0,i=(18,22),pup='round',lash='soft',lk=(30,46,64),lw=(4,5,3),low=2),brow=('26405a',[(36,88),(64,85),(94,90)],(2,3.5,2.5)),m='tiny',lip='b8787c',nose='hook',blush='soft'),
 # школа, девочки
 leila=dict(sk='f4d6c6',eye='58a8c4',e=e(w=49,u=(17,19,10),l=(9,15,12),t=13,n=2,i=(20,24),lash='glam',lk=(78,48,40),lw=(6,8,3.5),sh=('f08cb0',.6,18),glit='fff0f8'),brow=('b08c5c',[(24,80),(50,74),(94,88)],(1.8,3.6,3.2)),m='gloss',lip='e0607c',nose='dot',blush='high',mole=[(88,176)]),
 lelual=dict(sk='f2d8d4',eye='78a4a0',e=e(w=48,u=(15,22,17),l=(14,20,13),t=-3,i=(22,27),lash='doll',lk=(44,34,92),lw=(5,7.5,4),sh=('8c74d0',.5,17),pup='ring',crease=1),R=dict(eye='8878c8'),brow=('40386c',[(30,88),(60,80),(94,84)],(1.5,3,2)),m='smile',lip='c8687c',nose='dot',blush='round',stars='ffffff'),
 gezaria=dict(sk='f2d8d0',eye='8c5c4c',e=e(w=44,u=(15,16,14),l=(13,15,13),t=0,n=0,i=(19,20),pup='round',lash='flat',lk=(36,28,32),lw=(6,7,5),low=3.5,liner=6,gl=.5),brow=('2e282c',[(32,92),(62,91),(96,93)],(4,5,4.5)),m='line',lip='a84c50',lips=1,nose='line',blush='none'),
 pale=dict(sk='f4dcd4',eye='7c68b8',e=e(w=46,u=(4,9,10),l=(14,20,12),t=-7,i=(19,24),lash='long',lk=(128,98,92),lw=(3.5,5,2.5),low=2.2,sh=('d8a8b8',.5,15),glit='fff8f0',gl=.8),brow=('c0a08c',[(28,92),(60,86),(94,88)],(1.5,3,2)),m='part',lip='d08c88',nose='dot',blush='nose',sparkle='ffffff'),
 blue=dict(sk='f4dcd8',eye='3c94dc',e=e(w=40,u=(26,31,25),l=(18,25,18),t=-1,i=(23,31),pup='round',lash='three',lk=(34,42,120),lw=(5,6.5,4)),brow=('3c50b0',[(42,76),(66,71),(90,76)],(2,3.5,2.5)),m='o',lip='c0525c',nose='dot',blush='round'),
 duo=dict(sk='eedad8',eye='7cb0c8',e=e(w=50,u=(13,14,6),l=(6,11,11),t=15,n=5,i=(18,20),pup='slit',lash='cat',lk=(30,26,34),lw=(6,8,4),liner=14,sh=('a0a0b0',.45,13)),brow=('6c6870',[(20,78),(50,78),(98,94)],(1.5,4,3.5)),m='cat',lip='946c78',nose='line',blush='none',mole=[(44,152)]),
 wine=dict(sk='f2d8d4',eye='b83c48',e=e(w=45,u=(6,8,8),l=(12,16,9),t=-2,i=(16,20),lash='long',lk=(48,24,38),lw=(4.5,6.5,3.5),sh=('7c2c44',.6,13),under=('c04458',.5),crease=1,gl=.5),brow=('4a3244',[(30,94),(60,92),(94,90)],(1.5,3,2)),m='lipsdown',lip='7c2438',lips=1,nose='line',blush='none'),
 azazel=dict(sk='9c6c5c',eye='ecb844',e=e(w=51,u=(11,15,6),l=(7,12,10),t=12,n=5,i=(18,20),pup='slit',lash='glam',lk=(30,20,24),lw=(6,8,4),liner=12,sh=('e8a83c',.75,16),glit='fff0a8'),brow=('2a2022',[(20,80),(52,78),(100,94)],(2,5,4)),m='lipssmile',lip='6c2c34',lips=1,nose='wide',blush='none',dots='ecc04c'),
 rafael=dict(sk='f4d8d2',eye='a83c58',e=e(w=44,u=(20,21,13),l=(14,19,15),t=7,i=(21,25),pup='heart',lash='three',lk=(64,24,54),lw=(5.5,7,4),sh=('e0607c',.55,15)),brow=('5c3462',[(32,82),(58,74),(90,82)],(1.5,3.5,2)),m='fang',lip='d0506c',nose='dot',blush='round',mole=[(44,156),(50,161)]),
 ramael=dict(sk='f4dccc',eye='b8603c',e=e(w=43,u=(13,19,15),l=(8,9,8),t=-4,i=(19,20),lash='soft',lk=(86,76,40),lw=(4,5.5,3),low=2.4,sh=('94b46c',.4,13)),brow=('8c9458',[(32,90),(62,80),(92,84)],(2,4,2.5)),m='wide',lip='c8705c',nose='dot',blush='soft',freckles='c8845c',leaf='7ca45c'),
 # взрослые
 ananael=dict(sk='f4d2bc',eye='b0703c',e=e(w=42,u=(16,20,16),l=(9,11,9),t=1,i=(19,22),pup='round',lash='three',lk=(98,48,28),lw=(4.5,6,3),sh=('e88c5c',.4,14)),brow=('b85c28',[(34,84),(60,77),(92,82)],(2.5,4.5,3)),m='wide',lip='d0504c',lips=1,nose='hook',blush='round',freckles='d07c54'),
 barakiel=dict(sk='f0d8c8',eye='a8763c',e=e(w=48,u=(4,6,7),l=(9,13,9),t=3,n=1,i=(16,20),pup='round',lash='soft',lk=(92,66,52),lw=(4.5,6,3),crease=2,low=2.2,sh=('a8745c',.38,11),gl=.7),brow=('b89c70',[(22,90),(52,84),(100,97)],(3,6.5,5.5)),m='halfsmile',lip='b46c64',nose='straight',blush='none',stubble='8c6c50',mole=[(170,172)]),
 guard=dict(sk='ecd0c0',eye='6c8cb0',e=e(w=42,u=(10,11,9),l=(8,10,8),t=3,n=2,i=(15,17),pup='round',lash='none',lk=(70,56,48),lw=(4.5,5.5,4),low=2.4,gl=.5),brow=('9c8458',[(26,88),(56,88),(100,97)],(4,7,7)),m='line',lip='a87868',nose='straight',blush='none'),
 kronos=dict(sk='ecd6d2',eye='8a86a0',band=1,e=e(),brow=('3a3038',[(28,80),(58,76),(98,84)],(2.5,5,4)),m='frown',lip='8c6468',nose='straight',blush='none',cracks='8c5c68'),
 minerva=dict(sk='f2dedc',eye='c8b8a8',closed=1,e=e(w=47,u=(0,0,0),l=(8,15,8),t=-3,lash='long',lk=(150,112,112),lw=(4,5.5,3),sh=('f0c8c8',.7,20),glit='ffffff'),brow=('b09490',[(28,92),(60,83),(96,86)],(1.2,2.6,1.8)),m='part',lip='d89890',lips=1,nose='straight',blush='high',pearls='ffffff'),
 athena=dict(sk='ecd4c8',eye='a8946c',e=e(w=48,u=(8,10,6),l=(7,11,8),t=8,n=3,i=(16,18),pup='round',lash='wing',lk=(52,34,38),lw=(5,7,4),liner=9,sh=('b8846c',.55,13),gl=.5),brow=('4a343c',[(20,84),(54,80),(102,96)],(3,6.5,6)),m='lipsstern',lip='9c4844',lips=1,nose='straight',blush='none',warpaint='dcb35c'),
 chaos=dict(sk='f6eaec',eye='d03c44',e=e(w=43,u=(21,24,19),l=(12,17,13),t=1,n=1,i=(17,19),iy=-1,pup='sun',lash='white',lk=(196,178,190),lw=(4.5,6,3),low=2.2,sh=('f0b8c4',.45,14),gl=0),brow=('dccfd8',[(34,82),(62,77),(94,82)],(2,4,3)),m='serene',lip='c89098',nose='straight',blush='nose'),
 kamila=dict(sk='eed6d6',eye='b04860',e=e(w=48,u=(9,15,13),l=(13,19,12),t=-6,i=(20,24),lash='long',lk=(54,36,66),lw=(5,7,3.5),sh=('9474b4',.5,17),crease=1,under=('b87c9c',.35),wet=.5),brow=('44344e',[(28,92),(60,84),(94,80)],(1.8,3.6,2.8)),m='sadsmile',lip='b4687c',lips=1,nose='dot',blush='soft',mole=[(190,150)]))
def L(): im=Image.new('RGBA',(N,N),(0,0,0,0)); return im,ImageDraw.Draw(im)
def glow(im,poly,c,a,bl): m=Image.new('L',(N,N),0); ImageDraw.Draw(m).polygon(P(poly),fill=int(255*a)); m=m.filter(ImageFilter.GaussianBlur(bl*Z)); im.paste(Image.new('RGB',(N,N),c),(0,0),m)
def iris(n,c,g,pup,red=0):
    rx,ry=g['i']; Y,X=np.mgrid[:n*Z,:n*Z]; u=(X/Z-n/2)/rx; v=(Y/Z-n/2)/ry; r=np.hypot(u,v); a=np.arctan2(v,u); t=((v+1)/2).clip(0,1)[...,None]; c=np.asarray(c,float)
    top=c*.42; mid=c*.92; bot=np.minimum(255,c*1.22+34); o=np.where(t<.5,top+(mid-top)*t*2,mid+(bot-mid)*(t*2-1)); ray=(.5+.5*np.sin(a*22+np.sin(a*5)*1.4))*np.clip((r-.42)/.4,0,1); o=o*(1-.16*ray[...,None]); rim=np.clip((r-.84)/.06,0,1)[...,None]; o=o*(1-rim)+c*.30*rim; al=255*np.clip((1-r)*rx*Z*.5,0,1); im=Image.fromarray(np.dstack([o.clip(0,255),al]).astype('uint8'),'RGBA'); d=ImageDraw.Draw(im); q=n/2; K=mul(c,.16)
    def el(x,y,a_,b,f): d.ellipse([(x-a_)*Z,(y-b)*Z,(x+a_)*Z,(y+b)*Z],fill=f)
    if pup=='oval': el(q,q,rx*.46,ry*.54,K)
    if pup=='round': el(q,q,rx*.44,rx*.44,K)
    if pup=='slit': d.polygon(P(cr([(q,q-ry*.78),(q+rx*.24,q),(q,q+ry*.78),(q-rx*.24,q),(q,q-ry*.78)])),fill=K)
    if pup=='ring': el(q,q,rx*.56,ry*.56,mul(c,1.5)); el(q,q,rx*.42,ry*.44,K)
    if pup=='star': el(q,q,rx*.46,ry*.5,K); pf.star4(d,q*1.0*pf.Z/Z,q+ry*.1,rx*.34,(255,255,255,255))
    if pup=='heart': el(q,q,rx*.44,ry*.5,K); k=rx*.26; d.polygon(P([(q,q+k*1.3),(q-k*1.3,q-k*.1),(q-k*.9,q-k),(q,q-k*.3),(q+k*.9,q-k),(q+k*1.3,q-k*.1)]),fill=mul(c,1.9))
    if pup=='sun': # глаза Хаоса: белое кольцо с лучами вместо зрачка
        el(q,q,rx*.34,rx*.34,(255,246,240)); el(q,q,rx*.20,rx*.20,K)
        for i in range(8): b=math.pi*i/4; pen(d,[(q+math.cos(b)*rx*.44,q+math.sin(b)*rx*.44),(q+math.cos(b)*rx*.70,q+math.sin(b)*rx*.70)],2.2,.8,(255,240,234))
    return im
def eye(im,g,c,m,lid,look):
    X=(lambda q:list(q)) if m<0 else (lambda q:[(256-x,y) for x,y in q]); w,cx,cy=g['w'],g['cx'],g['cy']; lk=g['lk']; u,l=g['u'],g['l']; lid=max(0,lid)
    lo=[(cx-w,cy-g['t']),(cx-w*.52,cy+l[0]),(cx,cy+l[1]),(cx+w*.52,cy+l[2]),(cx+w,cy-g['n'])]; up=[lo[0],(cx-w*.52,cy-u[0]),(cx,cy-u[1]),(cx+w*.52,cy-u[2]),lo[-1]]
    sh_=[lo[0],(cx-w*.52,cy+l[0]*.62+2),(cx,cy+l[1]*.60+2),(cx+w*.52,cy+l[2]*.62+2),lo[-1]]; U=[(a+(p-a)*lid,b+(q-b)*lid) for (a,b),(p,q) in zip(up,sh_)]; out=lo[0]
    if g['sh']: k,a,h=g['sh']; glow(im,X([(out[0]-6,out[1]-2)]+[(x-(4 if i<2 else 0),y-h*(.95 if i else .7)) for i,(x,y) in enumerate(up)]+[(x,y+2) for x,y in U[::-1]]),H(k),a,3)
    if g['under']: k,a=g['under']; glow(im,X([(x,y-2) for x,y in lo]+[(x,y+9) for x,y in lo[::-1]]),H(k),a,2.6)
    if g['smoke']: # смоки: растушёванная тень вокруг всего глаза и потёкший край
        k,a=g['smoke']; glow(im,X([(out[0]-12,out[1]-8),(cx-w*.5,cy-u[0]-15),(cx+6,cy-u[1]-14),(cx+w*.6,cy-u[2]-9),(cx+w+5,cy-g['n']-2),(cx+w*.5,cy+l[2]+9),(cx,cy+l[1]+10),(cx-w*.6,cy+l[0]+10)]),H(k),a,3.4)
    f=lid<.9
    if f:
        mk=Image.new('L',(N,N),0); ImageDraw.Draw(mk).polygon(P(X(cr(U))+X(cr(lo))[::-1]),fill=255); M=np.asarray(mk); im.paste(Image.new('RGB',(N,N),g['wh']),(0,0),mk)
        n=80; ix,iy=cx+2+look[0]*9*(1 if m<0 else -1),cy+g['iy']+look[1]*6; ix=ix if m<0 else 256-ix; I=iris(n,c,g,g['pup']); a,_=L(); a.alpha_composite(I,(int((ix-n/2)*Z),int((iy-n/2)*Z))); A=np.minimum(np.asarray(a)[...,3],M); a.putalpha(Image.fromarray(A)); im.alpha_composite(a)
        s=Image.new('L',(N,N),0); pen(ImageDraw.Draw(s),X([(x,y+5) for x,y in U]),12,12,170); s=s.filter(ImageFilter.GaussianBlur(Z*1.6)); sd=Image.new('RGBA',(N,N),mul(lk,.9)+(0,)); sd.putalpha(Image.fromarray(np.minimum(np.asarray(s),M))); im.alpha_composite(sd)
        if g['gl']: # блик: один квадратный сверху и маленький снизу
            a,d=L(); k=g['gl']; r=3.6*k+.6; x,y=ix+6,iy-g['i'][1]*.36; d.rectangle([(x-r)*Z,(y-r)*Z,(x+r)*Z,(y+r)*Z],fill=(255,250,252,255)); x,y=ix-7,iy+g['i'][1]*.45; r=2.1*k+.4; d.rectangle([(x-r)*Z,(y-r)*Z,(x+r)*Z,(y+r)*Z],fill=(255,244,248,225)); a.putalpha(Image.fromarray(np.minimum(np.asarray(a)[...,3],M))); im.alpha_composite(a)
        if g['wet']: a,d=L(); pen(d,X([(x,y-2.4) for x,y in lo[1:4]]),2,2.6,(255,255,255,int(210*g['wet'])),1.5); a.putalpha(Image.fromarray(np.minimum(np.asarray(a)[...,3],M))); im.alpha_composite(a)
    d=ImageDraw.Draw(im); a,b,e_=g['lw']
    if f: pen(d,X(lo),g['low']*.8,g['low'],mul(lk,1.25),g['low']*.6)
    pen(d,X(U),a,b,lk,e_); o=U[0]; s1=lambda q,a_=4,b_=1.2:pen(d,X(q),a_,b_,lk)
    if g['liner']: s1([(o[0]+10,o[1]-1),(o[0]-2,o[1]-3),(o[0]-g['liner'],o[1]-g['liner']*.72)],a+1.5,1)
    A=lambda t:(lambda q:q[int(t*(len(q)-1))])(cr(U)); y_=6*lid # ресницы к веку при закрытом глазе опускаются
    def lash(t,dx,dy,w0=3.6): x,y=A(t); s1([(x,y),(x+dx*.6,y+(dy*.45 if lid<.5 else abs(dy)*.5)),(x+dx,y+(dy if lid<.5 else abs(dy)*.9))],w0,1)
    T=g['lash']
    if T=='wing': lash(.03,-9,-3,4.5); lash(.10,-9,-8,4)
    if T=='soft': lash(.03,-6,1,3.5)
    if T=='spike': [lash(t,dx,dy,4.5) for t,dx,dy in ((.02,-10,-1),(.10,-9,-9),(.22,-5,-12))]; [s1([(cx-w+x,cy+l[0]*.7+y),(cx-w+x-3,cy+l[0]*.7+y+9)],3.6,1) for x,y in ((14,1),(26,6),(40,9))]
    if T=='glam': [lash(t,dx,dy,4.2) for t,dx,dy in ((.01,-13,-6),(.07,-12,-11),(.15,-9,-14),(.25,-5,-14))]; [s1([(cx-w+x,cy+y),(cx-w+x-4,cy+y+6)],2.6,.8) for x,y in ((16,l[0]*.75),(28,l[0]*1.1))]
    if T=='doll': [lash(t,dx,dy,3.6) for t,dx,dy in ((.03,-8,-5),(.14,-7,-11),(.30,-4,-13),(.48,-1,-13),(.66,2,-11))]; [s1([(cx+x,cy+y),(cx+x*1.12,cy+y+7)],2.8,.8) for x,y in ((-w*.5,l[0]),(-w*.24,l[1]*.93),(0,l[1]),(w*.24,l[1]*.93))]
    if T=='three': [lash(t,dx,dy,4) for t,dx,dy in ((.03,-8,-4),(.12,-8,-9),(.22,-5,-11))]
    if T=='long': [lash(t,dx,dy,3.2) for t,dx,dy in ((.01,-11,4),(.07,-11,0),(.15,-9,-4),(.24,-7,-7))]
    if T=='flat': lash(.04,-5,0,4.5); [s1([(cx+x,cy+l[1]),(cx+x,cy+l[1]+6)],2.6,1.2) for x in (-22,-11,0)]
    if T=='cat': lash(.10,-12,-10,4); s1([lo[-1],(lo[-1][0]+7,lo[-1][1]+5)],4.5,1)
    if T=='white': [lash(t,dx,dy,3.4) for t,dx,dy in ((.03,-9,-3),(.13,-8,-9),(.26,-5,-12),(.42,-2,-12))]
    if g['crease'] and f:
        for i in range(g['crease']): pen(d,X([(x,y-7-5*i) for x,y in up[1:4]]),1.2,1.8,mul(lk,1.5),1)
    if g.get('glit') and lid<.9:
        R=np.random.RandomState(3)
        for _ in range(9): x=cx-w*.7+R.rand()*w*1.3; y=cy-u[1]-6-R.rand()*10; r=.7+R.rand()*1.1; d.rectangle([(lambda q:q-r*Z)(X([(x,y)])[0][0]*Z),(y-r)*Z,X([(x,y)])[0][0]*Z+r*Z,(y+r)*Z],fill=H(g['glit']))
def mouth(d,im,t,sk,lip,full):
    k=mul(H(sk),.30); c=H(lip) if lip else k; ln=lambda q,a=1.8,b=2.8,e_=1.8,f=k:pen(d,q,a,b,f,e_); y=187
    def lips(w,h,up=0,part=0): # накрашенные губы
        d.polygon(P(cr([(128-w,y-up),(128-w*.45,y-h*.9),(128,y-h*.55),(128+w*.45,y-h*.9),(128+w,y-up),(128+w*.5,y+h*1.1),(128,y+h*1.35),(128-w*.5,y+h*1.1),(128-w,y-up)])),fill=c); ln([(128-w,y-up),(128-w*.3,y+.6),(128,y-.2),(128+w*.3,y+.6),(128+w,y-up)],1.2,1.8,1.2,mul(c,.45)); d.ellipse([125*Z,(y+h*.55)*Z,131*Z,(y+h*.55+1.5)*Z],fill=mul(c,1.45))
        if part: d.polygon(P(cr([(128-w*.45,y),(128,y+2.4),(128+w*.45,y),(128,y-1),(128-w*.45,y)])),fill=mul(c,.3))
    if t=='pout': ln([(117,188.5),(123,187),(129,188),(136,189.5)]); ln([(124,193),(131,193)],1.2,1.6,1.2,c)
    if t=='smirk': ln([(115,188),(126,189),(136,186.5),(144,181)],1.6,3,2)
    if t=='frown': ln([(114,190.5),(121,187.5),(128,186.6),(135,187.5),(142,190.8)],2,2.8,2)
    if t=='grin': d.polygon(P(cr([(112,183),(128,186),(144,183),(137,193.5),(128,195.5),(119,193.5),(112,183)])),fill=mul(c,.45)); d.polygon(P([(115,184.5),(128,186.6),(141,184.5),(138,188),(128,189.4),(118,188)]),fill=(255,250,250)); ln([(111,182.5),(128,185.6),(145,182.5)],1.6,2.4)
    if t=='smile': ln([(111,183.5),(119,188),(128,189.6),(137,188),(145,183.5)])
    if t=='soft': ln([(119,186.5),(125,188.4),(131,188.2),(137,185.6)],1.6,2.4); ln([(125,193),(131,193)],1,1.4,1,c)
    if t=='tiny': ln([(123,186.5),(128,188),(133,186.5)],1.8,2.4)
    if t=='gloss': lips(13,4.6,2.6)
    if t=='line': (lips(11,3.6,0) if full else ln([(116,187.5),(128,187.2),(140,187.5)],2,2.6,2))
    if t=='part': (lips(9.5,4.2,0,1) if full else (d.polygon(P(cr([(121,186),(128,185),(135,186),(128,190.5),(121,186)])),fill=mul(c,.45)),ln([(120,186),(128,185),(136,186)],1.2,2)))
    if t=='o': d.polygon(P(cr([(123,187),(128,183.5),(133,187),(132,192),(128,194),(124,192),(123,187)])),fill=mul(c,.5)); d.polygon(P(cr([(125,191.5),(128,190.4),(131,191.5),(128,193.6),(125,191.5)])),fill=mul(c,1.2))
    if t=='cat': ln([(113,185),(117,189),(123,189.4),(128,186),(133,189.4),(139,189),(143,185)],1.8,2.4)
    if t=='lipsdown': lips(11,4.2,-1.6)
    if t=='lipssmile': lips(14,5.2,2.8)
    if t=='lipsstern': lips(12.5,3.6,-.6)
    if t=='fang': ln([(112,183),(120,188),(128,189.4),(137,187.6),(144,183)]); d.polygon(P([(135,187.6),(140,185.8),(138,192)]),fill=(255,252,252))
    if t=='wide': d.polygon(P(cr([(111,183),(128,187),(145,183),(136,193),(128,195),(120,193),(111,183)])),fill=mul(c,.5)); d.polygon(P(cr([(121,192.4),(128,190.5),(135,192.4),(128,194.6),(121,192.4)])),fill=mul(c,1.25)); ln([(110,182.5),(119,186),(128,187),(137,186),(146,182.5)],1.8,2.4,1.8,c if full else k)
    if t=='halfsmile': d.polygon(P(cr([(118,187),(128,186),(139,185),(133,190.4),(126,191),(118,187)])),fill=mul(c,.42)); ln([(114,187.5),(122,186.4),(128,186.8),(135,185.8),(145,181.5)],1.6,2.5,1.8); ln([(121,194.5),(128,195.4),(135,193.8)],1.2,2.4,1.2,c)
    if t=='sadsmile': lips(10.5,3.8,1.4)
    if t=='serene': ln([(114,185.4),(121,187.8),(128,188.4),(135,187.8),(142,185.4)],1.3,2.4,1.3,mul(c,.55))
def face(n,lid=0,look=(0,0)):
    c=C[n]; sk=H(c['sk']); dark=sum(sk)<460; im=Image.new('RGB',(S,S),sk); m=Image.new('L',(S,S),0); d=ImageDraw.Draw(m); k=.6 if dark else .85; b=c.get('blush','soft')
    if b=='soft': [d.polygon(q,fill=int(95*k)) for q in ([(24,150),(92,150),(86,172),(52,178),(28,168)],[(232,150),(172,150),(176,172),(206,178),(230,168)])]
    if b=='round': [d.ellipse([x-22,148,x+22,176],fill=int(150*k)) for x in (50,206)]
    if b=='high': [d.polygon(q,fill=int(140*k)) for q in ([(14,138),(40,148),(84,160),(60,172),(22,160)],[(242,138),(216,148),(172,160),(196,172),(234,160)])]
    if b=='nose': d.polygon([(40,150),(128,154),(216,150),(210,172),(128,170),(46,172)],fill=int(95*k))
    d.polygon([(60,214),(196,214),(160,252),(96,252)],fill=62); im.paste((150,60,52) if dark else (238,122,132),(0,0),m.filter(ImageFilter.GaussianBlur(5))); im=im.resize((N,N),Image.BICUBIC).convert('RGBA'); d=ImageDraw.Draw(im); ln=mul(sk,.42)
    def nose(t):
        if t=='hook': pen(d,[(131,157),(127,164),(130,167)],2.2,2.2,ln)
        if t=='dot': pen(d,[(127,164.5),(130,165.6)],2.4,2.4,ln)
        if t=='line': pen(d,[(129,150),(126.4,163),(130,166)],1.4,2.4,ln)
        if t=='wide': pen(d,[(120,166),(128,169),(136,166)],2,2.6,ln,2); pen(d,[(127,148),(125.6,157)],1.2,1.8,mul(sk,.72))
        if t=='straight': pen(d,[(124,120),(123.4,140),(122,158)],1,1.6,mul(sk,.80)); pen(d,[(122,159),(121,165),(128,168),(133,166)],1.6,2.2,ln)
    nose(c['nose']); [d.ellipse([(x-1.7)*Z,(y-1.7)*Z,(x+1.7)*Z,(y+1.7)*Z],fill=mul(sk,.34)) for x,y in c.get('mole',())]
    if 'freckles' in c: [d.ellipse([(x-1.5)*Z,(y-1.5)*Z,(x+1.5)*Z,(y+1.5)*Z],fill=H(c['freckles'])) for x,y in ((56,156),(66,161),(76,156),(48,162),(86,162),(96,157),(200,156),(190,161),(180,156),(208,162),(170,162),(160,157),(122,152),(134,153))]
    if 'stubble' in c: # щетина и эспаньолка Баракиэля
        R=np.random.RandomState(5); q=H(c['stubble']); glow(im,[(112,200),(144,200),(140,214),(128,220),(116,214)],q,.28,2.4); d=ImageDraw.Draw(im)
        for _ in range(46): x=128+R.normal()*9; y=207+R.normal()*4.6; pen(d,[(x,y),(x+(x-128)*.05,y+4.2)],1.2,.6,q)
        for s in (-1,1):
            for i in range(7): x=128+s*(5+i*2.6); pen(d,[(x,178+i*.35),(x+s*2,181+i*.5)],1.1,.5,q)
    if 'cracks' in c: [pen(d,q,2,1,H(c['cracks'])) for q in ([(200,152),(196,162),(203,170),(198,180),(204,190)],[(203,170),(212,174)],[(196,162),(188,166)],[(44,60),(50,70),(46,80)])] # трещины: тело на пределе сил
    mouth(d,im,c['m'],sk,c.get('lip'),c.get('lips'))
    if 'pierce' in c: [d.ellipse([(x-2)*Z,(y-2)*Z,(x+2)*Z,(y+2)*Z],fill=(206,206,216)) for x,y in ((118,195),(138,195))]
    if c.get('band'):
        q=P; d.polygon(q([(-4,90),(60,94),(128,96),(196,94),(260,90),(260,150),(196,144),(128,142),(60,144),(-4,150)]),fill=(214,208,214))
        for a,b_ in (((-4,104),(128,110)),((260,128),(128,122)),((-4,134),(110,130)),((260,112),(150,114))): pen(d,[a,((a[0]+b_[0])/2,(a[1]+b_[1])/2+2),b_],1,2,(168,158,172),1)
        pen(d,[(-4,150),(60,144),(128,142),(196,144),(260,150)],2.6,2.6,(74,62,80)); pen(d,[(-4,90),(60,94),(128,96),(196,94),(260,90)],2.6,2.6,(74,62,80))
        for cx in (66,190):
            pen(d,[(cx-29,120),(cx-12,109),(cx+12,109),(cx+29,120)],2.4,2.8,(52,40,60),2.2); pen(d,[(cx-29,120),(cx-10,132),(cx+10,132),(cx+29,120)],2,2.2,(52,40,60),2)
            for rr,w in ((9.5,2.2),(3.4,2)): pen(d,[(cx+rr*np.cos(t),120.5+rr*np.sin(t)) for t in np.linspace(0,6.283,13)],w,w,(52,40,60))
            for dx in (-16,0,16): pen(d,[(cx+dx,108-(abs(dx)<2)*1),(cx+dx*1.25,101)],2,1.2,(52,40,60))
    else:
        for m in (-1,1):
            r=c.get('R',{}) if m>0 else {}; eye(im,dict(c['e']),H(r.get('eye',c['eye'])),m,1 if c.get('closed') else lid,look)
    d=ImageDraw.Draw(im)
    if 'warpaint' in c: [pen(d,[(x,150),(x+s*3,166)],3.4,2,H(c['warpaint'])) for s in (-1,1) for x in (128+s*78,128+s*68)] # золотые черты воительницы
    if 'dots' in c: [d.ellipse([(x-r)*Z,(y-r)*Z,(x+r)*Z,(y+r)*Z],fill=H(c['dots'])) for s in (-1,1) for x,y,r in ((128+s*96,142,2.2),(128+s*86,149,1.9),(128+s*75,154,1.6))]
    if 'pearls' in c: [d.ellipse([(x-2)*Z,(y-2)*Z,(x+2)*Z,(y+2)*Z],fill=H(c['pearls'])) for s in (-1,1) for x,y in ((128+s*92,146),(128+s*80,153),(128+s*67,157),(128+s*54,158))]
    if 'sparkle' in c: [pf.star4(d,x,y,r,H(c['sparkle'])) for x,y,r in ((40,154,4),(54,160,3),(214,152,4),(204,161,2.6))]
    if 'stars' in c: [pf.star4(d,x,y,r,H(c['stars'])) for x,y,r in ((30,146,4.5),(228,148,3.4))]
    if 'leaf' in c: pen(d,[(210,146),(218,152),(222,162)],1,4,H(c['leaf']),1)
    if 'tearline' in c: pen(d,[(62,139),(61,150),(63,160)],4,1.6,(34,24,36)); pen(d,[(192,139),(193,148)],3.4,1.2,(34,24,36))
    if 'brow' in c: k,q,(a,b_,e_)=c['brow']; [pen(d,[((x if s<0 else 256-x),y+lid*3) for x,y in q],a,b_,H(k),e_) for s in (-1,1)]
    return im
LID=dict(open=0,half=.5,shut=1)
def job(a): n,k,D=a; face(n,LID[k]).convert('RGB').resize((512,512),Image.LANCZOS).save(f'{D}/{n}_{k}.webp',quality=86)
if __name__=='__main__':
    D=sys.argv[1]; L_=sys.argv[2:] or list(C); Pool(4).map(job,[(n,k,D) for n in L_ for k in LID if k=='open' or not (C[n].get('band') or C[n].get('closed'))],chunksize=1)

# Вариант 1: пиксельная Нона, холст 168x184, всё рисуется в родном разрешении
import numpy as np, math, random
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, binary_dilation as dil
W,H=168,210; C=84; SS=6; R=random.Random(3)
cv=np.zeros((H,W,4),np.uint8)
hx=lambda s:[tuple(int(c[i:i+2],16) for i in (0,2,4)) for c in s.split()]
HAIR=hx('1a1020 2a1b33 3f2b49 62486a 9a7f9c'); RUST=hx('3c1a30 64293a 8f4140 b9614a dd8f63'); BL=hx('4a2236 7a3a44 a85a52 cf8468 eeb088'); PEACH=hx('8a5266 c08478 eab498 ffdcbc fff2dc')
DARK=hx('24122a 46263a 6a3e46 8c5856 ac7466'); LEA=hx('180f20 291a2c 3f2a3c 5f4450 947070'); SKIN=hx('a8647a d8968e f4c6b0 ffe2cc fff2e2'); WING=hx('6c6294 9c92c0 c9c2e0 ece8f4 ffffff'); GOLD=hx('7a4430 c0803c f0c060 fff0b0 ffffff'); OUT=(30,14,36)
def sm(p,n=10,cl=True):
    p=[np.array(q,float) for q in p]; q=[p[-1]]+p+[p[0],p[1]] if cl else [2*p[0]-p[1]]+p+[2*p[-1]-p[-2]]; o=[]
    for i in range(1,len(q)-2):
        a,b,c,d=q[i-1:i+3]
        for t in np.linspace(0,1,n,endpoint=False): o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return o+([] if cl else [tuple(p[-1])])
def mask(p,smooth=True):
    im=Image.new('L',(W*SS,H*SS),0); ImageDraw.Draw(im).polygon([(x*SS,y*SS) for x,y in (sm(p) if smooth else p)],fill=255); return np.asarray(im.resize((W,H),Image.BOX))>120
def lock(pts,w): # прядь с остриём; w — ширины по длине
    c=sm(pts,12,False); n=len(c); L=[];Q=[]
    for i,p in enumerate(c):
        a,b=c[max(i-1,0)],c[min(i+1,n-1)]; d=np.array(b)-a; d/=np.hypot(*d)+1e-6; k=np.interp(i/(n-1),np.linspace(0,1,len(w)),w)/2; L.append((p[0]-d[1]*k,p[1]+d[0]*k)); Q.append((p[0]+d[1]*k,p[1]-d[0]*k))
    return mask(L+Q[::-1],False)
def put(m,ramp,base=2.1,gain=1.7,soft=1.3,outline=True,bias=None,light=(-.55,-.83),oc=None):
    h=gf(np.sqrt(edt(np.pad(m,2))),soft)[2:-2,2:-2]; gy,gx=np.gradient(h); v=base+gain*2.2*(gx*-light[0]*-1+gy*-light[1]*-1)*-1
    v=base+gain*2.2*(-(gx*-light[0]+gy*-light[1])*-1)
    if bias is not None: v=v+bias
    yy,xx=np.mgrid[:H,:W]; v=v+np.where((xx+yy)%2==0,.07,-.07); k=np.clip(np.round(v),0,len(ramp)-1).astype(int); col=np.array(ramp)[k]
    if outline: 
        o=dil(m)&~m; cv[o]=(*(oc or ramp[0]),255)
    cv[m,:3]=col[m]; cv[m,3]=255; return m
def line(p,c,clip=None,smooth=True):
    im=Image.new('L',(W,H),0); ImageDraw.Draw(im).line([(round(x),round(y)) for x,y in (sm(p,8,False) if smooth else p)],fill=255); m=np.asarray(im)>0
    if clip is not None: m=m&clip
    cv[m]=(*c,255)
def px(x,y,c): cv[y,x]=(*c,255)
mir=lambda p,s:[(C+s*(x-C),y) for x,y in p]
Y,X=np.mgrid[:H,:W]
# ——— крылья ———
for s in (-1,1):
    arm=sm(mir([(88,88),(104,72),(122,57),(137,56),(147,70)],s),10,False)
    arm=[(x,y-(5 if s>0 else 0)) for x,y in arm]
    def row(n,a,b,l0,l1,w,an0,an1,sh):
        for i in range(n):
            u=i/(n-1); x,y=arm[int((a+(b-a)*u)*(len(arm)-1))]; an=an0+(an1-an0)*u; L=l0+(l1-l0)*u; d=(s*math.sin(an),math.cos(an)); put(lock([(x,y),(x+d[0]*L*.5+s*2,y+d[1]*L*.5),(x+d[0]*L,y+d[1]*L)],[w*.7,w,w,w*.85,.6]),WING,base=sh,gain=.9,bias=-1.1*np.clip((Y-y)/L-.35,0,1),oc=WING[0])
    row(8,.35,1,50,66,9,-.05,.2,2.3); row(9,.12,1,32,40,8,-.15,.3,2.8); row(10,.05,1,17,22,7,-.2,.5,3.3)
    put(lock(mir([(88,88),(104,73),(122,59),(137,58),(147,72)],s),[4,8,9,8,5]),WING,base=3.5,gain=.8,oc=WING[1])
# ——— задние волосы ———
put(mask([(58,40),(84,20),(110,40),(114,74),(118,104),(108,116),(98,106),(84,112),(70,106),(60,117),(50,104),(54,74)]),HAIR,base=.9,gain=.8)
for p,w in [([(61,40),(55,66),(58,90),(49,112),(53,126)],12),([(67,60),(63,92),(67,108),(60,122)],10),([(107,40),(113,66),(110,90),(119,112),(114,126)],12),([(101,60),(105,92),(101,108),(108,121)],10)]: put(lock(p,[w*.7,w,w*.9,w*.8,w*.5,.6]),HAIR,base=1.3,gain=1.3)
# петля-хвост
for p,w in [([(64,30),(50,24),(42,38),(44,58),(33,78),(36,98),(28,110)],8),([(64,32),(53,30),(47,44),(49,62),(39,82),(43,96),(38,106)],6)]: put(lock(p,[w*.8,w,w,w*.9,w*.7,.6]),HAIR,base=1.7,gain=1.5)
# ——— ноги ———
for s in (-1,1):
    put(mask(mir([(86.5,136),(98.5,136),(97.5,152),(96.5,161),(96.5,170),(89.5,170),(89,161),(87.5,152)],s)),SKIN,base=1.9-.4*(s>0),gain=1.2); line(mir([(91,160),(94,160)],s),SKIN[0],None,False); px(C+s*8,157,SKIN[3])
    put(mask(mir([(88.5,166),(97.5,166),(97.5,172),(89,172)],s),False),PEACH,base=2.2,gain=.8)
    b=put(mask(mir([(88,171),(98.5,171),(98.5,180),(96.5,189),(97.5,196),(101,201),(103.5,203.5),(103,206),(89,206),(88.5,196),(89.5,189),(88,180)],s),False),LEA,base=1.9,gain=1.9)
    put(mask(mir([(87,169),(99.5,169),(99,173),(87.5,173)],s),False),RUST,base=2.4,gain=.8)
    for k in range(4): yy=177+5*k; line(mir([(91,yy+1),(95,yy)],s),PEACH[1],b,False)
    line(mir([(89,206),(103,206)],s),LEA[0],None,False)
# ——— юбка ———
u=[(62,112),(106,112),(122,140),(124,146),(114,150),(104,147),(94,151),(84,148),(74,151),(64,147),(54,150),(44,146),(46,140)]
put(mask(u),DARK,base=.9,gain=.8)
ph=lambda x,y:(x-C)/np.maximum(8,12+(y-104)*.8)
t=ph(X,Y); fold=.95*np.sin(t*9.5+.5)-.45*np.clip(t*1.2,-1,1)
sk=put(mask([(70,104),(98,104),(108,116),(120,129),(129,138),(119,143.5),(107,141),(96,146),(84,142.5),(72,146),(61,141),(53,145),(46,141),(52,130),(60,116)]),RUST,base=2.0,gain=.9,bias=fold)
d=edt(sk); low=sk&(Y>130); e=low&~np.roll(sk,-4,0); cv[e,:3]=np.array(PEACH)[np.clip(np.round(2.3+fold*.8),0,4).astype(int)][e]; e2=low&~np.roll(sk,-5,0)&~e; cv[e2,:3]=RUST[0]
for x in range(44,125): # зубчики кружева
    ys=np.where(sk[:,x])[0]
    if len(ys) and x%4<2 and ys.max()<H-1: px(x,int(ys.max())+1,PEACH[2])
# баска
for s in (-1,1):
    for p in ([(86,104),(95,105),(97,120),(90,113)],[(94,104),(102,107),(110,121),(100,117)]): put(mask(mir(p,s),False),LEA,base=1.9-.4*(s>0),gain=1.8)
# ——— торс ———
fr=.7*np.sin((X-C)*.95)
put(mask([(73,76),(84,74),(95,76),(97,84),(95,92),(73,92),(71,84)]),BL,base=2.4,gain=1.5,bias=.55*fr)
c=put(mask([(72,90),(77,92),(84,94),(91,92),(96,90),(95,98),(98,107),(84,109),(70,107),(73,98)],False),LEA,base=1.9,gain=1.7)
pn=mask([(80,92),(88,92),(86.5,108),(81.5,108)],False); cv[pn,:3]=BL[2]
for k in range(4):
    y=94+k*4
    for q in range(4): px(81+q,y+q//2+0,PEACH[3]); px(87-q,y+q//2,PEACH[3])
for s in (-1,1):
    for y in (95,99,103): px(C+s*8+(s<0),y,GOLD[2])
# плечи, пышные рукава
for s in (-1,1):
    put(mask(mir([(89,73),(97,74),(102,80),(98,84),(91,82)],s)),SKIN,base=2.5-.4*(s>0),gain=1.1)
    put(mask(mir([(98,82),(109,80),(115,87),(112,96),(103,97),(97,90)],s)),BL,base=2.3-.5*(s>0),gain=1.9,bias=.5*np.sin((X-C)*1.2+Y*.3))
    f=put(mask(mir([(95,80),(99,77),(105,77),(111,79),(116,84),(112,86),(107,84),(102,87),(98,84)],s)),PEACH,base=2.7-.5*(s>0),gain=1.3)
    sl=put(lock(mir([(108,94),(112,104),(112.5,110),(109,113),(98,113),(88,111)],s),[8,9,9.5,9.5,7.5,5.5]),DARK,base=2.1-.5*(s>0),gain=1.7); line(mir([(108,102),(104,108),(97,109)],s),DARK[1],sl)
    put(mask(mir([(87,107),(91,106.5),(92,111),(91,115.5),(87,114)],s)),PEACH,base=2.8,gain=1)
# часы в ладонях
g=mask([(80.5,101),(87.5,101),(87.5,119),(80.5,119)],False); put(g,GOLD,base=2.4,gain=1)
for a,b,y in [(81,87,101),(80,88,102),(80,88,117),(81,87,118)]: line([(a,y),(b,y)],GOLD[1],None,False)
for y,w in [(104,2),(105,2),(106,1),(114,1),(115,2),(116,2)]:
    for x in range(84-w,84+w+1): px(x,y,GOLD[3])
for s in (-1,1):
    h=put(mask(mir([(83.5,107),(88,107.5),(89,111),(87.5,114),(83.5,113.5)],s)),SKIN,base=2.8-.5*(s>0),gain=.8)
for y in (109,111): line([(81,y),(83,y)],SKIN[1],None,False); line([(85,y),(87,y)],SKIN[1],None,False)
line([(84,108),(84,113)],SKIN[0],None,False)
# шея, воротник, жабо
put(mask([(80.5,66),(87.5,66),(87.5,75),(80.5,75)],False),SKIN,base=1.0,gain=.5,outline=False)
put(mask([(77,75),(80,72),(84,74),(88,72),(91,75),(88,78),(84,77),(80,78)]),PEACH,base=2.6,gain=1.2)
put(mask([(82,77),(86,77),(89,85),(86.5,88),(84,86.5),(81.5,88),(79,85)]),PEACH,base=2.5,gain=1.5,bias=.6*np.sin((X-C)*1.5));  pass
# ——— голова ———
fc=put(mask([(62,44),(66,32),(84,27),(102,32),(106,44),(104,56),(97,65),(88,70.5),(84,71.3),(80,70.5),(71,65),(64,56)]),SKIN,base=3.1,gain=.55,soft=2,bias=-.9*(Y<47)-.5*(X>99))
def eye(x0,s,c): # 11 в ширину, тяжёлое веко, взгляд в сторону
    ol=(26,10,30); rows=['.llllllll..','KKKKKKKKKK.','.KKKKKKKKKK','..WDDPPDD.K','..WCGPPCC..','..WCCPPCC..','..WcCCCCc..','...cHHHc...','....lll....']
    M={'K':ol,'W':(244,238,246),'D':c[0],'C':c[1],'P':(28,8,30),'c':c[2],'H':c[3],'l':SKIN[1],'G':(255,255,255)}
    for j,r in enumerate(rows):
        if s<0 and j in(0,1,2,3): r=(r[::-1] if j<3 else 'K.WDDPPDD..')
        for i,ch in enumerate(r):
            if ch in M: px(x0+i,48+j,M[ch])
eye(67,-1,hx('7a1226 b02a34 e0564c ffa886')); eye(91,1,hx('1c3c86 3a7cd0 74bcf2 c8f0ff'))
for a in (68,70,72,96,98,100): px(a,60,(246,172,160)); px(a+1,61,(246,172,160))
px(84,60,SKIN[1]); px(85,60,SKIN[1])
for x in (82,83,84,85): px(x,65,(176,84,98))
px(81,66,SKIN[1]); px(86,66,SKIN[1])
# шапка волос и чёлка
cap=put(mask([(57.5,50),(57.5,38),(63,27),(72,20),(84,17.5),(96,20),(105,27),(110.5,38),(110.5,50),(104,44),(100,36),(84,33),(68,36),(64,44)]),HAIR,base=1.9,gain=1.5,soft=2)
T=[(62,61,9),(107,62,9),(70,50,10),(102,51,9),(78,51,8),(95,48,10),(86,58,6.5)]
for x,y,w in T: 
    rx=88+(x-88)*.16; put(lock([(rx,23),(x*.8+rx*.2-(1 if x<84 else -1),29),(x,42),(x+(1.5 if x<84 else -2),y)],[w*.2,w*.85,w,w*.75,.5]),HAIR,base=2.0,gain=1.25,oc=HAIR[1])
# блик-«венец» ломаной полосой
for x in range(63,106):
    y=int(30+((x-84)/21)**2*6+1.6*math.sin(x*1.3)); L=1+int(1.4*abs(math.sin(x*.9)))
    for k in range(L):
        if cv[y+k,x,3]: px(x,y+k,HAIR[4] if x<86 and k==0 else HAIR[3])
# боковые локоны на грудь
for s in (-1,1):
    b=2.0-.35*(s>0)
    put(lock(mir([(105,42),(106,56),(100,69),(101,79),(96,86),(93,83)],s),[6.5,7,6,4.5,3.5,.6]),HAIR,base=b,gain=1.5); put(lock(mir([(108,46),(110,56),(107,66),(109,76)],s),[5,6,5,.6]),HAIR,base=b-.2,gain=1.5)
# крылышки у ушей
for s in (-1,1):
    for an,L,w in ((.72,17,6),(.5,23,6.5),(.28,28,6.5),(.05,25,6)):
        o=(C+s*25,47); d=(s*math.sin(an),math.cos(an)); put(lock([o,(o[0]+d[0]*L*.5+s*1.5,o[1]+d[1]*L*.5),(o[0]+d[0]*L,o[1]+d[1]*L)],[w*.3,w,w*.9,.8]),WING,base=3.0-.4*(s>0),gain=1.1)
    put(lock(mir([(106,47),(111,46),(116,51),(119,57)],s),[4,6.5,5,.8]),WING,base=3.3,gain=1)
# ахоге и нимб
pass
for i in range(300):
    a=i/300*2*math.pi; x=84+35*math.cos(a); y=24+6.5*math.sin(a)+.13*(x-84); xi,yi=round(x),round(y)
    if math.sin(a)<0 and cv[yi,xi,3] and abs(x-84)<25: continue
    px(xi,yi,(255,244,214) if math.sin(a)>-.3 else (214,196,232))
for dx,dy in [(0,0),(1,0),(-1,0),(0,1),(0,-1),(2,0),(-2,0),(0,2),(0,-2),(0,3),(0,-3)]: px(114+dx,30+dy,(255,255,255) if abs(dx)+abs(dy)<2 else (255,226,150))
# сливовая тень справа-снизу, как на втором референсе
a=cv[...,:3].astype(float); sh=np.clip((X-C)/46,0,1)*.28+np.clip((Y-130)/90,0,1)*.16; sh=np.round(sh*5)/5; face=(Y<72)&(np.abs(X-C)<20); sh[face]*=.3; cv[...,:3]=np.clip(a*(1-sh[...,None]*np.array([.72,.85,.35])),0,255)
# тёплый закатный кант слева
a=cv[...,3]>0; e=a&~np.roll(a,3,1)&np.roll(a,1,1)&(X<C)&(cv[...,:3].mean(-1)<130); cv[e,:3]=(cv[e,:3]*.45+np.array([247,181,154])*.55).astype(np.uint8)
# внешний контур
al=cv[...,3]>0; o=dil(al)&~al; ha=(Y<32)&((X<56)|(X>110)|(Y<16)); o&=~ha; cv[o]=(*OUT,255)
Image.fromarray(cv).save('pixel.png')
if __name__=='__main__':
    print('пустые края', cv[:,0,3].any(), cv[:,-1,3].any()); im=Image.fromarray(cv).resize((W*6,H*6),0); b=Image.new('RGB',im.size,(150,160,196)); b.paste(im,(0,0),im); b.save('pixel_v.png')

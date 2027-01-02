# Заплаканная Нона для выпускного: лицо то же, веки тяжелее, покраснение, слёзы. python3 pface_sad.py папка
import sys,numpy as np,pface as pf
from PIL import Image,ImageDraw,ImageFilter
D=sys.argv[1]; Z=pf.Z
def sad(look,lid,tear=1):
    im=pf.skin(); N=pf.N; d=ImageDraw.Draw(im); c=pf.SK; mk=Image.new('L',(N,N),0); ImageDraw.Draw(mk).rectangle([108*Z,181*Z,148*Z,194*Z],fill=255); im.paste(Image.new('RGB',(N,N),c),(0,0),mk.filter(ImageFilter.GaussianBlur(Z*1.2))) # закрыть старый рот
    g=Image.new('L',(N,N),0); q=ImageDraw.Draw(g)
    for s in (0,1): X=lambda x:(x if not s else 256-x)*Z; q.polygon([(X(18),118*Z),(X(50),144*Z),(X(96),136*Z),(X(112),112*Z),(X(104),148*Z),(X(56),158*Z),(X(16),138*Z)],fill=58)
    q.polygon([(121*Z,152*Z),(137*Z,152*Z),(138*Z,172*Z),(120*Z,172*Z)],fill=46); im.paste(Image.new('RGB',(N,N),(236,112,134)),(0,0),g.filter(ImageFilter.GaussianBlur(Z*4))); d=ImageDraw.Draw(im)
    pf.pen(d,[(131,157),(127,164),(130,167)],2.4,2.4,(90,14,54)); pf.pen(d,[(117,189.6),(122,187.6),(128,186.9),(134,187.9),(139,190.2)],1.7,2.7,(50,6,40),1.7); pf.pen(d,[(124,193.4),(131,193.4)],1,1.5,(190,110,140),1)
    for m in (-1,1):
        for a in pf.eye_layers(m,look,lid,1).values(): im.alpha_composite(a)
        if not tear: continue
        X=(lambda x:x) if m<0 else (lambda x:256-x); a,da=pf.layer(); low=[p for p in pf.cr(pf.LOW) if 26<p[0]<104]
        for i,(x,y) in enumerate(low): t=i/len(low); r=(1.5+2.2*np.sin(np.pi*t)**.7)*(1 if lid<.9 else .8); da.ellipse([(X(x)-r)*Z,(y-3.2-r*.8)*Z,(X(x)+r)*Z,(y-3.2+r*.8)*Z],fill=(236,246,255,190)) # влага вдоль нижнего века
        tx,ty=(33,135) if m<0 else (41,139); ln=26 if m<0 else 11; q=[(tx,ty),(tx-1.4,ty+ln*.5),(tx-.4,ty+ln)]; pf.pen(da,[(X(x),y) for x,y in q],2.2,3.4,(205,226,250,150),4.4); x,y=q[-1]; da.ellipse([(X(x)-3.6)*Z,(y-3)*Z,(X(x)+3.6)*Z,(y+4.6)*Z],fill=(222,238,255,225)); da.ellipse([(X(x)-1.9)*Z,(y-1.4)*Z,(X(x)-.1)*Z,(y+1)*Z],fill=(255,255,255,255))
        im.alpha_composite(a)
    return im.convert('RGB').resize((1024,1024),Image.LANCZOS)
for n,l,k in (('open',(0,.30),.0),('half',(0,.4),.5),('shut',(0,0),1),('left',(-.7,.3),.03),('right',(.7,.3),.03),('down',(0,.9),.24),('wide',(0,0),-.25)): sad(l,k).save(f'{D}/pupil_{n}.webp',quality=86)

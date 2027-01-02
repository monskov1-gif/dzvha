# лицо «Принцессы» для Ноны: сонные прищуренные глаза, взгляд вбок, зубчатая тонкая линия
from PIL import Image, ImageDraw, ImageFilter
S=256; im=Image.new('RGB',(S,S),(226,186,208)); g=Image.new('RGB',(S,S),(240,128,150)); m=Image.new('L',(S,S),0); d=ImageDraw.Draw(m)
d.polygon([(24,150),(92,150),(86,172),(52,178),(28,168)],fill=115); d.polygon([(232,150),(172,150),(176,172),(206,178),(230,168)],fill=85); d.polygon([(124,160),(138,160),(136,180),(126,180)],fill=80); d.polygon([(60,214),(196,214),(160,252),(96,252)],fill=90); im.paste(g,(0,0),m.filter(ImageFilter.GaussianBlur(5)))
d=ImageDraw.Draw(im); K=(20,8,38); WH=(240,232,255)
Z=4; im=im.resize((S*Z,S*Z),Image.BICUBIC); d=ImageDraw.Draw(im); C=lambda q:[(x*Z,y*Z) for x,y in q]
def cr(pts,n=14): # плавная кривая через точки
    q=[pts[0]]+pts+[pts[-1]]; o=[]
    for a,b,c,e in zip(q,q[1:],q[2:],q[3:]):
        for i in range(n): t=i/n; o.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-e[k])*t*t+(3*b[k]-a[k]-3*c[k]+e[k])*t**3) for k in (0,1)))
    return o+[pts[-1]]
def pen(pts,w0,w1,c=K,w2=None): # линия с живой толщиной
    q=cr(pts); n=len(q)-1
    for i,(x,y) in enumerate(q): t=i/n; w=(w0+(w1-w0)*t if w2 is None else (w0+(w1-w0)*t*2 if t<.5 else w1+(w2-w1)*(t*2-1)))/2; d.ellipse([(x-w)*Z,(y-w)*Z,(x+w)*Z,(y+w)*Z],fill=c)
    if 1: d.line(C(q),fill=c,width=max(1,int(min(w0,w1,w2 or w1)*Z)),joint='curve')
def eye(m,c0,c1,gl,dx):
    X=(lambda q:[(x,y) for x,y in q]) if m<0 else (lambda q:[(256-x,y) for x,y in q]); I=lambda q:[(x+dx,y) for x,y in X(q)]; P_=lambda q,c:d.polygon(C(q),fill=c)
    low=[(18,119),(34,131),(53,142),(74,142.5),(94,131),(106,118),(115,107)]
    P_(X([(18,118),(50,104),(92,104),(116,107)])+X(cr(low)[::-1]),WH)
    P_(I([(40,106),(54,103),(92,104),(89,126),(80,139),(56,141),(44,130)]),K); P_(I([(47,128),(86,126),(79,138),(72,141),(58,141),(51,136)]),c0); P_(I([(53,134),(80,133),(74,140),(60,141)]),c1)
    pen(X(low),5.2,5.0,K,3.0) # нижняя линия: от внешнего угла до внутреннего, без разрыва
    for a,b in (((27,126),(15,135)),((35,133),(24,144)),((45,139),(37,151))): pen(X([a,((a[0]+b[0])/2-1,(a[1]+b[1])/2),b]),4.4,2.0)
    pen(X([(12,122),(28,111),(50,104),(84,103),(119,106)]),6.5,7.5,K,4.0); pen(X([(17,119),(9,126),(3,134)]),5,1.5); pen(X([(24,118),(13,129)]),4,2)
    for (x,y),w in (((I([(78,113)])[0]),3.2),): d.rectangle(sum([[a*Z,b*Z] for a,b in ((x-w,y-w),(x+w,y+w))],[]),fill=(250,232,242))
    x,y=I([(60,142)])[0]; d.rectangle([(x-6)*Z,(y-6)*Z,(x+6)*Z,(y+6)*Z],fill=K); d.rectangle([(x-4)*Z,(y-4)*Z,(x+4)*Z,(y+4)*Z],fill=gl)
eye(-1,(214,34,56),(255,112,112),(255,240,244),0); eye(1,(44,110,222),(140,206,255),(236,248,255),0)
pen([(131,157),(127,164),(130,167)],2.4,2.4,(90,14,54)); pen([(110,188),(115,185),(120,188),(126,185),(132,188),(138,185),(144,189)],2.2,2.6,(50,6,40),2.2)
im.save('face_p.png')
n=64; l=Image.new('RGBA',(n,n),(255,255,255,0)); d=ImageDraw.Draw(l); d.rectangle([0,0,n,12],fill=(255,)*4)
import random; random.seed(2)
for _ in range(70): x,y=random.randrange(n),random.randrange(8,46); d.line([(x,y),(x+random.randint(-9,9),y+random.randint(-4,7))],fill=(255,)*4,width=3)
for k in range(4): d.arc([k*16,34,k*16+16,62],0,180,fill=(255,)*4,width=4); d.ellipse([k*16+5,42,k*16+11,48],fill=(255,)*4)
l.save('lace.png')

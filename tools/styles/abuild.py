exec(open('kit.py').read())
# ——— тело ———
fold=lambda n,a,k=.0: (lambda t:0)
drape=M('drape','#3c2a2c',.85,.1); knit=M('knit','#cdb0a4',.9,.1); band=M('band','#5e4247',.85,.1); stock=M('stock','#5a3c36',.8,.1); white=M('white','#e6dcd8',.85,.05); shoeM=M('shoeM','#cfc5d6',.6,.06); soleM=M('soleM','#ebe4ee',.7,.03)
exec(open('fit.py').read())
v=[];f=[];G=N(16,4)
for i in range(G+1):
    z=.96+.229*i/G; w=.013+.022*(i/G)**1.5
    for j in range(5): v.append(front(-w+2*w*j/4,z,.0035))
for i in range(G):
    for j in range(4): a=i*5+j; f.append((a,a+1,a+6,a+5))
mesh('panel',v,f,rustL)
for s in (-1,1): tube('edge',[front(s*(.0145+.022*t**1.5),.96+.229*t,.005) for t in (0,.25,.5,.75,1)],[.004,.004],gold if 0 else corset,seg=8)
for i in range(6):
    z=.975+i*.034; w=.016+.018*(i/5)
    if not PAPER or i%2==0:
        for s in (-1,1): tube('lace',[front(-s*w,z,.006),front(0,z+.017,.009),front(s*w,z+.033 if z+.033<1.19 else 1.19,.006)],[.0024,.0024],peach,seg=6,steps=6)
for s in (-1,1):
    for z in (.985,1.035,1.085,1.135): ball('btn',front(s*.046,z,.004),.0062,gold,u=12,w=8)
tube('rim',[front(-.08,1.187,.002),front(-.055,1.188,.006),front(-.036,1.18,.006)],[.005,.005],corset,seg=6); tube('rim',[front(.08,1.187,.002),front(.055,1.188,.006),front(.036,1.18,.006)],[.005,.005],corset,seg=6)
# низ костюма по рисунку: тёмная передняя драпировка, белая оборка, шлейф ярусами, банты
fold=lambda n,amp,ph=0:(lambda a,t:1+amp*t*(math.sin(a*n+ph+.7*math.sin(a*2))+.4*math.sin(a*n*1.9+ph)))
loft('petti',[fr_(q,.010) for q in [(.88,0,0,.15,.12),(.83,0,0,.165,.135),(.80,0,0,.184,.150),(.775,0,0,.192,.157)]],white,disp=lambda a,t:1+.03*t*math.sin(a*17)+.015*t*math.sin(a*41),seg=200,caps=False,steps=14)
pr=ring(.80); ruffle('pfr',(0,pr[1]*.3,.772),max(.187,pr[2]+.015),max(.153,pr[3]+.015),.032,.012,18,white,out=.004)
loft('skirt',[fr_(q,.036) for q in [(1.0,0,0,.09,.08),(.955,0,0,.125,.105),(.89,0,0,.172,.140),(.80,0,0,.207,.168)]],drape,disp=fold(8,.04),seg=180,caps=False,cols=[(1.1,1,1),(1.5,1.35,1.3)])
def train(name,zt,zb,r0,r1,op,mat,n,amp,c0,c1,drop=.1):
    q_=ring(zt); cy_=q_[1]*min(1,max(0,(zt-.8)/.2)); r0=max(r0,q_[2]+.026)
    sg,st=180,26; v=[];f=[];cs=[]
    for i in range(st+1):
        t=i/st; r=r0+(r1-r0)*t**.75
        for q in range(sg+1):
            a=-pi/2+op+(2*pi-2*op)*q/sg; k=1+amp*t*(math.sin(a*n+.6*math.sin(a*3))+.35*math.sin(a*n*2.1+1)); bk=max(0,math.sin(a)); v.append(V((r*k*math.cos(a),r*k*.9*math.sin(a)+.015*t+cy_*(1-t)+.05*t*bk,zt+(zb-zt)*t-drop*bk*t+.012*t*math.sin(a*n*2)))); sh=.78+.3*math.sin(a*n+.6*math.sin(a*3)); cs.append(V(c0).lerp(V(c1),t)*sh)
    for i in range(st):
        for q in range(sg): a=i*(sg+1)+q; f.append((a,a+1,a+sg+2,a+sg+1))
    mesh(name,v,f,mat,col=cs)
train('train',.97,.27,.10,.33,.85,drape,10,.05,(.8,.8,.8),(1,1,1)); train('tier',.975,.68,.11,.295,.92,rust,8,.045,(.8,.75,.8),(1.25,1.15,1.05),.05); train('tier',.79,.49,.205,.325,.98,rust,9,.045,(.55,.5,.55),(1.25,1.15,1.05),.08); train('tier',.60,.27,.235,.35,1.02,rust,8,.045,(.5,.45,.5),(1.2,1.1,1.0),.1)
def tree_of(*names):
    v=[];f=[]
    for o in parts:
        if o.name.split('.')[0] in names: b=len(v); v+=[tuple(q.co) for q in o.data.vertices]; f+=[tuple(b+i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(v,f)
TS=tree_of('skirt','tier','train')
for s in (-1,1): # банты ставятся на внешнюю поверхность юбки
    d=V((.50,-.86,0) if s>0 else (-.80,-.60,0)).normalized(); z=.868; p,n,_,_=TS.ray_cast(V((0,0,z))+d*1,-d); n=V((d.x,d.y,.28)).normalized()
    for v,f in bow(p+n*.012,n,.082,10,10,tail=1.75): mesh('bow',v,f,band)
# жабо и воротник
nk=ring(1.435,TOR&(rx<.056),.014); ruffle('collar',(nk[0],nk[1],1.440),nk[2]+.016,nk[3]+.016,.022,.007,13,peach,out=.018); ruffle('collar2',(nk[0],nk[1],1.420),nk[2]+.024,nk[3]+.022,.030,.007,11,jab,out=.02)
for k,(z,w,d) in enumerate([(1.385,.024,.05),(1.345,.032,.06),(1.3,.04,.075)][::-1]):
    yy=front(0,z-d*.5).y-.004-.005*(2-k); pts=[(0,yy+.012,z),(0.003,yy-.014,z-d*.45),(-.002,yy-.016,z-d)]; tube('jabot',pts,[w*.35,w*.85,w],[jab,peach,jab][k],seg=40,steps=12,flat=.28,up=V((0,-1,0)),disp=lambda a,t:1+.16*t*math.sin(a*9))

# ——— голова ———
exec(open('ahead.py').read())
E3=(.092,.109,.110)
def scalp(th,ph,k=1): return HC+V((E3[0]*abs(math.sin(th))**.8*math.cos(ph)*k,(E3[1]*abs(math.sin(th))**.8*math.sin(ph)+.004)*k,E3[2]*max(0,math.cos(th))**.8*(1+(k-1)*.5)))
SE=.160; HX,HY,HZ=1.04,1.10,1.20; NKW=1.668; hpR=Matrix.Rotation(-.2,3,'Z')@Matrix.Rotation(-.05,3,'Y')@Matrix.Rotation(.05,3,'X'); hpI=hpR.transposed(); piv=V((0,0,NKW+.02)) # должно совпадать с ascene
def h2b(p): w=hpR@(V((p.x*HX,p.y*HY,NKW+(p.z-1.445)*HZ))-piv)+piv; w.z-=.2; return w
def b2h(d): d=hpI@d; return V((d.x/HX,d.y/HY,d.z/HZ))
BTab=[(1.05,.185,.125),(1.20,.185,.120),(1.27,.180,.112),(1.32,.165,.100),(1.365,.125,.085),(1.40,.075,.065),(1.45,.045,.045),(1.52,.01,.01)]
def push(p,k): # волосы плавно огибают плечи и грудь: радиальный сдвиг, одинаковый для соседних прядей
    w=h2b(p); 
    if w.z>1.52: return p
    rx_=np.interp(w.z,[b[0] for b in BTab],[b[1] for b in BTab]); ry_=np.interp(w.z,[b[0] for b in BTab],[b[2] for b in BTab]); r=math.hypot(w.x,w.y)+1e-6; cx_,cy_=w.x/r,w.y/r; rb=((abs(cx_)/rx_)**2.4+(abs(cy_)/ry_)**2.4)**(-1/2.4)+.018+(k-1)*.17
    e=.02; d=rb-r; add=e*math.log1p(math.exp(min(30,d/e)))
    return p+b2h(V((cx_*add,cy_*add,0)))
FL=Field(lambda u,f,k:scalp(.04+1.41*u,f,k),SE,.023,31,lambda f,d:.068*smooth(0,.15,d)+.030*smooth(-.2,.9,math.sin(f))*smooth(0,.12,d),.27,push)
def lock(f0,hw,s1,k,th=.34,root=0,s0=0,a=.5,steps=60,shift=None,F=None): # прядь в своём секторе: жгуты-ступеньки с тёмными щелями
    F=F or FL; rs=[];uv=[]; u0=R.random()*.8; fr=[]
    for i in range(steps+1): t=i/steps; s=s0+(s1-s0)*t; fr.append(F.frame(f0+(shift(t) if shift else 0),s,k))
    W_=[hw*q[1].length*max(.02,taper(i/steps,a)*(1 if not root else .12+.88*smooth(0,root,i/steps))) for i,q in enumerate(fr)]; mw=max(W_); m_=max(2,min(6,int(mw/.0085))); cut=[0]
    for _ in range(m_): cut.append(cut[-1]+R.uniform(.7,1.4))
    cut=[-1+2*q/cut[-1] for q in cut]; hh=[R.uniform(-.06,.12) for _ in range(m_)]; top=[]
    for q in range(m_): A_,B_=cut[q],cut[q+1]; g=(B_-A_)*.05; top+=[(A_+g,hh[q]-.10),(A_+2.8*g,hh[q]),(B_-2.8*g,hh[q]),(B_-g,hh[q]-.10)]
    top+=[(.8,-9),(0,-9),(-.8,-9)]
    for i,(p,ax,n,T) in enumerate(fr):
        t=i/steps; r=W_[i]; h=min(th*mw,.0085)*min(1,r/mw*1.3); w=ax.normalized(); w=(w-T*w.dot(T)).normalized(); rr=[]
        for x,y in top: arc=math.sqrt(max(0,1-x*x*.97)); y=-arc*.35 if y<-5 else arc*.9+y*min(1,(1-t)*6); rr.append(p+w*x*r+n*(y*h-x*x*r*r*(3.0 if r<.05 else 2.0))); uv.append((u0+(x+1)*.27*mw/.05*.5,1-.85*t))
        rs.append(rr)
    m=len(rs[0]); v=[p for r in rs for p in r]; f=[(i*m+q,i*m+(q+1)%m,(i+1)*m+(q+1)%m,(i+1)*m+q) for i in range(steps) for q in range(m)]+[tuple(range(m-1,-1,-1)),tuple(range(steps*m,(steps+1)*m))]
    o=mesh('lock',v,f,hairT,'head',uv=uv); o.data.set_sharp_from_angle(angle=math.radians(32)); return o
# шапка
v=[];f=[];uv=[];nu,nv=72,26
for i in range(nv+1):
    for q in range(nu+1): ph=2*pi*q/nu; fr=max(0,-math.sin(ph)); v.append(scalp(.02+(1.75-1.02*smooth(.25,.62,fr))*i/nv,ph,.985)); uv.append((q/nu*3,1-.45*i/nv))
for i in range(nv):
    for q in range(nu): a=i*(nu+1)+q; f.append((a,a+1,a+nu+2,a+nu+1))
mesh('cap',v,f,hairT,'head',uv=uv)
# секторы: лицо спереди (-pi/2), дальше виски, бока, затылок. Слои снизу вверх: k растёт
def split(a,b,n,jit=.18): # границы секторов без нахлёста
    c=[0]
    for _ in range(n): c.append(c[-1]+R.uniform(1-jit,1+jit))
    return [(a+(b-a)*(x+y)/2/c[-1],(b-a)*(y-x)/2/c[-1]) for x,y in zip(c,c[1:])]
F0=-pi/2
for f,h in split(F0+1.16,F0+2*pi-1.16,11): lock(f,h*.99,SE+R.uniform(.31,.36),1.02,a=.60)
for f,h in split(F0+1.14,F0+2*pi-1.14,9): lock(f,h*.98,SE+R.uniform(.22,.28),1.085,a=.5)
for f,h in split(F0+1.12,F0+2*pi-1.12,8): lock(f,h*.98,SE+R.uniform(.11,.17),1.15,a=.45)
# верх: от линии роста волос назад к макушке
HL=.070 # линия роста: 81-82% высоты черепа, как у Джинкс
for f,h in split(F0-1.14,F0+1.14,13,.3): u=abs(f-F0)/1.14; zt=HL*(1-.55*u**3)-R.uniform(.004,.013); lock(f,h*.99,SE*(math.acos(min(1,(zt/E3[2])**1.25))-.04)/1.41,1.10,a=.55,steps=26)
class Bangs: # чёлка растёт от линии волос, приподнимается у корня и падает к вискам; g слева направо, порядок сохраняется
    def __init__(S,zt): S.zt=zt
    def at(S,g,t,k):
        x=g*.046+g*(.030+.012*abs(g))*t**.8+.004*(1-t); z0=HL*(1-.16*g*g)+.009; z=z0+.020*math.sin(pi*min(1,t*2.0))*(1-t)-(z0-S.zt)*t**1.35; zz=max(0,z); q=max(.20,1-(abs(x)/.104)**2.4-(zz/.112)**2.6); y=-.099*q**(1/2.4)+.017-.037*math.sin(pi*min(1,t*.95+.01))**.62-(k-1)*.09; return HC+V((x,y,z))
    def frame(S,g,t,k): t=min(.999,max(.001,t)); p=S.at(g,t,k); e=.01; a=(S.at(g+e,t,k)-S.at(g-e,t,k))/(2*e); T=(S.at(g,min(1,t+.01),k)-S.at(g,max(0,t-.01),k)).normalized(); n=a.cross(T).normalized(); return p,a,(n if n.y<0 else -n),T
for g,h,zt,k,a in ((-1.0,.21,-.064,1.0,.5),(-.66,.15,-.004,1.0,.4),(.72,.15,-.008,1.0,.4),(1.03,.20,-.060,1.0,.5),(-.84,.14,-.030,1.09,.42),(-.40,.11,.026,1.09,.36),(.13,.11,.010,1.09,.30),(.47,.10,.024,1.09,.36),(.88,.13,-.034,1.09,.42)): lock(g,h,1,k,a=a,F=Bangs(zt),steps=44,root=.22)
for s in (-1,1): # пушистые пряди от чёлки по бокам лица
    lock(F0+s*1.27,.15,SE+.235,1.215,a=.55); lock(F0+s*1.07,.06,SE+.13,1.215,a=.5); lock(F0+s*1.50,.08,SE+.17,1.215,a=.5)
# ——— перья ———
def feather(b,dirn,L,w,nor,g='body',bend=.12,c0=(1,1,1),c1=(.72,.68,.84)):
    dirn=dirn.normalized(); side=dirn.cross(nor).normalized(); up=side.cross(dirn).normalized(); st=N(12,3); v=[];f=[];cs=[]
    for i in range(st+1):
        t=i/st; wd=w*(math.sin(pi*min(1,.12+t*.9))**.55)*(1-t**7) if not PAPER else w*(.55,1,.9,.05)[i]; c=b+dirn*L*t-up*bend*L*t*t+side*.05*L*math.sin(t*2)
        col=V(c0).lerp(V(c1),t**1.3)*R.uniform(.95,1.03); nk=1-.25*(R.random()<.18 and .4<t<.95)
        v+=[c-side*wd*nk-up*wd*.22,c+up*.004,c+side*wd-up*wd*.22]; cs+=[col*.94,col*1.03,col*.9]
    for i in range(st): a=i*3; f+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    mesh('feather',v,f,feath,g,col=cs)
def wing(s): # сложены: плечо крыла у лопаток, маховые перья вдоль тела
    arm=cat([(s*.07,.10,1.14),(s*.15,.16,1.34),(s*.215,.19,1.46),(s*.315,.18,1.38),(s*.35,.15,1.24)],40); nor=V((s*.45,-1,.05)).normalized()
    def row(n,t0,t1,L0,L1,w,a0,a1,off,c1,b=.06):
        for i in range(n): u=i/(n-1); t=t0+(t1-t0)*u; p=arm[int(t*40)]+nor*off; an=a0+(a1-a0)*u; feather(p,V((s*math.sin(an),.03,-math.cos(an))),(L0+(L1-L0)*math.sin(u*pi*.6))*R.uniform(.96,1.04),w,nor,bend=b,c1=c1)
    row(11,.3,1,.72,.86,.036,-.22,-.03,-.022,(.56,.52,.76)); row(12,.15,1,.5,.6,.034,-.2,.0,-.008,(.66,.6,.8)); row(13,.08,1,.30,.38,.03,-.2,.06,.006,(.76,.7,.85)); row(14,.05,1,.16,.22,.025,-.2,.12,.018,(.86,.8,.88)); row(15,.03,1,.08,.11,.019,-.2,.3,.028,(.95,.9,.92)); tube('arm',arm[::4],[.014,.03,.036,.034,.016],feath,seg=14,steps=26)
for s in (-1,1): wing(s)
for s in (-1,1): # крылышки у ушей: сложены вниз вдоль волос, мягкий пух слоями
    o=FL.at(F0+s*1.24,SE+.002,1.52); nor=V((s*.62,-1,.1)).normalized(); sd=V((s*.8,.5,0)).normalized()
    for L0,w,n,off,a0,a1,dz in ((.128,.0135,5,.0,-.02,.44,0),(.092,.0130,5,.005,-.04,.56,.004),(.060,.0120,5,.010,-.06,.70,.008),(.034,.0105,4,.015,-.1,.8,.010)):
        for q in range(n): u=q/(n-1); an=a0+(a1-a0)*u; feather(o+sd*(.011*u-.004)+nor*(off+.0006*q)+V((0,0,dz-.008*u)),V((s*math.sin(an)*.9,.02+.25*math.sin(an),-math.cos(an))),.86*L0*(1-.42*u)*R.uniform(.95,1.05),w,nor,'head',.10,c0=(1.08,1.05,1.05),c1=(.84,.79,.88))
# нимб
n=N(90,16); hc=HC+V((.004,0,.116)); q=Matrix.Rotation(.2,3,'Y')@Matrix.Rotation(.4,3,'X'); ring=[hc+q@V((.152*math.cos(2*pi*i/n),.152*math.sin(2*pi*i/n),0)) for i in range(n)]
rs=[]
for i,p in enumerate(ring): o=(p-hc).normalized(); u=q@V((0,0,1)); r=.0011 if not PAPER else .0019; rs.append([p+o*r,p+u*r,p-o*r,p-u*r])
rings('halo',rs+[rs[0]],halo,'head',caps=False); st=hc+q@V((.152*math.cos(-.75),.152*math.sin(-.75),0)); a=.0105 if not PAPER else .013
mesh('star',[st+V(p)*a for p in [(0,0,1.25),(.28,0,.28),(1,0,0),(.28,0,-.28),(0,0,-1.25),(-.28,0,-.28),(-1,0,0),(-.28,0,.28),(0,-.3,0),(0,.3,0)]],[(i,(i+1)%8,8) for i in range(8)]+[((i+1)%8,i,9) for i in range(8)],halo,'head')
if PAPER: # кружево по подолу
    ruffle('hemlace',(0,.0146,.612),.345,.322,.06,.012,9,peach,out=.03)
exec(open('ascene.py').read())

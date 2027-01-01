# ——— тело ———
fold=lambda n,a,k=.0: (lambda t:0)
nw=.78 if PAPER else .95
loft('neck',[(1.36,0,.012,.05,.046),(1.42,0,.006,.037*nw,.037*nw),(1.49,0,.004,.038*nw,.041*nw)],skin,seg=24)
loft('torso',[(.98,0,0,.122,.095),(1.05,0,0,.098,.08),(1.1,0,0,.094,.078),(1.17,0,-.008,.112,.094),(1.235,0,-.016,.128,.108),(1.3,0,-.006,.128,.092),(1.35,0,.004,.118,.07),(1.385,0,.01,.072,.054),(1.4,0,.01,.05,.044)],rustL,disp=lambda a,t:1+.014*math.sin(a*26)*(1-t)*(t>.45)+(.05*max(0,math.cos(a+pi/2-.5))**8+.05*max(0,math.cos(a+pi/2+.5))**8)*math.exp(-((t-.5)/.14)**2),seg=130)
# плечи голые под воланами
for s in (-1,1):
    tube('shoulder',[(s*.03,.01,1.405),(s*.085,.01,1.383),(s*.138,.008,1.352),(s*.172,.006,1.30),(s*.19,.0,1.24)],[.03,.04,.045,.042,.036],skin,seg=26,steps=20)
# корсет
def cor(a,t):
    f=math.cos(a+pi/2); return 1+ .008*(abs(math.sin(a*6))>.97)
loft('corset',[(.955,0,0,.135,.108),(1.0,0,0,.121,.098),(1.06,0,0,.104,.087),(1.1,0,0,.102,.086),(1.15,0,-.006,.113,.096),(1.19,0,-.012,.124,.109)],corset,disp=cor,seg=90,caps=False)
def front(x,z,off=.0): # точка на передней поверхности корсета
    tb=[(.955,.135,.108,0),(1.0,.121,.098,0),(1.06,.104,.087,0),(1.1,.102,.086,0),(1.15,.113,.096,-.006),(1.19,.124,.109,-.012)]
    for a,b in zip(tb,tb[1:]):
        if a[0]<=z<=b[0]+1e-6: k=(z-a[0])/(b[0]-a[0]); rx,ry,cy=[a[i]+(b[i]-a[i])*k for i in (1,2,3)]; return V((x,cy-ry*math.sqrt(max(0,1-(x/rx)**2))-off,z))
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
    for z in (.985,1.035,1.085,1.135): ball('btn',front(s*.058,z,.004),.0062,gold,u=12,w=8)
tube('rim',[front(-.1,1.187,.002),front(-.06,1.188,.006),front(-.036,1.18,.006)],[.005,.005],corset,seg=6); tube('rim',[front(.1,1.187,.002),front(.06,1.188,.006),front(.036,1.18,.006)],[.005,.005],corset,seg=6)
# юбка: глубокие складки, персиковый кант, тёмная нижняя
def sk(n,amp,ph=0): return lambda a,t: 1+amp*(t**1.1)*(math.sin(a*n+ph+.6*math.sin(a*2))+.35*math.sin(a*n*1.9+ph*2))
loft('under',[(.95,0,.0,.13,.11),(.85,0,.01,.2,.18),(.72,0,.012,.27,.25),(.575,0,.016,.325,.30)],dark,disp=sk(11,.05,2),seg=170,caps=False,cols=[(1,1,1),(.7,.7,.8)])
zs=[(1.0,0,0,.118,.096),(.95,0,0,.155,.13),(.86,0,.006,.235,.21),(.75,0,.01,.30,.275),(.63,0,.014,.35,.325)]
loft('skirt',zs,rust,disp=sk(9,.085),seg=200,caps=False,cols=[(.8,.72,.78),(1,1,1),(1.12,1.05,1)])
loft('hem',[(.655,0,.0133,.343,.318),(.632,0,.014,.353,.328),(.606,0,.0146,.362,.337)],peach,disp=lambda a,t:sk(9,.085)(a,.94+.06*t)+.008*math.sin(a*60)*t,seg=240,caps=False,steps=6)
# баска из тёмной кожи поверх юбки
v=[];f=[]
for s in (-1,1):
    for k in range(3):
        a0=(-pi/2)+s*(.42+k*.62); pts=[V((math.cos(a0)*.118,math.sin(a0)*.097,1.0)),V((math.cos(a0)*.19,math.sin(a0)*.165,.935)),V((math.cos(a0)*.247,math.sin(a0)*.222,.86-.02*k))]; out=V((math.cos(a0),math.sin(a0),.35)).normalized(); tube('basque',pts,[.05,.066,.012],corset,seg=14,steps=12,flat=.16,up=out)
# жабо и воротник
ruffle('collar',(0,.004,1.425),.043,.043,.022,.007,13,peach,out=.018); ruffle('collar2',(0,.004,1.405),.05,.05,.026,.007,11,jab,out=.02)
for k,(z,w,d) in enumerate([(1.385,.024,.05),(1.345,.032,.06),(1.3,.04,.075)][::-1]):
    yy=-.062-.033*(1.4-z)/.1-.006*(2-k); pts=[(0,yy+.012,z),(0.003,yy-.014,z-d*.45),(-.002,yy-.016,z-d)]; tube('jabot',pts,[w*.35,w*.85,w],[jab,peach,jab][k],seg=40,steps=12,flat=.28,up=V((0,-1,0)),disp=lambda a,t:1+.16*t*math.sin(a*9))

# руки: пышный рукав, волан, длинный узкий рукав, кисти с песочными часами
HG=V((0.0,-.245,1.035))
for s in (-1,1):
    sh=V((s*.158,.008,1.33)); el=V((s*.245,-.01,1.1)); wr=V((s*.062,-.222,1.0 if s<0 else 1.03))
    tube('upper',[sh,sh.lerp(el,.5),el],[.036,.03,.02],skin,seg=20)
    tube('sleeve',[sh.lerp(el,.42),sh.lerp(el,.78),el+V((s*.006,.012,-.006)),el.lerp(wr,.45)+V((0,0,-.008)),wr],[.041,.041,.043,.041,.034],dark,seg=40,steps=34,up=V((0,-.5,1)),disp=lambda a,t:1+.05*math.sin(t*46+2*math.sin(a+1))*math.exp(-((t-.45)/.17)**2)+.02*math.sin(t*70+a))
    ruffle('cuff',wr,.03,.03,.03,.006,8,peach,tilt=(el-wr).normalized().to_track_quat('Z','Y').to_matrix().to_4x4(),out=.014)
    ax=(sh-el).normalized(); c=sh.lerp(el,.33); MT=ax.to_track_quat('Z','Y').to_matrix().to_4x4()
    tube('puff',[c+ax*.05,c+ax*.03,c-ax*.005,c-ax*.045,c-ax*.066],[.038,.062,.071,.058,.042],rustL,seg=90,steps=22,flat=.95,disp=lambda a,t:1+.05*math.sin(a*15+1.5*math.sin(t*5))*math.sin(t*pi)**.5)
    ruffle('puffr',c+ax*.06,.046,.046,.034,.011,9,peach,tilt=MT,out=.03); ruffle('puffr2',c+ax*.074,.045,.045,.02,.009,8,peach,tilt=MT,out=.02)
    d=(HG-wr); palm=wr+V((-s*.012,-.022,.006)); tube('palm',[wr,wr.lerp(palm,.6),palm+V((-s*.012,-.008,.004))],[.018,.024,.021],skin,seg=16,steps=8,flat=.6,up=V((-s*.6,0,1)))
    for k in range(4):
        b=palm+V((-s*.014,-.008-.006*k+.01,.017-.0125*k)); p2=HG+V((s*.03,-.034,.022-.0135*k)); p3=HG+V((-s*.002,-.039,.019-.0135*k)) if s<0 else HG+V((.004,-.036,.0265-.0135*k)); tube('finger',[b,p2,p3],[.0086,.008,.0055],skin,seg=10,steps=10)
    tube('thumb',[palm+V((-s*.004,.006,.02)),HG+V((s*.024,-.018,.04)),HG+V((s*.008,-.03,.046))],[.0095,.0085,.006],skin,seg=10,steps=8)
for z in (-.072,.072): loft('hgc',[(HG.z+z-.006,0,HG.y,.034,.034),(HG.z+z+.006,0,HG.y,.034,.034)],gold,seg=28,steps=2)
glass=M('glass','#cfe6f2',.08,0); loft('hg',[(HG.z-.066,0,HG.y,.027,.027),(HG.z-.035,0,HG.y,.025,.025),(HG.z,0,HG.y,.006,.006),(HG.z+.035,0,HG.y,.025,.025),(HG.z+.066,0,HG.y,.027,.027)],M('sand','#ffca62',.4,.1,emit=1.6),seg=24)
for k in range(3): a=k*2.09+.5; tube('rod',[HG+V((.03*math.cos(a),.03*math.sin(a),-.068)),HG+V((.03*math.cos(a),.03*math.sin(a),.068))],[.0035,.0035],gold,seg=8,steps=3)
# ноги и сапоги
for s in (-1,1):
    hx=s*.062; kx=s*.064; n0=len(parts)
    loft('leg',[(.33,kx,.008,.034,.036),(.42,kx,.004,.039,.041),(.45,kx,-.008,.043,.047),(.5,kx,-.002,.047,.049),(.6,hx,0,.06,.064),(.78,hx,0,.068,.072)],skin,seg=24)
    loft('sock',[(.40,kx,.004,.042,.044),(.432,kx,.002,.043,.0455)],dark,seg=24,steps=4,caps=False)
    loft('bootleg',[(.045,kx,.012,.036,.046),(.11,kx,.012,.034,.04),(.17,kx,.014,.037,.042),(.27,kx,.017,.049,.055),(.37,kx,.006,.043,.047),(.385,kx,.005,.042,.046)],boot,seg=34,disp=lambda a,t:1+.022*math.sin(t*34+a*2)*(t<.5))
    sz=.95 if PAPER else 1; d=V((s*.12,-1,0)).normalized(); tube('foot',[V((kx,.035,.045)),V((kx,-.01,.05))+d*.0,V((kx,-.01,.038))+d*.07*sz,V((kx,-.01,.027))+d*.13*sz],[r_*(1.35 if PAPER else 1) for r_ in (.036,.041,.038,.024)],boot,seg=20,steps=14,flat=.85,up=V((0,0,1)))
    tube('sole',[V((kx,.05,.01)),V((kx,0,.01)),V((kx,0,.008))+d*.08*sz,V((kx,0,.008))+d*.15*sz],[r_*(1.4 if PAPER else 1) for r_ in (.03,.04,.042,.02)],corset,seg=14,steps=10,flat=.3,up=V((0,0,1)))
    for k in range(4): z=.15+k*.052; tube('bl',[V((kx-.018,-.034-.002*k*1.2,z)),V((kx,-.046-.0022*k,z+.014)),V((kx+.018,-.034-.002*k*1.2,z+.028))],[.0024,.0024],peach,seg=6,steps=5)
    loft('fold',[(.362,kx,.006,.046,.05),(.388,kx,.005,.05,.054)],rust,seg=30,steps=3)
    for o in parts[n0:]: # свободная нога отставлена, носок в сторону
        for q in o.data.vertices:
            c=q.co; t=1-min(1,max(0,c.z/.75)); 
            if s>0: an=.34; x,y=c.x-kx,c.y; c.x=kx+x*math.cos(an)-y*math.sin(an)+.045*t; c.y=x*math.sin(an)+y*math.cos(an)-.075*t
            else: c.x+=.014*t
# ——— голова ———
LOW=.79 if not PAPER else .8
def head(d):
    if PAPER: # круглая голова со щёчками
        x,y,z=d; X=x*.101; Y=y*.104; Z=z*.118
        if z<0: k=(-z)**2.2; X*=1-.12*k; Y*=1-.1*k
        ch=math.exp(-((z+.42)/.3)**2); X*=1+.11*ch
        if y<0: Y-=.010*ch*(math.exp(-((abs(X)-.056)/.03)**2)); Y-=.007*math.exp(-(X/.011)**2-((Z+.028)/.011)**2)
        return V((X,Y,Z*LOW if Z<0 else Z))
    x,y,z=d; rx,ry,rz=.083,.1,.123; X=x*rx;Y=y*ry;Zz=z*rz
    if z<0: k=(-z)**1.5; X*=1-.37*k; Y*= (1-.12*k) if y<0 else (1-.42*k)
    if y<0:
        g=lambda cx,cz,sx,sz:math.exp(-((X-cx)/sx)**2-((Zz-cz)/sz)**2); F=min(1,-y*1.6)
        D=.0165*g(0,-.030,.0085,.0105)+.0075*g(0,-.012,.0075,.019)-.0085*(g(.033,.006,.017,.014)+g(-.033,.006,.017,.014))+.0018*g(0,-.065,.02,.01)+.006*g(0,-.101,.017,.014)+.0075*(g(.052,-.024,.017,.012)+g(-.052,-.024,.017,.012))-.004*(g(.045,-.06,.016,.02)+g(-.045,-.06,.016,.02))+.004*(g(.034,.026,.022,.008)+g(-.034,.026,.022,.008)); Y-=D*F
    return V((X,Y,Zz*LOW if Zz<0 else Zz))
NU,NV=N(150,22),N(130,16); rs=[];uv=[]
for i in range(1,NV):
    a=pi*i/NV; r=[]
    for j in range(NU):
        b=2*pi*j/NU+(pi/NU if PAPER else 0); d=(math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),-math.cos(a)); p=head(d); r.append(HC+p); zt=p.z/LOW if p.z<0 else p.z; uv.append((min(max(p.x/.2+.5,.03),.97),zt/.3+.5))
    rs.append(r)
n=NU; v=[p for r in rs for p in r]; f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rs)-1) for j in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range((len(rs)-1)*n,len(rs)*n))]
fm=M('face','#ffffff',.48,0 if PAPER else .05,img='face_p.png' if PAPER else 'face_a.png'); mesh('head',v,f,fm,'head',uv=uv)
E3=(.094,.113,.138) if not PAPER else (.109,.12,.138)
def scalp(th,ph,k=1): return HC+V((E3[0]*math.sin(th)*math.cos(ph)*k,(E3[1]*math.sin(th)*math.sin(ph)+.004)*k,E3[2]*math.cos(th)*k))
nrm=lambda p:(V((p.x,p.y*.8,(p.z-HC.z)*.25 if p.z<HC.z-.05 else p.z-HC.z))).normalized()
def lk(pts,w,mat=None,c=None,flat=.3,steps=26,prof=None): # прядь: лента с ребром, вдоль неё полосы блика
    t=c if c is not None else R.uniform(.75,1.3); hi=(1.9,1.65,1.75); cs=[(.55,.5,.65),(.9,.85,.95),hi,(1.05,1,1.1),(.7,.66,.8),(.85,.8,.95),hi,(.95,.85,1),(.7,.55,.75)] if not PAPER else [(1,1,1)]
    return tube('lock',pts,prof or [w*.45,w*.95,w,w*.95,w*.8,w*.55,w*.25,w*.03],mat or hair,seg=22,steps=steps,group='head',flat=flat,up=nrm,disp=(lambda a,u:1+.07*math.cos(a*2+pi)+.035*math.sin(a*7)) if w>.01 else None,cols=[[t*q for q in k] for k in (cs if len(cs)>1 else cs*2)])
    t=c if c is not None else R.uniform(.75,1.3); return tube('lock',pts,prof or [w*.45,w*.95,w,w*.92,w*.7,w*.42,w*.06],mat or hair,seg=18,steps=steps,group='head',flat=flat,up=nrm,disp=lambda a,t:1+.09*math.sin(a*6+t*2),cols=[(t,t,t*1.02),(t*1.05,)*3,(t*.9,t*.9,t)])
# шапка
v=[];f=[];nu,nv=N(60,10),N(22,5)
def capz(ph): # граница: сзади ниже, спереди открывает лицо
    fr=max(0,-math.sin(ph)); return 1.95-1.05*fr**.7
for i in range(nv+1):
    for j in range(nu): ph=2*pi*j/nu; v.append(scalp(.02+capz(ph)*i/nv,ph,.985))
for i in range(nv):
    for j in range(nu): a=i*nu+j;b=i*nu+(j+1)%nu; f.append((a,b,b+nu,a+nu))
mesh('cap',v,f,hair,'head')
K=N(1,3)
# длинные волны сзади и по бокам
WV=[(30,.5,.66,.03,1.0),(26,.34,.52,.024,1.07)] if PAPER else [(19,.56,.66,.05,1.0),(15,.42,.56,.042,1.08),(34,.4,.66,.007,1.13)]
for layer,(cnt,L0,L1,wd,kk) in enumerate(WV):
    n_=cnt//(3 if PAPER else 1)
    for i in range(n_):
        ph=-.28+(pi+.56)*(i+.5)/n_; L=R.uniform(L0,L1)*(1 if not PAPER else .6); wv=.03 if not PAPER else .02; p0=abs(ph-pi/2)*1.3+layer*.5+R.uniform(-.2,.2); sg=1 if math.cos(ph)>0 else -1; out=V((math.cos(ph),math.sin(ph)*.7,0)); side=V((-math.sin(ph),math.cos(ph),0))
        pts=[scalp(.12,ph,kk),scalp(.7,ph,kk),scalp(1.25,ph,kk*1.02),scalp(1.75,ph,kk*1.05)]; b=pts[-1]
        for q in range(1,9): t=q/8; pts.append(b+V((0,.012*t,-L*t*(1-.1*t)))+out*(.06*t**.7+wv*math.sin(p0+t*8.5)*t)+side*(-sg*wv*1.25*math.cos(p0+t*8.5)*t))
        lk(pts,wd*(1.9 if PAPER else 1)*R.uniform(.9,1.1),c=[.6,1,1.5][layer],steps=46)
# чёлка: x,z концов относительно центра лица
bangs=[(-.086,-.062,.021,.2),(-.071,-.012,.021,.35),(-.056,.018,.018,.5),(-.042,.026,.016,.65),(-.027,.020,.015,.8),(-.012,.004,.014,.9),(.006,-.028 if not PAPER else -.004,.012,1.0),(.02,.022,.016,1.1),(.034,.03,.015,1.25),(.048,.026,.016,1.4),(.062,.01,.018,1.55),(.075,-.022,.02,1.7),(.086,-.064,.02,1.9)]
bangs=[(a,b,c*R.uniform(.75,1.25),1.05+(d-1.05)*.6) for a,b,c,d in bangs] # пробор: пряди расходятся от него
if not PAPER: # крупные клинья + тонкие прядки рядом
    big=[(-.092,-.07,.024,.42),(-.074,.002,.026,.62),(-.048,.03,.026,.8),(-.02,.02,.021,.95),(-.006,-.012,.011,1.02),(.03,.03,.022,1.14),(.054,.018,.025,1.32),(.076,-.016,.026,1.5),(.092,-.07,.026,1.7)]
    BB=big+[(x+dx,z-.012,.0055,p) for x,z,w,p in big for dx in (-.011,.012)]
else: BB=bangs
for L in range(1):
    for i,(x,z,w,ph0) in enumerate(BB):
        if PAPER and (L or i%2==1 and i not in(5,)): continue
        ph=-pi+.42+ph0*(pi-.84)/2.1; x+=R.uniform(-.004,.004); z+=L*.024+R.uniform(-.004,.006); k=1.03+.035*L
        tip=V((x,0,z)); yy=-E3[1]*math.sqrt(max(.03,1-(x/.099)**2-(max(0,z)/.16)**2))*(1.05+.03*L)
        cur=.012*(1 if x<0 else -1); mid=V((x*.9,yy*1.0-.006,z+.045)); end=HC+V((x+cur,yy-.004,z))
        root=scalp(.16,ph,k); m1=scalp(.55,ph,k*1.02); k+=R.uniform(0,.035) if not PAPER else 0; lk([root,m1,scalp(.92,ph,k*1.03).lerp(HC+mid,.55),HC+mid.lerp(tip+V((0,yy,0)),.35),end],w*(1.7 if PAPER else 1),c=R.uniform(.9,1.45),prof=[w*.45,w*.95,w*1.05,w*.9,w*.55,w*.03] if not PAPER else None)
# локоны перед ушами, падают на грудь и завиваются
for s in (-1,1):
    for k,(l,w,dx) in enumerate([(.27,.019,0),(.22,.015,.014),(.17,.012,-.012)][:3 if not PAPER else 2]):
        a=HC+V((s*((.084 if not PAPER else .112)+dx*.4),-.052+.01*k+(.03 if PAPER else 0),-.02)); pts=[scalp(.35,-pi/2+s*1.0,1.05),scalp(1.05,-pi/2+s*(1.12 if not PAPER else 1.35),1.06),a,a+V((s*.012,-.018,-l*.35)),a+V((-s*.012,-.04,-l*.62)),a+V((s*.014,-.058,-l*.86)),a+V((s*.036,-.05,-l*.93)),a+V((s*.034,-.052,-l*.83))]
        lk(pts,w*(1.4 if PAPER else 1),c=R.uniform(.9,1.35),steps=34)
# хвост петлёй сбоку, как на рисунке
for k in range(N(6,2)):
    j=(k-2.5)*.012; u=lambda:R.uniform(-.008,.008); pts=[HC+V((-.05,.06,.095)),HC+V((-.088+j*.3,.07,.118+j*.7)),HC+V((-.122+j*.8,.072,.07+j*.3)),HC+V((-.128+j*1.2+u(),.07,-.03)),HC+V((-.158+j*1.9+u(),.062,-.14)),HC+V((-.178-j*1.5+u(),.05,-.24)),HC+V((-.14+j*2.5+u(),.045,-.33)),HC+V((-.165-j*3+u(),.04,-.41+j))]; pts=cat(pts,18) if PAPER else pts; lk(pts,.021*(2.3 if PAPER else 1)*R.uniform(.7,1.2),c=R.uniform(.75,1.35),steps=40,flat=.5 if not PAPER else .22)
if not PAPER:
    for k in range(26): # тонкие выбившиеся волоски
        ph=R.uniform(-.1,pi+.1); a=scalp(.3,ph,1.05); b=scalp(1.2,ph,1.16); lk([a,scalp(.7,ph,1.1),b,b+V((math.cos(ph)*.03,math.sin(ph)*.02,-R.uniform(.05,.2)))],.0022,c=1.6,flat=1)
# ——— перья ———
def feather(b,dirn,L,w,nor,g='body',bend=.12,c0=(1,1,1),c1=(.72,.68,.84)):
    dirn=dirn.normalized(); side=dirn.cross(nor).normalized(); up=side.cross(dirn).normalized(); st=N(12,3); v=[];f=[];cs=[]
    for i in range(st+1):
        t=i/st; wd=w*(math.sin(pi*min(1,.12+t*.9))**.55)*(1-t**7) if not PAPER else w*(.55,1,.9,.05)[i]; c=b+dirn*L*t-up*bend*L*t*t+side*.05*L*math.sin(t*2)
        col=V(c0).lerp(V(c1),t**1.3)*R.uniform(.95,1.03); nk=1-.25*(R.random()<.18 and .4<t<.95)
        v+=[c-side*wd*nk-up*wd*.22,c+up*.004,c+side*wd-up*wd*.22]; cs+=[col*.94,col*1.03,col*.9]
    for i in range(st): a=i*3; f+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    mesh('feather',v,f,feath,g,col=cs)
def wing(s):
    arm=cat([(s*.05,.09,1.29),(s*.2,.16,1.42),(s*.37,.2,1.53),(s*.5,.19,1.5),(s*.585,.17,1.38)],40); nor=V((s*.25,-1,.1)).normalized(); mx=1 if not PAPER else .42
    def row(n,t0,t1,L0,L1,w,a0,a1,off,c1,b=.1):
        n=max(4,int(n*mx))
        for i in range(n):
            u=i/(n-1); t=t0+(t1-t0)*u; p=arm[int(t*40)]+nor*off; an=a0+(a1-a0)*u; d=V((s*math.sin(an),.05,-math.cos(an))); feather(p,d,(L0+(L1-L0)*u**1.1)*R.uniform(.95,1.05),w*(1 if not PAPER else 2),nor,bend=b,c1=c1)
    row(13,.5,1,.62,.92,.042,.02,.42,-.022,(.56,.52,.76)); row(15,.12,.85,.42,.66,.036,-.18,.22,-.008,(.66,.6,.8)); row(17,.08,1,.26,.42,.03,-.2,.5,.006,(.76,.7,.85)); row(19,.04,1,.14,.24,.024,-.25,.65,.018,(.86,.8,.88)); row(21,.02,1,.07,.12,.018,-.3,.9,.028,(.95,.9,.92))
    tube('arm',arm[::4],[.014,.03,.034,.03,.018],feath,seg=14,steps=26)
for s in (-1,1): wing(s)
for s in (-1,1): # крылышки у ушей
    o=HC+V((s*.095,-.012,.022)); nor=V((s*.55,-1,0)).normalized()
    for k,(an,L,w) in enumerate([(.5,.085,.013),(.3,.11,.015),(.1,.135,.016),(-.06,.14,.016),(-.2,.12,.015)][::1 if not PAPER else 2]): feather(o+V((s*.012*(2-k)*.5,-.004*k,.004*k)),V((s*math.sin(an+.18),-.1,-math.cos(an+.18))),L,w*(1 if not PAPER else 1.6),nor,'head',.05,c1=(.72,.66,.8))
    for k,(an,L,w) in enumerate([(.55,.05,.011),(.3,.062,.012),(.05,.07,.012),(-.15,.06,.011)][::1 if not PAPER else 2]): feather(o+V((s*.01*(1.5-k)*.6,-.02-.003*k,.014)),V((s*math.sin(an+.2),-.1,-math.cos(an+.2))),L,w*(1 if not PAPER else 1.5),nor,'head',.05)
    for an,L,w in [(1.15,.045,.011),(.85,.055,.012),(.6,.06,.012)][::1 if not PAPER else 2]: feather(o+V((0,-.022,.02)),V((s*math.sin(an),-.15,-math.cos(an))),L,w*(1 if not PAPER else 1.5),nor,'head',.05)
# нимб
n=N(90,16); hc=HC+V((.004,0,.137)); q=Matrix.Rotation(.2,3,'Y')@Matrix.Rotation(.4,3,'X'); ring=[hc+q@V((.152*math.cos(2*pi*i/n),.152*math.sin(2*pi*i/n),0)) for i in range(n)]
rs=[]
for i,p in enumerate(ring): o=(p-hc).normalized(); u=q@V((0,0,1)); r=.0011 if not PAPER else .0019; rs.append([p+o*r,p+u*r,p-o*r,p-u*r])
rings('halo',rs+[rs[0]],halo,'head',caps=False); st=hc+q@V((.152*math.cos(-.75),.152*math.sin(-.75),0)); a=.0105 if not PAPER else .013
mesh('star',[st+V(p)*a for p in [(0,0,1.25),(.28,0,.28),(1,0,0),(.28,0,-.28),(0,0,-1.25),(-.28,0,-.28),(-1,0,0),(-.28,0,.28),(0,-.3,0),(0,.3,0)]],[(i,(i+1)%8,8) for i in range(8)]+[((i+1)%8,i,9) for i in range(8)],halo,'head')
if PAPER: # кружево по подолу
    ruffle('hemlace',(0,.0146,.612),.345,.322,.06,.012,9,peach,out=.03)
exec(open('scene.py').read())

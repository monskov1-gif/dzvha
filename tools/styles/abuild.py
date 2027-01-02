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
# низ костюма по рисунку: тёмная передняя драпировка, белая оборка, шлейф ярусами, банты
drape=M('drape','#3c2a2c',.85,.1); knit=M('knit','#cdb0a4',.9,.1); band=M('band','#4f383c',.85,.1); stock=M('stock','#5a3c36',.8,.1); white=M('white','#e6dcd8',.85,.05); shoeM=M('shoeM','#cfc5d6',.6,.06); soleM=M('soleM','#ebe4ee',.7,.03)
fold=lambda n,amp,ph=0:(lambda a,t:1+amp*t*(math.sin(a*n+ph+.7*math.sin(a*2))+.4*math.sin(a*n*1.9+ph)))
loft('petti',[(.88,0,0,.15,.13),(.83,0,0,.20,.175),(.80,0,0,.228,.20),(.775,0,0,.24,.212)],white,disp=lambda a,t:1+.05*t*math.sin(a*17)+.015*t*math.sin(a*41),seg=200,caps=False,steps=14)
ruffle('pfr',(0,0,.782),.241,.213,.032,.012,18,white,out=.004)
loft('skirt',[(1.0,0,0,.118,.097),(.955,0,0,.16,.135),(.89,0,0,.22,.193),(.80,0,0,.258,.229)],drape,disp=fold(8,.07),seg=180,caps=False,cols=[(1.1,1,1),(1.5,1.35,1.3)])
def train(name,zt,zb,r0,r1,op,mat,n,amp,c0,c1,drop=.1):
    sg,st=180,26; v=[];f=[];cs=[]
    for i in range(st+1):
        t=i/st; r=r0+(r1-r0)*t**.75
        for q in range(sg+1):
            a=-pi/2+op+(2*pi-2*op)*q/sg; k=1+amp*t*(math.sin(a*n+.6*math.sin(a*3))+.35*math.sin(a*n*2.1+1)); bk=max(0,math.sin(a)); v.append(V((r*k*math.cos(a),r*k*.9*math.sin(a)+.015+.05*t*bk,zt+(zb-zt)*t-drop*bk*t+.012*t*math.sin(a*n*2)))); sh=.78+.3*math.sin(a*n+.6*math.sin(a*3)); cs.append(V(c0).lerp(V(c1),t)*sh)
    for i in range(st):
        for q in range(sg): a=i*(sg+1)+q; f.append((a,a+1,a+sg+2,a+sg+1))
    mesh(name,v,f,mat,col=cs)
train('train',.97,.27,.12,.36,.85,drape,10,.05,(.8,.8,.8),(1,1,1)); train('tier',.975,.68,.13,.33,.92,rust,8,.045,(.8,.75,.8),(1.25,1.15,1.05),.05); train('tier',.79,.49,.24,.36,.98,rust,9,.045,(.55,.5,.55),(1.25,1.15,1.05),.08); train('tier',.60,.27,.27,.385,1.02,rust,8,.045,(.5,.45,.5),(1.2,1.1,1.0),.1)
for s in (-1,1):
    c=V((s*.235,-.125,.87)); out=V((s*.55,-.83,0)).normalized(); x=V((.83,s*.55,0)).normalized()
    for e in (-1,1):
        tube('bow',[c,c+x*e*.035+out*.03+V((0,0,.018)),c+x*e*.075+out*.022+V((0,0,.008)),c+x*e*.088+out*.005],[.008,.033,.038,.026],band,seg=20,steps=14,flat=.28,up=out); tube('bow',[c,c+x*e*.02+V((0,0,-.05)),c+x*e*.045+out*.01+V((0,0,-.11))],[.008,.018,.026],band,seg=14,steps=12,flat=.22,up=out)
    ball('knot',c+out*.022,.013,band)
# жабо и воротник
ruffle('collar',(0,.004,1.425),.043,.043,.022,.007,13,peach,out=.018); ruffle('collar2',(0,.004,1.405),.05,.05,.026,.007,11,jab,out=.02)
for k,(z,w,d) in enumerate([(1.385,.024,.05),(1.345,.032,.06),(1.3,.04,.075)][::-1]):
    yy=-.062-.033*(1.4-z)/.1-.006*(2-k); pts=[(0,yy+.012,z),(0.003,yy-.014,z-d*.45),(-.002,yy-.016,z-d)]; tube('jabot',pts,[w*.35,w*.85,w],[jab,peach,jab][k],seg=40,steps=12,flat=.28,up=V((0,-1,0)),disp=lambda a,t:1+.16*t*math.sin(a*9))

# руки: пышный верх, длинный рукав до кисти, ладони сложены внизу
for s in (-1,1):
    sh=V((s*.158,.008,1.33)); el=V((s*.212,-.05,1.12)); wr=V((s*.052,-.205,.955)); HD=V((-s*.006,-.245-.012*(s>0),.885))
    tube('upper',[sh,sh.lerp(el,.5),el],[.036,.032,.022],skin,seg=20)
    tube('sleeve',[sh.lerp(el,.42),sh.lerp(el,.8),el,el.lerp(wr,.5)+V((s*.004,0,-.006)),wr+V((0,0,.004))],[.04,.041,.043,.046,.047],stock,seg=44,steps=40,up=V((0,-.5,1)),disp=lambda a,t:1+.05*math.sin(t*44+2*math.sin(a+1))*math.exp(-((t-.45)/.16)**2)+.02*math.sin(t*60+a))
    ax=(sh-el).normalized(); c=sh.lerp(el,.33); MT=ax.to_track_quat('Z','Y').to_matrix().to_4x4()
    tube('puff',[c+ax*.05,c+ax*.03,c-ax*.005,c-ax*.045,c-ax*.066],[.038,.058,.064,.054,.041],rustL,seg=90,steps=22,flat=.95,disp=lambda a,t:1+.05*math.sin(a*15+1.5*math.sin(t*5))*math.sin(t*pi)**.5)
    ruffle('puffr',c+ax*.06,.044,.044,.034,.011,9,peach,tilt=MT,out=.03); ruffle('puffr2',c+ax*.074,.043,.043,.02,.009,8,peach,tilt=MT,out=.02)
    tube('palm',[wr,wr.lerp(HD,.45),HD],[.022,.029,.026],skin,seg=18,steps=10,flat=.6,up=V((s*.3,-1,.3)))
    for k in range(4): b=HD+V((s*(.018-.0125*k),-.006,.0)); tube('finger',[b,b+V((-s*.006,-.008,-.028)),b+V((-s*.016,-.002,-.056+.005*abs(k-1)))],[.0088,.008,.0052],skin,seg=10,steps=10)
    tube('thumb',[HD+V((s*.016,-.006,.03)),HD+V((s*.002,-.026,.012)),HD+V((-s*.014,-.026,-.008))],[.0095,.0088,.006],skin,seg=10,steps=8)
# ноги: чулки, вязаные гетры, кеды
for s in (-1,1):
    hx=s*.066; kx=s*.066; n0=len(parts)
    loft('leg',[(.10,kx,.012,.034,.036),(.2,kx,.014,.045,.049),(.33,kx,.008,.05,.054),(.45,kx,-.006,.052,.056),(.56,kx,-.002,.060,.064),(.68,hx,0,.071,.075)],stock,seg=32,disp=lambda a,t:1+.012*math.sin(t*50+a*2)*math.exp(-((t-.5)/.1)**2))
    loft('shorts',[(.67,hx,0,.070,.074),(.74,hx,0,.082,.086),(.80,hx,0,.082,.086)],white,seg=60,steps=12,disp=lambda a,t:1+.03*math.sin(a*13))
    loft('stcuff',[(.655,hx,0,.0735,.0775),(.668,hx,0,.081,.085),(.705,hx,0,.083,.087),(.72,hx,0,.0785,.0825)],knit,seg=60,steps=12,disp=lambda a,t:1+.02*math.sin(a*16)); rib=lambda a,t:1+.035*math.sin(a*15+.5*math.sin(t*6))+.05*math.sin(t*13+a)*(.3+t*0)
    loft('warmer',[(.085,kx,.008,.062,.07),(.108,kx,.006,.082,.088),(.16,kx,.008,.083,.088),(.23,kx,.01,.074,.079),(.29,kx,.01,.068,.073)],knit,seg=120,steps=40,disp=rib)
    for z0,z1,r in ((.072,.1,.066),(.283,.315,.069)): loft('wband',[(z0,kx,.009,r,r+.006),((z0+z1)/2,kx,.009,r+.005,r+.011),(z1,kx,.009,r,r+.006)],band,seg=70,steps=8,disp=lambda a,t:1+.018*math.sin(a*26))
    d=V((s*.12,-1,0)).normalized(); tube('foot',[V((kx,.05,.045)),V((kx,.0,.052)),V((kx,-.005,.045))+d*.06,V((kx,-.005,.036))+d*.12,V((kx,-.005,.03))+d*.145],[.044,.053,.053,.047,.024],shoeM,seg=26,steps=20,flat=.8,up=V((0,0,1)))
    tube('sole',[V((kx,.072,.012)),V((kx,.02,.012)),V((kx,0,.012))+d*.07,V((kx,0,.012))+d*.13,V((kx,0,.012))+d*.16],[.034,.052,.058,.052,.026],soleM,seg=18,steps=18,flat=.32,up=V((0,0,1)))
    for k in range(3): q=V((kx,-.005,.096-.013*k))+d*(.083+.02*k); tube('lace',[q+V((-.022,0,-.006)),q,q+V((.022,0,-.006))],[.006,.006],band,seg=8,steps=6)
    for o in parts[n0:]:
        for q in o.data.vertices:
            c=q.co; t=1-min(1,max(0,c.z/.78))
            if s>0: an=.36; x,y=c.x-kx,c.y; c.x=kx+x*math.cos(an)-y*math.sin(an)+.06*t; c.y=x*math.sin(an)+y*math.cos(an)-.085*t
            else: c.x+=.01*t
# ——— голова ———
LOW=.87 if not PAPER else .8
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
        D=.0165*g(0,-.030,.0085,.0105)+.0075*g(0,-.012,.0075,.019)-.0085*(g(.033,.006,.017,.014)+g(-.033,.006,.017,.014))+.0018*g(0,-.065,.02,.01)+.006*g(0,-.101,.017,.014)+.0095*(g(.052,-.024,.017,.012)+g(-.052,-.024,.017,.012))-.004*(g(.045,-.06,.016,.02)+g(-.045,-.06,.016,.02))+.004*(g(.034,.026,.022,.008)+g(-.034,.026,.022,.008)); Y-=D*F
    return V((X,Y,Zz*LOW if Zz<0 else Zz))
NU,NV=N(150,22),N(130,16); rs=[];uv=[]
for i in range(1,NV):
    a=pi*i/NV; r=[]
    for j in range(NU):
        b=2*pi*j/NU+(pi/NU if PAPER else 0); d=(math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),-math.cos(a)); p=head(d); r.append(HC+p); zt=p.z/LOW if p.z<0 else p.z; uv.append((min(max(p.x/.2+.5,.03),.97),zt/.3+.5))
    rs.append(r)
n=NU; v=[p for r in rs for p in r]; f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rs)-1) for j in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range((len(rs)-1)*n,len(rs)*n))]
fm=M('face','#ffffff',.48,0 if PAPER else .05,img='face_a.png'); fm=PM('faceT','face_a.png',.38,.6); mesh('head',v,f,fm,'head',uv=uv)
E3=(.098,.118,.150)
def scalp(th,ph,k=1): return HC+V((E3[0]*math.sin(th)*math.cos(ph)*k,(E3[1]*math.sin(th)*math.sin(ph)+.006)*k,E3[2]*math.cos(th)*k))
nrm=lambda p:(V((p.x,(p.y-.0)*.85,(p.z-HC.z)*.25 if p.z<HC.z-.05 else p.z-HC.z))).normalized()
def sheet(pts,ws,th=.3,u0=None,steps=54,lift=0,v0=0,v1=1): # широкая прорисованная прядь: выпуклая лента с гранью
    c=cat(pts,steps); n=14; rs=[];uv=[]; u0=R.random()*.8 if u0 is None else u0; mw=max(ws)
    for i,p in enumerate(c):
        T=(c[min(i+1,steps)]-c[max(i-1,0)]).normalized(); w=T.cross(nrm(p)); w.normalize(); h=w.cross(T).normalized(); t=i/steps; r=lerp(ws,t); rr=[]
        for q in range(n):
            a=2*pi*q/n; x=math.cos(a); y=math.sin(a); y=y*th*(1.0 if y<0 else 1.0)*(1+.16*math.cos(a*3+u0*9)); rr.append(p+w*x*r+h*y*r-nrm(p)*(x*x*r*.22)); uv.append((u0+(x+1)*.5*.55*mw/.05*.5,1-(v0+(v1-v0)*t)))
        rs.append(rr)
    m=len(rs[0]); v=[p for r in rs for p in r]; f=[(i*m+q,i*m+(q+1)%m,(i+1)*m+(q+1)%m,(i+1)*m+q) for i in range(len(rs)-1) for q in range(m)]+[tuple(range(m-1,-1,-1)),tuple(range((len(rs)-1)*m,len(rs)*m))]
    return mesh('lock',v,f,hairT,'head',uv=uv)
# шапка
v=[];f=[];uv=[];nu,nv=72,26
for i in range(nv+1):
    for q in range(nu+1): ph=2*pi*q/nu; fr=max(0,-math.sin(ph)); v.append(scalp(.02+(1.95-1.1*fr**.7)*i/nv,ph,.985)); uv.append((q/nu*3,1-.45*i/nv))
for i in range(nv):
    for q in range(nu): a=i*(nu+1)+q; f.append((a,a+1,a+nu+2,a+nu+1))
mesh('cap',v,f,hairT,'head',uv=uv)
# ЗАДНЯЯ МАССА: крупные волны одним ритмом, от них отходят пряди поменьше (тоже плотные)
def wave(ph,L,k,wv,p0,sg,n=9,out_=.085):
    out=V((math.cos(ph),math.sin(ph)*.75,0)); side=V((-math.sin(ph),math.cos(ph),0)); pts=[scalp(.1,ph,k),scalp(.6,ph,k*1.01),scalp(1.15,ph,k*1.03),scalp(1.7,ph,k*1.07)]; b=pts[-1]
    for q in range(1,n+1): t=q/n; pts.append(b+V((0,.015*t,-L*t))+out*(out_*t**.6+wv*math.sin(p0+t*7.4)*t**.6)+side*(-sg*wv*1.1*math.cos(p0+t*7.4)*t**.6))
    return pts
for i in range(9):
    ph=-.22+(pi+.44)*i/8; sg=1 if math.cos(ph)>=0 else -1; c=abs(math.cos(ph)); p0=.5+abs(i-4)*.35; L=.36-.05*c; P=wave(ph,L,1.0,.05,p0,sg,out_=.075)
    sheet(P,[.006,.05,.066,.07,.07,.068,.062,.052,.034,.003],.34,steps=70); side=V((-math.sin(ph),math.cos(ph),0)); out=V((math.cos(ph),math.sin(ph)*.75,0))
    for sd,k0,w,ext in ((1,5,.03,.05),(-1,6,.026,.09)): # отходят на полдлины
        q=P[k0-2:]; n=len(q); sheet([p+(side*sd*.075+out*.03)*(u/(n-1))**1.3+out*.012+V((0,0,-ext*(u/(n-1))**2)) for u,p in enumerate(q)],[.006,w*.8,w,w*1.05,w*.95,w*.7,w*.35,.002],.4,steps=54,v0=.3)
# ЧЁЛКА: задана в координатах лица, крупные клинья от пробора
def fr(x,z,k=1.0): zz=max(0,z); return HC+V((x,-E3[1]*1.10*k*math.sqrt(max(.04,1-(x/.118)**2-(zz/.162)**2))+.004,z))
def bang(ps,ws,k=1.0,th=.26,**kw): return sheet([fr(x,z,(k+.012*i/len(ps)) if i else .80) for i,(x,z) in enumerate(ps)],ws,th,steps=40,v0=.05,v1=.8,**kw)
bang([(-.002,.141),(-.045,.138),(-.08,.095),(-.096,.035),(-.094,-.03),(-.074,-.082)],[.003,.03,.036,.033,.023,.002],1.02)
bang([(.02,.141),(.055,.138),(.086,.095),(.1,.035),(.098,-.03),(.082,-.088)],[.003,.028,.034,.031,.021,.002],1.02)
bang([(.0,.141),(-.026,.14),(-.052,.106),(-.064,.068),(-.055,.028)],[.003,.027,.033,.025,.002],1.06)
bang([(.02,.141),(.04,.14),(.062,.108),(.072,.072),(.064,.032)],[.003,.025,.03,.023,.002],1.06)
bang([(.006,.143),(-.006,.134),(-.026,.104),(-.042,.072),(-.05,.036)],[.002,.021,.025,.018,.002],1.10)
bang([(.01,.143),(.012,.13),(.012,.095),(.004,.058),(.007,.022)],[.002,.012,.013,.009,.0015],1.14)
for ps in ([(-.05,.118),(-.075,.085),(-.084,.045),(-.07,.004)],[(.054,.118),(.08,.085),(.088,.045),(.078,.002)],[(-.018,.12),(-.038,.09),(-.044,.06),(-.034,.024)]): bang(ps,[.004,.0095,.009,.001],1.12,.4)
# ПЕРЕДНИЕ ЛОКОНЫ: по одному крупному, рядом отщепы
for s in (-1,1):
    for (l,w,dx,dy,p0,hx) in ((.235,.046,.0,0,.2,1.0),(.20,.026,.034,.012,.9,1.03),(.155,.022,-.026,-.014,.5,1.0)):
        a=HC+V((s*(.098+dx*.3),-.05+dy,-.05)); pts=[scalp(.25,-pi/2+s*.9,.9),scalp(.65,-pi/2+s*1.05,1.05*hx),scalp(1.1,-pi/2+s*1.2,1.1*hx),a]
        for q in range(1,8): t=q/7; pts.append(a+V((s*(.032*t**.7*math.sin(t*6.0)+dx*t+.022*t),-.05*t-.012*math.sin(t*6),-l*t)))
        sheet(pts,[w*.03,w*.7,w*.95,w,w,w,w*.95,w*.85,w*.65,w*.35,.002],.3,steps=64)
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
    arm=cat([(s*.05,.10,1.24),(s*.13,.16,1.40),(s*.215,.19,1.46),(s*.315,.18,1.38),(s*.35,.15,1.24)],40); nor=V((s*.45,-1,.05)).normalized()
    def row(n,t0,t1,L0,L1,w,a0,a1,off,c1,b=.06):
        for i in range(n): u=i/(n-1); t=t0+(t1-t0)*u; p=arm[int(t*40)]+nor*off; an=a0+(a1-a0)*u; feather(p,V((s*math.sin(an),.03,-math.cos(an))),(L0+(L1-L0)*math.sin(u*pi*.6))*R.uniform(.96,1.04),w,nor,bend=b,c1=c1)
    row(11,.3,1,.72,.86,.036,-.22,-.03,-.022,(.56,.52,.76)); row(12,.15,1,.5,.6,.034,-.2,.0,-.008,(.66,.6,.8)); row(13,.08,1,.30,.38,.03,-.2,.06,.006,(.76,.7,.85)); row(14,.05,1,.16,.22,.025,-.2,.12,.018,(.86,.8,.88)); row(15,.03,1,.08,.11,.019,-.2,.3,.028,(.95,.9,.92)); tube('arm',arm[::4],[.014,.03,.036,.034,.016],feath,seg=14,steps=26)
for s in (-1,1): wing(s)
for s in (-1,1): # крылышки у ушей
    o=HC+V((s*.108,-.016,.022)); nor=V((s*.55,-1,0)).normalized()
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
exec(open('ascene.py').read())

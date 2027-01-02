# Остальные герои в стиле бумажной Ноны. Тело, голова и крылья — отдельные файлы на одном скелете (rig.py), класс и стража делят форму и крылья.
# python cast.py папка body:girl head:leila wings:angel …
import sys,os,ast,math,numpy as np,bpy
ARGS=sys.argv[2:]; DST=os.path.abspath(sys.argv[1]); os.environ['POSE']='T'; sys.argv=['x','x','full','1']
src=open('paper.py').read(); tree_=ast.parse(src); keep=[]
DEF={'M','mesh','rings','limb','skirt','ribbon','shoe','scal','tree','drape','put','at','decal','frill','sk','hl','psc','push','PF','lock','split','sym','girth','frame','part','feather','bone','star','bwing'}; ASG={'rgb','mats','HEAD','PARTS','prof','lerp3','L','mix','TOP','SEP','N_','F0','U','CZ','hc','spread','zs','R','pi','S','P'}
for n in tree_.body:
    if isinstance(n,(ast.Import,ast.ImportFrom)): keep.append(n)
    elif isinstance(n,(ast.FunctionDef,ast.ClassDef)) and n.name in DEF: keep.append(n)
    elif isinstance(n,ast.Assign):
        t=[x.id for a in n.targets for x in ast.walk(a) if isinstance(x,ast.Name)]
        if all(isinstance(a,(ast.Name,ast.Tuple)) and all(isinstance(x,ast.Name) for x in getattr(a,'elts',[])) for a in n.targets) and set(t)&ASG and 'face' not in t and t!=['rs'] : keep.append(n)
    elif isinstance(n,ast.Expr) and 'exec(open' in ast.unparse(n): keep.append(n)
G0=ast.unparse(ast.Module(keep,[])).replace('ALL.append(o)','ALL.append(o); TAGS[o.name]=TAG[0]').replace('if q % 1 == 0:','if LAY:')
ALL=[];TAGS={};TAG=['torso'];LAY=True;TP=False; D=bpy.data; bpy.ops.wm.read_factory_settings(use_empty=True)
exec(compile(G0,'paper.py','exec')); import rig; from contextlib import contextmanager
BT=[(.55,.33,.25,.34),(.95,.27,.20,.30),(1.10,.265,.19,.28),(1.20,.24,.17,.26),(1.28,.16,.10,.16),(1.38,.01,.01,.01)]
WS=src[src.index('for s in (-1,1): # крылышки на голове'):src.index("q=Matrix.Rotation(.2,3,'Y')")]
face=M('face','ffffff'); skin=M('skin','ffffff'); halo=M('halo','fff0c8',emit=.9); Z3=V((0,0,1))
def reset():
    for o in list(ALL): D.objects.remove(o)
    for o,_,_ in PARTS:
        try: D.objects.remove(o)
        except ReferenceError: pass
    ALL.clear(); HEAD.clear(); PARTS.clear(); TAGS.clear(); TAG[0]='torso'
@contextmanager
def T(t): a=TAG[0]; TAG[0]=t; yield; TAG[0]=a
def solid(o,th,off=0): md=o.modifiers.new('s','SOLIDIFY'); md.thickness=th; md.offset=off; return o
def ball(c,r,mat,n=8,sz=1): return rings([[V(c)+V((r*math.sin(a)*math.cos(2*pi*j/n),r*math.sin(a)*math.sin(2*pi*j/n),r*sz*math.cos(a))) for j in range(n)] for a in (.25,.8,1.57,2.34,2.9)],mat)
def box(c,x,y,z,mat): c=V(c);x=V(x);y=V(y);z=V(z); return mesh([c+x*a+y*b+z*d for d in(-1,1) for b in(-1,1) for a in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mat,ang=20)
def torus(c,r,w,mat,axis=Z3,n=18,m=6,sq=1): c=V(c);q=V(axis).to_track_quat('Z','Y'); rs=[[c+q@V(((r+w*math.cos(2*pi*j/m))*math.cos(2*pi*i/n),sq*(r+w*math.cos(2*pi*j/m))*math.sin(2*pi*i/n),w*math.sin(2*pi*j/m))) for j in range(m)] for i in range(n+1)]; return rings(rs,mat,caps=False)
def flat(pts,c,x,y,mat,th=.01): # плоская фигура: контур в осях x,y с центром c
    c=V(c);x=V(x);y=V(y); n=len(pts); return solid(mesh([c]+[c+x*a+y*b for a,b in pts],[(0,i+1,(i+1)%n+1) for i in range(n)],mat,ang=20),th)
star_=lambda r,k=.42,n=5,rot=0:[((r if i%2==0 else r*k)*math.sin(pi*i/n+rot),(r if i%2==0 else r*k)*math.cos(pi*i/n+rot)) for i in range(2*n)]
def bow_(c,out,L_,mat,tail=1.3,down=V((0,0,-1)),q=4): 
    for v,f in bow(c,out,L_,q,3,down=down,curve=.1,tail=tail): solid(mesh(v,f,mat,ang=30),.007,1)
# ——— тело ———
LEG=[(.800,.088,0,.126),(.66,.112,-.012,.112),(.52,.130,-.016,.100),(.38,.138,-.004,.090),(.22,.148,0,.080)]
def legc(s,z):
    z=min(.80,max(.22,z))
    for a,b in zip(LEG,LEG[1:]):
        if a[0]>=z>=b[0]: t=(a[0]-z)/(a[0]-b[0]); return V((s*(a[1]+(b[1]-a[1])*t),a[2]+(b[2]-a[2])*t,z)),a[3]+(b[3]-a[3])*t
def legs(mat,k=1,zs_=(.80,.66,.52,.38,.22),flare=None):
    with T('legs'):
        for s in (-1,1): limb([(legc(s,z)[0],legc(s,z)[1]*k*(flare[i] if flare else 1)) for i,z in enumerate(zs_)],mat,n=10)
def wraps(mat,k=1.03,z0=.62,z1=.22,turns=2.2,w=.007): # ленты крест-накрест
    with T('legs'):
        for s in (-1,1):
            for e in (-1,1):
                P_=[]
                for i in range(int(turns*12)+1): t=i/(turns*12); z=z0+(z1-z0)*t; c,r=legc(s,z); a=-pi/2+e*2*pi*turns*t; P_.append((c+V((math.cos(a),math.sin(a),0))*r*k,w,(0,0,1)))
                ribbon(P_,mat,th=.006)
def shoes(top,sl,st,bw=None,sc=1.05):
    global boot,sole,stock,lilac
    boot,sole,stock,lilac=top,sl,st,bw or top
    for s in (-1,1):
        n=len(ALL)
        with T('foot'): shoe((s*.152,.0,.181),(s*.16,-1,0),sc=sc,s=s)
        if not bw:
            for o in ALL[-5:]: D.objects.remove(o)
            del ALL[-5:]
def torso(mat,chest=None,waist=.112,n=14): # от бёдер до шеи
    skirt([(.74,0,0,.205,.168),(.80,0,0,.198,.165),(.87,0,0,.165,.138)],mat,n=n); skirt([(.85,0,0,.160,.134),(.95,0,0,waist+.018,waist-.002),(1.04,0,-.004,waist+.034,waist+.010),(1.12,0,-.006,.150,.118),(1.18,0,0,.122,.095),(1.215,0,.005,.066,.058)],chest or mat,n=n)
def neck(): limb([((0,.01,1.10),.10),((0,.01,1.17),.085),((0,.01,1.215),.050),((0,.0,1.28),.045)],skin,n=9)
ARM=lambda s:(V((s*.12,0,1.165)),V((s*.315,0,1.150)),V((s*.475,0,1.145)))
def arms(up,low,hand,cuff=None,r=(.054,.058,.062,.058),n=9):
    with T('arms'):
        for s in (-1,1):
            sh,el,wr=ARM(s); limb([(sh.lerp(el,-.35),r[0]*.95),(sh,r[0]),(sh.lerp(el,.5),r[1]*.96),(el,r[1])],up,n=n); limb([(sh.lerp(el,.80),r[1]*1.01),(el,r[1]*1.03),(el.lerp(wr,.5),r[2]),(wr.lerp(el,.06),r[3])],low,n=n)
            x=V((s,0,0)); limb([(wr-x*.06,.040),(wr+x*.03,.047),(wr+x*.080,.050),(wr+x*.122,.042),(wr+x*.145,.024)],hand,n=8,flat=.70,up=Z3); b=wr+x*.030+V((0,-.030,0)); limb([(b,.018),(b+x*.030+V((0,-.030,-.004)),.016),(b+x*.052+V((0,-.040,-.006)),.008)],hand,n=6)
            if cuff: limb([(wr-x*.055,r[3]*1.0),(wr-x*.055,r[3]*1.16),(wr+x*.012,r[3]*1.20),(wr+x*.012,r[3]*.9)],cuff,n=n)
def armfrill(t,r,ln,out,n,mat,seg=0,dirn=1):
    with T('arms'):
        for s in (-1,1): a,b=ARM(s)[seg:seg+2]; m=(a-b).normalized().to_track_quat('Z','Y').to_matrix(); frill(a.lerp(b,t),m@Matrix.Scale(dirn,3,V((0,0,1))),r,ln,out,n,mat)
def cape(zt,zb,r0,r1,half,mat,notch=0,n=18,wob=.05,th=.012,tag='cape',lining=None,ry=.88,y0=.02,point=0):
    with T(tag):
        m=10; g=[]
        for i in range(m+1):
            t=i/m; r=r0+(r1-r0)*t**.8; row=[]
            for j in range(n+1): u=-1+2*j/n; a=pi/2+half*u*(.72+.28*t); q=r*(1+wob*t*math.cos(j*pi*.9)); z=zt+(zb-zt)*t+(notch*max(0,1-abs(u)/.38)-point*abs(u)**3)*t*t; row.append(V((q*math.cos(a),q*ry*math.sin(a)+y0,z)))
            g+=row
        f=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m) for j in range(n)]; o=solid(mesh(g,f,mat,ang=35),th)
        if lining: solid(mesh([p*1 - V((p.x,p.y-y0,0)).normalized()*(th*.9) for p in g],f,lining,ang=35),.004)
        return g
def belt(mat,buck,z=.875,r=(.172,.145)): skirt([(z-.028,0,0,r[0]+.006,r[1]+.006),(z-.026,0,0,r[0]+.014,r[1]+.014),(z+.026,0,0,r[0]+.004,r[1]+.006),(z+.028,0,0,r[0]-.008,r[1]-.008)],mat,n=16); box((0,-r[1]-.014,z),(.036,0,0),(0,.010,0),(0,0,.032),buck); box((0,-r[1]-.022,z),(.018,0,0),(0,.008,0),(0,0,.015),mat)
def tie(mat,z0=1.185,z1=.93): TB_=tree_of('torso'); f=lambda z,x=0:(lambda h:(h if h else V((x,-.13,z)))+V((0,-.012,0)))(TB_.ray_cast(V((x,-1,z)),V((0,1,0)))[0]); ribbon([(f(z0),.016,(1,0,0)),(f(z0-.03),.012,(1,0,0)),(f((z0+z1)/2),.026,(1,0,0)),(f(z1+.03),.034,(1,0,0)),(f(z1),.004,(1,0,0))],mat,th=.010); ball(f(z0-.012)+V((0,-.004,0)),.020,mat,6)
def tree_of(*tags):
    v=[];f=[]
    for o in ALL:
        if TAGS[o.name] in tags: b=len(v); v+=[tuple(q.co) for q in o.data.vertices]; f+=[tuple(b+i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(v,f)
def front(a,z,d=.012,tags=('torso','gown')): t=tree_of(*tags); dd=V((math.sin(a),-math.cos(a),0)); h=t.ray_cast(V((0,0,z))+dd,-dd)[0]; return (h or V((0,0,z))+dd*.15)+dd*d,dd
W_=lambda h:M('c'+h,h)
def body_girl(wh='f4eef4',sh='d9cfdc',sho='b9aabc'):
    w=W_(wh); g=W_(sh); b=W_(sho); legs(W_('efe6ee')); wraps(b); shoes(b,W_('a596aa'),w,g); neck(); torso(w)
    for z,z2,rx,o in ((.755,.545,.262,.20),(.815,.665,.232,.20)):
        with T('torso'): skirt([(z,0,0,rx*.93,rx*.84),(z*.55+z2*.45,0,0,rx*1.10,rx),(z2,0,0,rx*1.24,rx*1.12)],w if z<.8 else W_('ebe3ec'),n=30,wob=.040,ang=25); skirt([(z2+.022,0,0,rx*1.235,rx*1.115),(z2-.004,0,0,rx*1.262,rx*1.142)],g,n=30,wob=.040,ang=25,caps=False)
    for a in (-1,1):
        for z in (.70,.60): p,d=front(a*.95,z,.014); 
        p,d=front(a*.95,.735,.02); bow_(p,d,.070,g,1.6)
        for z in (.90,.94,.98,1.02):
            for e in (-1,1): q=[front(a*(.80+e*.14*(2*u-1)),z+.03*u,.008) for u in (0,.5,1)]; ribbon([(x[0],.0045,(0,0,1)) for x in q],g,th=.005)
    skirt([(.905,0,0,.150,.126),(.90,0,0,.158,.134),(.925,0,0,.146,.122)],g,n=14) # пояс
    skirt([(1.055,0,-.004,.176,.142),(1.095,0,-.008,.168,.136),(1.15,0,-.004,.140,.110),(1.20,0,.004,.080,.070)],w,n=14,wob=.02); torus((0,.004,1.238),.050,.010,g,n=12,m=5)
    p,d=front(0,1.125,.014); bow_(p,d,.095,w,1.5); ball(p+d*.045,.014,g,6)
    arms(skin,skin,w,r=(.048,.048,.046,.042)); armfrill(.10,.062,.095,.34,10,w,0,-1); armfrill(.62,.050,.085,.40,10,g,1); armfrill(.66,.050,.07,-.0,10,w,1,-1)
def body_boy(coat='2c2628',sh='ece6ee',dk='3a3236',tr='30292c',bt='241f23',gl='332c34',cp='1f1a1d',tc='f0eaf2',cape_=True):
    w=W_(sh); c=W_(coat); k=W_(dk); b=W_(bt); bl=W_('5c5158'); legs(W_(tr),.98); shoes(b,W_('17131a'),b)
    with T('low'):
        for s in (-1,1):
            p=[legc(s,z) for z in (.505,.49,.40,.30,.215)]; limb([(p[0][0],.096),(p[1][0],.122),(p[2][0],.113),(p[3][0],.106),(p[4][0],.100)],b,n=10)
            limb([(p[0][0]+V((0,0,.012)),.10),(p[0][0]+V((0,0,.012)),.130),(p[1][0]-V((0,0,.02)),.130),(p[1][0]-V((0,0,.02)),.10)],k,n=10)
            for z in (.27,.315,.36,.405): 
                c0,r0=legc(s,z); r0=.112+(z-.27)*.06
                for e in (-1,1): ribbon([(c0+V((math.sin(a)*r0,-math.cos(a)*r0,dz)),.006,(0,0,1)) for a,dz in ((-.42*e,-.018),(0,0),(.42*e,.018))],bl,th=.006)
            c0,r0=legc(s,.452); bow_(c0+V((0,-.122,0)),(0,-1,0),.060,bl,1.3)
    torso(W_(tr),c); skirt([(1.10,0,-.006,.100,.1235),(1.16,0,-.004,.105,.107),(1.205,0,0,.076,.066),(1.245,0,.004,.060,.056)],w,n=12); neck(); belt(k,W_('8a7c84')); tie(W_(tc))
    for s in (-1,1): # воротник и борта жилета
        flat([(0,.0),(.050,-.02),(.040,-.062),(.0,-.040)],(s*.012,-.082,1.235),(s,.25,0),(0,-.35,1),w,.012); ribbon([(front(s*.62,1.175,.010)[0],.016,(1,0,0)),(front(s*.42,1.08,.010)[0],.018,(1,0,0)),(front(s*.16,.97,.010)[0],.012,(1,0,0))],k,th=.008)
        p,d=front(s*.55,.975,.010); ribbon([(p+V((-.022,0,-.012)),.006,(0,0,1)),(p+V((.022,0,.012*s)),.006,(0,0,1))],k,th=.006)
    arms(w,w,W_(gl),w,r=(.058,.060,.062,.056))
    if cape_: cape(1.15,.30,.150,.40,1.25,W_(cp),notch=.28,point=-.02)
def cross(c,x,y,r,mat,th=.012): flat([(-.28*r,r),(.28*r,r),(.28*r,.38*r),(.8*r,.38*r),(.8*r,-.12*r),(.28*r,-.12*r),(.28*r,-1.35*r),(-.28*r,-1.35*r),(-.28*r,-.12*r),(-.8*r,-.12*r),(-.8*r,.38*r),(-.28*r,.38*r)],c,x,y,mat,th)
def body_kronos():
    k=W_('2e2729'); d=W_('3a3134'); w=W_('e4e1e8'); g=W_('a9a5b2'); gd=W_('f0c890'); m=W_('6a5f70'); legs(d,1.02,flare=(1,1,1.06,1.16,1.22)); shoes(W_('2b2733'),W_('1b181f'),k); torso(k); neck(); belt(d,m)
    skirt([(1.16,0,-.004,.108,.100),(1.24,0,.004,.066,.062)],w,n=12); tie(k,1.18,1.00)
    with T('torso'): # пелерина и меховой ворот
        skirt([(1.005,0,0,.262,.205),(1.07,0,0,.240,.185),(1.15,0,0,.190,.148),(1.205,0,.004,.105,.092),(1.24,0,.006,.078,.074)],w,n=18,wob=.03); frill((0,.006,1.215),Matrix(),.080,.075,.75,13,W_('f2f0f4')); p,dd=front(0,1.165,.03); bow_(p,dd,.088,W_('f2f0f4'),1.1)
        for a in (-.9,.9,-2.0,2.0): ribbon([(front(a,1.17,.006)[0],.006,(1,0,0)),(front(a*1.1,1.02,.006)[0],.006,(1,0,0))],g,th=.005)
        p,_=front(0,1.00,.03); ribbon([(front(-.5,1.12,.02)[0],.004,(1,0,0)),(p,.004,(1,0,0)),(front(.5,1.12,.02)[0],.004,(1,0,0))],w,th=.005); ball(p+V((0,-.01,-.03)),.024,w,6,1.5)
        p,dd=front(-.95,.79,.03); ball(p,.055,d,8,1.15); ball(p+dd*.045,.014,m,6); ribbon([(p+V((0,0,-.05))+dd*.02,.012,(1,0,0)),(p+V((0,0,-.13))+dd*.02,.022,(1,0,0))],m,th=.008)
    arms(k,k,W_('2b2529'),W_('d8d4dc'),r=(.060,.062,.066,.060)); pts=cape(1.10,.13,.205,.50,1.95,W_('c9c7d0'),notch=.10,wob=.06,lining=W_('8f8891'))
    with T('cape'):
        for s in (-1,1):
            a=pi/2-s*1.15; o=V((math.cos(a),math.sin(a),0)); c=tree_of('cape').ray_cast(V((0,0,.42))+o,-o)[0]; o=V((o.x,o.y,.25)).normalized(); x=Z3.cross(o).normalized(); y=o.cross(x); cross(c+o*.014,x,y,.075,gd); flat(star_(.026,1,6),c+o*.014+y*.155,x,y,gd,.012)
    with T('handL'): c=V((-.66,-.015,1.145)); torus(c,.062,.013,m,(0,1,0),16); flat(star_(.056,1,9),c,(1,0,0),(0,0,1),W_('3a3440'),.014); flat([(-.004,0),(.004,0),(.003,.045),(-.003,.045)],c+V((0,-.012,0)),(1,0,0),(0,0,1),w,.006); flat([(-.004,0),(.004,0),(.003,.030),(-.003,.030)],c+V((0,-.012,0)),(0,0,1),(1,0,0),w,.006); torus(c+V((-.05,.01,.055)),.032,.010,m,(0,1,0),10)
def body_minerva():
    w=W_('efe9ef'); g=W_('cdc3d2'); d=W_('a99cb0'); legs(W_('ebe3ea'),.9); wraps(g,.96,.42,.22,1.3); shoes(W_('ddd3e0'),W_('b5a8bb'),w); neck(); torso(w)
    with T('gown'): skirt([(.235,0,.01,.285,.250),(.45,0,.005,.255,.222),(.66,0,0,.228,.196),(.82,0,0,.190,.160),(.93,0,0,.136,.114)],w,n=26,wob=.045); cape(.90,.36,.165,.33,2.35,g,notch=-.05,tag='gown',wob=.05)
    skirt([(.985,0,0,.134,.112),(1.05,0,-.004,.158,.130),(1.115,0,-.008,.158,.128),(1.135,0,-.006,.146,.114)],w,n=16,wob=.02); torus((0,.004,1.235),.050,.010,d,n=12,m=5)
    for s in (-1,1): ribbon([(front(s*.7,1.125,.008)[0],.010,(1,0,0)),(V((s*.085,-.055,1.19)),.008,(1,0,0)),(V((s*.045,-.02,1.235)),.006,(1,0,0))],w,th=.006)
    p,dd=front(0,1.045,.018); bow_(p,dd,.115,g,1.7)
    for i in range(3): torus(p+dd*(.05+.012*i),.030-.010*i,.011,d,dd+V((.1*i,0,.1)),9,5)
    for s in (-1,1): p,dd=front(s*.5,.90,.012); flat(star_(.030,.4,4),p,Z3.cross(dd),Z3,d,.010)
    arms(skin,w,W_('ece5ec'),g,r=(.048,.052,.086,.070)); armfrill(.58,.060,.06,.2,9,w,0)
    with T('train_'):
        for s in (-1,1):
            for q,(x,y,z,c) in enumerate(((.20,.20,.16,g),(.36,.24,.34,w))): ribbon([(V((s*(.03+x*t+.07*math.sin(t*6+q)),.13+y*t+.03*math.sin(t*8),.90+(z-.90)*t)),.012+.030*t**.6,(s*.8,.3,.25)) for t in L(0,1,11)],c,th=.008)
        bow_((0,.145,.91),(0,1,.1),.13,g,1.2)
def body_athena():
    w=W_('f2eef3'); g=W_('d3cbd8'); gd=W_('dcb35c'); gd2=W_('c98d4c'); legs(W_('ece6ec'),.94); wraps(W_('a99cae'),1.0,.46,.22,1.5); shoes(W_('a8a0ac'),W_('8d8592'),w); neck(); torso(w)
    for s in (-1,1):
        with T('low'): c,r=legc(s,.455); bow_(c+V((0,-.100,0)),(0,-1,0),.050,w,1)
    with T('gown'): skirt([(.50,0,0,.262,.226),(.64,0,0,.232,.20),(.80,0,0,.196,.164),(.90,0,0,.150,.126)],w,n=20,wob=.055); cape(.88,.20,.17,.37,2.2,g,notch=.05,wob=.07,tag='train_',point=.0); cape(.885,.50,.185,.30,2.55,w,wob=.08,tag='gown',point=-.10)
    skirt([(.905,0,0,.150,.127),(.92,0,0,.158,.134),(1.035,0,-.004,.162,.135),(1.06,0,-.006,.158,.130)],gd,n=14); 
    for a in (-1.25,-.62,.62,1.25): ribbon([(front(a,z,.008)[0],.010,(1,0,0)) for z in (.915,.98,1.05)],g,th=.008)
    p,dd=front(0,.985,.010); flat(star_(.045,.35,4),p,(1,0,0),(0,0,1),W_('fff2c8'),.012)
    for z in (.91,1.058): skirt([(z-.010,0,-.002,.163,.137),(z,0,-.002,.170,.144),(z+.010,0,-.002,.163,.137)],g,n=16)
    for i in range(4): ribbon([(front(a,z+.012*i,.010+.004*i)[0],.022,(0,.0,1)) for a,z in ((1.1,1.075),(.35,1.095),(-.25,1.13),(-.75,1.18))],w if i%2 else g,th=.010)
    for i in range(3): ribbon([(front(a,z-.03*i,.012)[0],.016,(0,0,1)) for a,z in ((1.15,.875),(.5,.835),(-.2,.775),(-.85,.70))],w if i%2 else g,th=.010)
    torus((0,-.008,1.225),.066,.010,gd,(0,-.35,1),14,5); arms(skin,skin,W_('efe9ef'),r=(.050,.050,.050,.046))
    with T('arms'):
        for s in (-1,1): sh,el,wr=ARM(s); limb([(el.lerp(wr,-.10),.064),(el.lerp(wr,.0),.082),(el.lerp(wr,.25),.066)],gd,n=8,ang=20); limb([(el.lerp(wr,.12),.064),(el.lerp(wr,.80),.064)],g,n=9); limb([(el.lerp(wr,.76),.058),(el.lerp(wr,.80),.072),(wr,.072),(wr.lerp(el,-.05),.055)],gd,n=8,ang=20)
        sh,el,_=ARM(-1)
        for i in range(3): limb([(sh.lerp(el,.02+.24*i),.030),(sh.lerp(el,.06+.24*i),.088-.006*i),(sh.lerp(el,.36+.24*i),.074-.006*i)],W_('e9e3ec') if i%2==0 else g,n=8,ang=20)
    with T('handR'): # копьё: в позе с согнутым локтем оно стоит вертикально, поэтому здесь лежит вдоль оси взгляда
        x0=.575; A=lambda y,r:(V((x0,y,1.145)),r); limb([A(.62,.014),A(-1.02,.014)],W_('f6ecec'),n=8); limb([A(.60,.020),A(.66,.030),A(.70,.014),A(.80,.002)],gd,n=8); limb([A(-.98,.020),A(-1.03,.034),A(-1.08,.022),A(-1.12,.030),A(-1.16,.014)],gd,n=8)
        for s in (-1,1): ribbon([(V((x0+s*q,y,1.145)),wd,(1,0,0)) for q,y,wd in ((.01,-1.10,.012),(.075,-1.12,.020),(.11,-1.20,.022),(.085,-1.33,.003))],gd2,th=.016); torus((x0+s*.045,-1.155,1.145),.026,.008,gd2,(0,0,1),10,5)
        rings([[V((x0+a*w_,y,1.145+b*w_*.45)) for a,b in ((1,0),(0,1),(-1,0),(0,-1))] for y,w_ in ((-1.13,.012),(-1.22,.066),(-1.30,.048),(-1.52,.002))],gd,ang=20); flat(star_(.034,.35,4),(x0,-1.22,1.145+.034),(1,0,0),(0,1,0),W_('fff4f0'),.010)
def body_ananael():
    w=W_('f4ece2'); g=W_('ddd0c4'); r=W_('d2574c'); legs(W_('efe4dc'),.9); shoes(W_('e9ddd2'),W_('c9b8ac'),w); neck(); torso(w)
    with T('gown'): scal(.62,.33,.262,.236,.20,10,.012,g); scal(.72,.50,.250,.222,.20,11,.014,w); scal(.84,.655,.200,.174,.34,11,.014,w)
    skirt([(.90,0,0,.150,.128),(.905,0,0,.158,.134),(.95,0,0,.150,.126),(.955,0,0,.136,.114)],g,n=14)
    for s in (-1,1): p,d=front(s*.95,.76,.02); bow_(p,d,.075,g,1.7)
    for z in (.99,1.03): p,d=front(.16,z,.006); ball(p,.010,g,6)
    skirt([(1.20,0,.002,.082,.072),(1.245,0,.004,.060,.056)],w,n=12); tie(r,1.19,.98); flat([(0,0),(.05,-.02),(.04,-.06),(0,-.04)],(.012,-.085,1.235),(1,.25,0),(0,-.35,1),w,.012); flat([(0,0),(.05,-.02),(.04,-.06),(0,-.04)],(-.012,-.085,1.235),(-1,.25,0),(0,-.35,1),w,.012)
    arms(w,skin,w,r=(.060,.064,.048,.046)); armfrill(.60,.050,.06,.3,9,w,1)
    with T('foreR'): c=V((.44,-.055,1.145)); box(c+V((0,-.012,0)),(.105,0,0),(0,.014,0),(0,0,.080),W_('b06a50')); box(c+V((.008,-.012,0)),(.100,0,0),(0,.010,0),(0,0,.084),W_('fbf3e6')); box(c+V((.01,-.045,.01)),(.095,0,0),(0,.013,0),(0,0,.072),W_('8a9ab8'))
def body_barakiel(): # чёрная водолазка, двубортный жилет, широкий пояс, плащ внакидку, трость
    k=W_('20232c'); d=W_('2d313c'); g=W_('454954'); gd=W_('e0b860'); w=W_('efe8e4'); ln=W_('5a5f6c'); legs(k,.98,flare=(1,.98,.98,1.06,1.16)); shoes(W_('dcd6d0'),W_('8a8690'),k); neck(); torso(k,waist=.108)
    with T('low'):
        for s in (-1,1):
            for z in (.37,.29): c,r=legc(s,z); frill(c,Matrix.Scale(-1,3,Z3),r*1.14,.085,.34,12,d)
    with T('legs'): [ribbon([(legc(s,z)[0]+V((s*.60,-.80,0)).normalized()*(legc(s,z)[1]*1.0+.004),.005,(1,0,0)) for z in (.74,.62,.52,.40)],ln,th=.006) for s in (-1,1)] # шов-лампас
    skirt([(.80,0,0,.196,.164),(.86,0,0,.176,.148),(.94,0,0,.140,.116),(.975,0,0,.132,.110)],g,n=16); skirt([(.965,0,0,.138,.116),(.98,0,0,.146,.122),(1.06,0,-.006,.170,.140),(1.13,0,-.006,.166,.132),(1.185,0,0,.128,.102),(1.20,0,0,.10,.085)],k,n=16)
    limb([((0,.004,1.185),.074),((0,.004,1.225),.064),((0,.002,1.262),.060),((0,.002,1.270),.052)],W_('17191f'),n=12) # высокий ворот
    for s in (-1,1): # лацканы и пуговицы в два ряда
        ribbon([(front(s*.30,1.175,.010)[0],.018,(1,0,0)),(front(s*.46,1.10,.012)[0],.030,(1,0,0)),(front(s*.20,1.00,.010)[0],.006,(1,0,0))],d,th=.010)
        for z in (1.00,1.045,1.09): p,_=front(s*.26,z,.008); ball(p,.0095,gd,6)
        for z in (.90,.94): p,_=front(s*.16,z,.010); flat([(-.9,.5),(.9,.5),(.9,-.5),(-.9,-.5)],p,(.020,0,0),(0,0,.016),ln,.008)
        p,dd=front(s*.34,.835,.012); flat([(0,0),(s*.060,.030),(s*.070,-.030),(s*.030,-.062)],p,(1,0,0),(0,0,1),g,.010)
    P_=[front(a,z,.016)[0] for a,z in ((-.50,1.20),(-.30,1.165),(0,1.145),(.30,1.165),(.50,1.20))]; ribbon([(p,.004,(0,0,1)) for p in P_],gd,th=.006); [ball(p+V((0,-.004,-.006)),.010,c_,6) for p,c_ in ((P_[2],W_('fff4f0')),(P_[1],W_('e8b8b4')),(P_[3],W_('e8b8b4')))]
    arms(k,k,w,d,r=(.064,.068,.088,.062))
    with T('arms'):
        for s in (-1,1):
            _,el,wr=ARM(s)
            for i in range(3): # шнуровка крестом на рукаве
                for e in (-1,1): a=el.lerp(wr,.20+.24*i); b=el.lerp(wr,.36+.24*i); ribbon([(a+V((0,-.088,e*.022)),.0045,(0,0,1)),(b+V((0,-.088,-e*.022)),.0045,(0,0,1))],ln,th=.006)
            frill(wr.lerp(el,.10),Matrix.Rotation(pi/2*s,3,'Y'),.060,.06,.34,10,d)
    pts=cape(1.17,.30,.150,.42,1.55,W_('3b3138'),notch=.10,wob=.07,lining=W_('5a4448'),point=.05)
    with T('torso'): # меховой ворот плаща, сдвинутый с плеч
        frill((0,.026,1.150),Matrix(),.140,.085,.50,15,d); frill((0,.026,1.172),Matrix(),.118,.060,.52,13,k)
    with T('handR'):
        A=lambda y,r:(V((.565,y,1.145)),r); ball(V((.565,-.085,1.145)),.040,gd,8); limb([A(-.05,.026),A(-.03,.040),A(-.005,.030)],gd,n=8); limb([A(-.01,.017),A(.62,.014)],W_('2a1c1c'),n=8); [limb([A(y,.021),A(y+.022,.021)],gd,n=8) for y in (.03,.22,.42,.59)]
def body_chaos():
    k=W_('3a3340'); d=W_('2a2530'); w=W_('ece6f0'); n_=W_('232840'); g=W_('8c8692'); legs(W_('4a434e'),.98); shoes(n_,W_('15131a'),n_)
    with T('low'):
        for s in (-1,1):
            p=[legc(s,z)[0] for z in (.50,.49,.40,.30,.215)]; limb([(p[0],.095),(p[1],.118),(p[2],.110),(p[3],.104),(p[4],.100)],n_,n=10); limb([(p[0]+V((0,0,.03)),.10),(p[0]+V((0,0,.03)),.128),(p[1]-V((0,0,.05)),.126),(p[1]-V((0,0,.05)),.10)],d,n=10)
            for z in (.25,.30,.35,.40):
                for e in (-1,1): ribbon([(legc(s,z)[0]+V((math.sin(a)*.114,-math.cos(a)*.114,dz)),.005,(0,0,1)) for a,dz in ((-.4*e,-.02),(0,0),(.4*e,.02))],W_('5a6080'),th=.006)
    torso(k); skirt([(1.12,0,-.006,.100,.123),(1.19,0,0,.084,.076),(1.25,0,.004,.060,.056)],w,n=12); neck(); belt(d,w,.86); g_=cape(.92,.26,.172,.40,2.35,k,wob=.05,tag='train_',lining=W_('5c5262'))
    cape(.30,.24,.392,.415,2.35,w,wob=.05,tag='train_'); skirt([(.90,0,0,.165,.140),(1.03,0,-.002,.166,.138),(1.13,0,-.004,.168,.132),(1.195,0,0,.128,.104)],k,n=14)
    for s in (-1,1):
        P_=[front(s*.72,1.17,.012)[0],front(s*.62,1.06,.014)[0],front(s*.55,.93,.016)[0]]; P_+=[V((s*.115,-.205,.78)),V((s*.125,-.225,.62)),V((s*.125,-.225,.56))]; ribbon([(p,w0,(1,0,0)) for p,w0 in zip(P_,(.030,.036,.038,.044,.046,.004))],d,th=.010); ribbon([(p+V((0,-.012,0)),w0,(1,0,0)) for p,w0 in zip(P_[:-1]+[V((s*.125,-.225,.585))],(.010,.014,.015,.017,.018,.002))],w,th=.008)
    p,_=front(0,1.045,.026); ribbon([(front(-.5,1.18,.014)[0],.005,(1,0,0)),(p+V((0,0,.04)),.005,(1,0,0)),(front(.5,1.18,.014)[0],.005,(1,0,0))],w,th=.006); cross(p,(1,0,0),(0,0,1),.036,w)
    arms(k,k,w,g,r=(.062,.066,.076,.068))
    with T('arms'):
        for s in (-1,1): _,el,wr=ARM(s); limb([(wr.lerp(el,.14),.070),(wr.lerp(el,.12),.086),(wr.lerp(el,.0),.086),(wr.lerp(el,-.02),.07)],W_('8cc49c'),n=9)
def body_kamila(): # автор дизайна не дал: мантия паломницы, под которой спрятаны крылья
    w=W_('f1e9ee'); m=W_('8e7ba6'); md=W_('6d5b88'); g=W_('e3c58a'); legs(w,.9); shoes(W_('d9cfdc'),W_('a99cb0'),w); neck(); torso(w)
    with T('gown'): skirt([(.20,0,.01,.285,.255),(.42,0,.005,.255,.225),(.66,0,0,.226,.196),(.82,0,0,.190,.160),(.93,0,0,.138,.116)],w,n=24,wob=.04)
    skirt([(.90,0,0,.150,.127),(.93,0,0,.158,.134),(.96,0,0,.145,.121)],g,n=14); arms(w,w,skin,g,r=(.056,.060,.082,.076)); cape(1.14,.10,.172,.46,2.45,m,wob=.05,lining=md); skirt([(.99,0,0,.262,.214),(1.08,0,0,.226,.178),(1.17,0,0,.158,.126),(1.235,0,.01,.090,.088)],m,n=18,wob=.03); p,d=front(0,1.14,.020); flat(star_(.046,.38,4),p,(1,0,0),(0,0,1),g,.014); bow_(p+V((0,.008,-.01)),d,.085,md,1.4)
def body_grad(): # выпускной: белая рубашка с закатанными рукавами, две белые ленты, чёрный корсет и широкие ярусные брюки, бутоньерка на запястье
    k=W_('2a282e'); d=W_('37343c'); e_=W_('1d1b20'); w=W_('f3eff6'); g=W_('cfc8da'); p_=W_('6c6076'); legs(W_('201e23'),.9); shoes(W_('18161b'),W_('0f0d11'),k,sc=1.0)
    with T('legs'):
        for s in (-1,1):
            for z0,z1,r0,r1,m in ((.42,.20,.128,.172,k),(.60,.37,.124,.160,d),(.81,.55,.120,.150,k)): # ярусы от нижнего к верхнему
                n=20; rs=[]
                for i in range(4): t=i/3; z=z0+(z1-z0)*t; c0,_=legc(s,z); r=r0+(r1-r0)*t**.8; rs.append([c0+V((math.cos(2*pi*j/n)*r*(1+.045*t*math.cos(j*pi*.9+s))*(1 if math.cos(2*pi*j/n)*s>0 else .80),math.sin(2*pi*j/n)*r*(1+.05*t*math.cos(j*pi)),(-.014*t*math.cos(j*pi*.8)))) for j in range(n)])
                solid(rings(rs,m,caps=False,ang=28),.010)
    with T('foot'): [ball((s*.160,-.172,.085),.020,W_('f0c4c8'),7,.4) for s in (-1,1)]
    neck(); torso(k,w); skirt([(.855,0,0,.170,.146),(.87,0,0,.166,.142),(.94,0,0,.142,.118),(1.01,0,-.002,.150,.126),(1.03,0,-.004,.158,.132)],k,n=16)
    for z in (.885,.91): skirt([(z-.008,0,0,.170-(z-.885)*.3,.146-(z-.885)*.3),(z,0,0,.176-(z-.885)*.3,.152-(z-.885)*.3),(z+.008,0,0,.168-(z-.885)*.3,.144-(z-.885)*.3)],p_,n=16)
    with T('gown'):
        for a0,a1,zt,zb,m in ((.55,2.9,.90,.60,d),(-.55,-2.9,.90,.60,d),(.35,1.9,.905,.70,k),(-.35,-1.9,.905,.70,k)): # баска по бокам и сзади
            n=12; g_=[]
            for i in range(5):
                t=i/4; r=.168+.100*t**.8
                for j in range(n+1): a=-pi/2+a0+(a1-a0)*j/n; q=r*(1+.07*t*math.cos(j*pi*.9)); g_.append(V((q*math.cos(a),q*.90*math.sin(a),zt+(zb-zt)*t*(.62+.38*math.sin(pi*(.15+.75*j/n))))))
            solid(mesh(g_,[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(4) for j in range(n)],m,ang=30),.010)
    for z in (.965,1.0): q,_=front(0,z,.006); ball(q,.011,W_('d8d0e0'),6)
    q,dd=front(0,.915,.016); bow_(q,dd,.085,p_,.1)
    with T('gown'): [ribbon([(q+V((s*.012,-.006,0)),.012,(1,0,0)),(V((s*.030,-.185,.80)),.016,(1,0,0)),(V((s*.040,-.205,.66)),.018,(1,0,0)),(V((s*.046,-.210,.58)),.002,(1,0,0))],m,th=.008) for s,m in ((-1,p_),(1,d))]
    skirt([(1.10,0,-.006,.158,.128),(1.15,0,-.004,.142,.112),(1.19,0,0,.108,.086),(1.205,0,.002,.090,.074)],w,n=14); skirt([(1.196,0,.002,.100,.082),(1.206,0,.002,.106,.088),(1.214,0,.002,.092,.076)],g,n=14)
    for s in (-1,1): # длинные белые ленты-галстуки с острыми концами
        P_=[front(s*.50,1.185,.014)[0],front(s*.44,1.10,.016)[0],front(s*.40,1.00,.016)[0],front(s*.42,.92,.026)[0],V((s*.082,-.205,.80)),V((s*.092,-.226,.69)),V((s*.094,-.230,.625))]
        for wd,dy,m in ((1,0,g),(.66,-.010,w)): ribbon([(p+V((0,dy,0)),x*wd,(1,0,0)) for p,x in zip(P_,(.020,.026,.029,.032,.038,.042,.003))],m,th=.008)
    torus((0,.004,1.236),.048,.008,e_,n=14,m=5); bow_((0,-.052,1.228),(0,-1,0),.050,e_,1.5)
    arms(w,skin,skin,None,r=(.064,.070,.050,.044))
    with T('arms'):
        for s in (-1,1): sh,el,wr=ARM(s); limb([(sh.lerp(el,.74),.064),(sh.lerp(el,.74),.084),(sh.lerp(el,1.02),.086),(sh.lerp(el,1.02),.060)],g,n=10); limb([(sh.lerp(el,.80),.088),(sh.lerp(el,.95),.089)],w,n=10)
    with T('foreL'): # бутоньерка
        _,el,wr=ARM(-1); b_=wr.lerp(el,.14); torus(b_,.052,.008,W_('e8c8d0'),(1,0,0),12,5); o=V((0,-.96,.28)).normalized(); x=V((1,0,0)); y=o.cross(x)
        for c0,r,n in ((b_+o*.058,.062,7),(b_+o*.050+V((-.075,0,-.03)),.036,5)):
            for lay,(rr,nn,m) in enumerate(((r,n,W_('f0bcc4')),(r*.66,n-2,W_('f8d2d6')),(r*.34,4,W_('e8a0b0')))):
                for i in range(nn): a=2*pi*i/nn+lay*.4; d_=x*math.cos(a)+y*math.sin(a); ball(c0+d_*rr*.62+o*.012*lay,rr*.44,m,6,.8)
        for a in (.5,2.4,4.0,5.4): d_=x*math.cos(a)+y*math.sin(a); ribbon([(b_+o*.045+d_*.030,.004,o.cross(d_)),(b_+o*.050+d_*.075,.020,o.cross(d_)),(b_+o*.044+d_*.118,.002,o.cross(d_))],W_('7ca084'),th=.008)
BODY=dict(grad=body_grad,girl=body_girl,boy=body_boy,kronos=body_kronos,minerva=body_minerva,athena=body_athena,ananael=body_ananael,barakiel=body_barakiel,chaos=body_chaos,kamila=body_kamila,guard=lambda:body_boy(coat='f0e9e4',sh='fbf6f2',dk='d8b060',tr='d9d2dc',bt='efe8ea',gl='e9e2e6',cp='a8b4dc',tc='d8b060'))
# ——— голова ———
def head():
    TAG[0]='head'; rs=[];uv=[];n=14
    for z,rx,yf,yb in prof:
        r=[]
        for q in range(n):
            p=sk(2*pi*q/n-pi/2,z)
            if q==0 and .05<z<.12: p.y-=.014
            r.append(p); uv.append(((p.x/.43+.5) if p.y<-.02 else (.01 if p.x<0 else .99),(z+.08)/.43))
        rs.append(r)
    rings(rs,face,uv=uv,ang=50)
def capo(mat,k=1.07):
    with T('head'):
        rs=[[TOP.lerp(sk(-pi/2+2*pi*q/24,.494,k),.1) for q in range(24)]]+[[sk(-pi/2+2*pi*q/24,.494+(hl(-pi/2+2*pi*q/24)-.494)*t,k) for q in range(24)] for t in (.06,.2,.45,.7,1)]; rings(rs,mat,ang=40); limb([(TOP+V((0,0,-.05)),.085),(TOP+V((0,0,-.012)),.072),(TOP+V((0,0,.006)),.030)],mat,n=9)
def spike(f,z,ln,mat,w=.05,lift=.35,bend=0): # торчащая прядь
    with T('head'):
        p=sk(f,z,1.10); o=V((math.cos(f),math.sin(f),0)); d=(o*(1-lift)+Z3*lift).normalized(); s_=Z3.cross(o).normalized(); limb([(p-d*.05,w*.9),(p+d*ln*.25,w),(p+d*ln*.65+s_*bend*.5-Z3*ln*.05,w*.62),(p+d*ln+s_*bend-Z3*ln*.16,w*.06)],mat,n=5,flat=.55,up=o,ang=20)
def hairdo(c,c2=None,back=.60,side=.47,fr='spiky',wave=.040,swing=.34,flare=.0,soft=True,dens=1,tufts=0,topk=1.10,seed=3,sidek=1.46,nb=3,sl=1):
    global hair,FL,R
    import random; R.seed(seed); hair=c; capo(c); TAG[0]='hair'; a=.45
    FL=PF(psc,SEP,wave,14.5,lambda f,d:-.075*smooth(.02,.36,d)*(1 if math.sin(f)<0 else .55)+flare*d,swing,push); FL.side=-1; FL.soft=soft
    n=lambda l:max(8,int(8+22*l))
    if c2: hair=c2; sym(2,nb,back*.92,back*1.04,1.06,.58,n(back),.98,1.0); hair=c
    else: sym(2,nb,back*.94,back*1.08,topk,.58,n(back),.98,1.0)
    if back>.2: sym(2,nb,back*.66,back*.86,topk+.14,.5,n(back),.98,.95)
    sym(1,nb,min(back*.5,.30)*.8,min(back*.5,.30)*1.1+.02,topk+.30,.45,10,.93,.92); lock(pi/2,.30,SEP+back*.9,1.05,a=.5,n=n(back)); FL.soft=False
    B_={'spiky':(((-.62,.24,.155),(-.18,.19,.235),(.20,.17,.225),(.58,.22,.16)),((-.80,.20,.085),(-.385,.215,.185),(.01,.17,.130),(.36,.165,.20),(.74,.20,.09))),
        'straight':(((-.66,.20,.20),(-.33,.20,.215),(0,.20,.215),(.33,.20,.215),(.66,.20,.20)),((-.82,.16,.12),(-.5,.20,.205),(-.17,.20,.212),(.17,.20,.212),(.5,.20,.205),(.82,.16,.12))),
        'part':(((-.70,.24,.16),(-.36,.20,.26),(.36,.20,.26),(.70,.24,.16)),((-.84,.20,.05),(-.52,.20,.16),(-.16,.15,.30),(.16,.15,.30),(.52,.20,.16),(.84,.20,.05))),
        'side':(((-.66,.22,.20),(-.30,.20,.27),(.10,.22,.20),(.50,.24,.15)),((-.84,.18,.10),(-.48,.20,.235),(-.08,.20,.215),(.28,.22,.155),(.70,.22,.08))),
        'none':((),()),
        'eye':(((-.66,.22,.18),(-.26,.20,.25),(.12,.24,.16),(.50,.26,.11)),((-.82,.20,.09),(-.44,.20,.20),(.02,.20,.18),(.34,.26,.075),(.70,.24,.05)))}[fr]
    sh={'part':lambda f0:(lambda t:(.16 if f0>F0 else -.16)*t*t),'side':lambda f0:(lambda t:.30*t*t),'eye':lambda f0:(lambda t:.18*t*t)}.get(fr,spread)
    for lay,k in zip(B_,(1.13,1.22)):
        for f,h,z in lay: lock(F0+f,h*1.04,zs(z),k,a=.82 if fr=='straight' else .42,shift=sh(F0+f) if fr!='straight' else None,n=8)
    if side:
        for s in (-1,1): lock(F0+s*1.16,.18*sl,SEP+side,sidek,a=.55,n=n(side),th=.055); lock(F0+s*1.43,.10*sl,SEP+side*.72,sidek,a=.5,n=n(side)-2,th=.045); lock(F0+s*.92,.08,SEP+side*.55,1.44,a=.5,n=9,th=.045)
    for i in range(tufts): f=pi/2+(i+.5-tufts/2)*2*pi/tufts*.86; spike(f,.20+.17*((i*7)%3)/2,.15+.04*((i*5)%3),c,.062,-.42+.22*(i%2),.03*(-1)**i)
    TAG[0]='head'
def halo_(c='fff6e6',tilt=(.2,.34),r=.375,w=.011): # тонкий нимб школьников
    with T('halo'):
        q=Matrix.Rotation(tilt[0],3,'Y')@Matrix.Rotation(tilt[1],3,'X'); hx=V(rig.HC); rs=[]
        for i in range(17): o=q@V((math.cos(pi*i/8),math.sin(pi*i/8),0)); u=q@Z3; p=hx+o*r; rs.append([p+o*w,p+u*w,p-o*w,p-u*w])
        rings(rs,halo,caps=False); star(hx+q@V((r*math.cos(-.6),r*math.sin(-.6),0)),.050)
def crownhalo(mat,mat2,full=False): # лучевой нимб богов за головой
    with T('halo'):
        c=V((0,.30,1.62)); X=V((1,0,0)); Y=V((0,.16,1)).normalized()
        if full: X=V((.96,0,-.26)); Y=V((.26,.3,.90)).normalized(); c=V((-.05,.30,1.84))
        r=.40 if not full else .24; A=[i*2*pi/30 for i in range(31)] if full else None
        for seg in ([A] if full else [[pi/2-.42-(2.6)*i/16 for i in range(17)],[pi/2+.42+2.6*i/16 for i in range(17)]]):
            rs=[]; n=X.cross(Y)
            for i,a in enumerate(seg): w=(.042 if full else .060*math.sin(pi*(.10+.84*i/16))**.6); o=X*math.cos(a)+Y*math.sin(a); p=c+o*r; rs.append([p+o*w,p+n*.022,p-o*w*.7,p-n*.022])
            rings(rs,mat,caps=not full,ang=25)
        sp=[(a*pi/6+.2,.07+.05*(a%2),.014) for a in range(12)]+[(.62,.40,.022),(.62+pi,.38,.022)] if full else [(pi/2+s*a,l,w) for s in (-1,1) for a,l,w in ((.50,.46,.050),(.74,.36,.034),(1.08,.40,.044),(1.62,.26,.044),(2.45,.20,.036))]
        for a,l,w in sp: o=X*math.cos(a)+Y*math.sin(a); t=X*-math.sin(a)+Y*math.cos(a); n=X.cross(Y); b=c+o*(r+.01); rings([[b+t*w,b+n*.02,b-t*w,b-n*.02],[b+o*l+t*.001,b+o*l+n*.001,b+o*l-t*.001,b+o*l-n*.001]],mat2,ang=20)
def pt(f,z,k=1.45): # точка на поверхности причёски и наружная нормаль
    p=sk(F0+f,z,k); return p,V((p.x,p.y*1.0,0)).normalized()
def hbow(f,z,L_,mat,k=1.42,tail=1.2): p,o=pt(f,z,k); bow_(p,o,L_,mat,tail)
def hstar(f,z,r,mat,k=1.42,n=5,kk=.45): p,o=pt(f,z,k); flat(star_(r,kk,n),p,Z3.cross(o),Z3,mat,.022)
def clip(f,z,mat,k=1.36,n=2):
    p,o=pt(f,z,k); x=Z3.cross(o)
    for i in range(n): box(p+Z3*(.034*i),x*.048,o*.010,Z3*.010,mat)
def glasses(mat,y=-.292,r=.066,heart=None,z=1.398):
    with T('head'):
        for s in (-1,1):
            if heart:
                pts=[(.0,-.9),(.55,-.35),(.95,.15),(.85,.62),(.45,.78),(.0,.42),(-.45,.78),(-.85,.62),(-.95,.15),(-.55,-.35)]; c=V((s*.092,y,z)); Y=V((0,.28,1)).normalized(); flat([(a*r*1.28,b*r*1.28) for a,b in pts],c,(1,0,0),Y,mat,.022); flat([(a*r*.92,b*r*.92) for a,b in pts],c+V((0,-.014,.0)),(1,0,0),Y,heart,.012)
            else: torus((s*.100,y,z),r,.007,mat,(0,1,0),16,5,.86)
            limb([(V((s*(.165 if not heart else .20),y+.01,z+.01)),.007),(V((s*.245,-.10,z+.02)),.007)],mat,n=5)
        limb([((-.036,y-.006,z+.008),.007),((0,y-.014,z+.016),.007),((.036,y-.006,z+.008),.007)],mat,n=5)
def curl(f,z0,ln,mat,r=.050,R_=.045,turns=3,tag=None,k=1.45): # локон-спираль
    p,o=pt(f,z0,k); s='R' if p.x>0 else 'L'
    with T(tag or 'lock'+s):
        m=int(turns*9); limb([(p+o*.02+V((R_*math.cos(2*pi*turns*i/m)*min(1,i/4),R_*math.sin(2*pi*turns*i/m)*min(1,i/4),-ln*i/m)),r*(1-.75*max(0,(i/m-.7)/.3))) for i in range(m+1)],mat,n=6)
def braid(f,z0,ln,mat,r=.045,tag=None,k=1.45):
    p,o=pt(f,z0,k); s='R' if p.x>0 else 'L'; n=int(ln/.055)
    with T(tag or 'lock'+s):
        for i in range(n): c=p+V((.018*(-1)**i,-.01,-.055*i)); limb([(c+V((.022*(-1)**i,0,.040)),r*.35),(c+V((.012*(-1)**i,0,.01)),r*(1.05-.4*i/n)),(c+V((-.020*(-1)**i,0,-.036)),r*.4)],mat,n=6)
        c=p+V((0,-.01,-.055*n)); torus(c,.020,.010,W_('e8dcc8'),n=8,m=5); limb([(c,.018),(c-Z3*.05,.040),(c-Z3*.13+V((.02,0,0)),.004)],mat,n=6)
def ptail(c,ln=.95,w=1): # хвост
    global hair2; hair2=c; from types import SimpleNamespace
    g=globals(); tie_=V(rig.TIE); g['tie']=tie_
    for n in tree_.body:
        if isinstance(n,ast.FunctionDef) and n.name in('tail','tress'): exec(ast.unparse(n).replace('.98',str(round(.98*ln,3))),g)
    with T('tail_'):
        limb([(tie_+V((0,-.11,-.03)),.07),(tie_+V((0,.02,.005)),.055)],c,n=9); limb([(tail(t),girth(t)*.8*w) for t in (0,.05,.11,.18,.28,.40,.52,.64,.74,.82)],c,n=8)
        for q in range(7): th=pi/2+2*pi*q/7; tress(th,(1.0,.90,.97,.84,.93,.86,.96)[q],.070*w,.10*math.cos(th),n=18)
def wing_head(w1,w2,k=1): 
    g=globals(); g['wing'],g['feath']=w1,w2; exec(WS,dict(g))
def over(f,z,d=.118,up=.05): p=sk(f,min(.494,max(0,z)),1.10); o=V((p.x,p.y,0)).normalized(); return p+o*d+V((0,0,up))
def helmet(mat,crest=None,g=None):
    with T('head'):
        rs=[]
        for t in (0,.12,.35,.65,1): 
            r=[]
            for q in range(25):
                f=-pi/2+2*pi*q/24; c=abs((f+pi/2+pi)%(2*pi)-pi); zl=.36 if c<.62 else .36-.33*min(1,(c-.62)/.25) if c<1.5 else .03+.0*c; r.append((TOP+V((0,0,.085))).lerp(over(f,.470),.12+.88*t/.12)+V((0,0,.02*(1-t/.12))) if t<=.12 else over(f,.470+(zl-.470)*(t-.12)/.88))
            rs.append(r)
        solid(rings([r[:-1] for r in rs],mat,caps=False,ang=40),.022,1); mesh(rs[0][:-1],[tuple(range(24))],mat)
        if g: [torus(over(-pi/2+s*1.30,.30,.125),.040,.012,g,(1,0,0),10) for s in (-1,1)]
        if crest:
            N=14; v=[]
            for i in range(N+1): a=-.62+2.75*i/N; d=V((0,-math.cos(a+.55),math.sin(a+.55))); c=V((0,.02,1.52)); base=c+V((0,d.y*.350,d.z*.325)); h=.13*(1-.35*(i/N)); v+=[base+V((-.030,0,0)),base+d*h+V((-.036,0,0)),base+d*(h+.02),base+d*h+V((.036,0,0)),base+V((.030,0,0))]
            f=[(i*5+j,i*5+(j+1)%5,(i+1)*5+(j+1)%5,(i+1)*5+j) for i in range(N) for j in range(5)]+[(4,3,2,1,0),tuple(N*5+j for j in range(5))]; mesh(v,f,crest,ang=28)
c=W_
def h_guard(): hairdo(c('c8a878'),back=.06,side=.06,fr='side',wave=.02,soft=False,sidek=1.3); helmet(c('f2ecf2'),None,c('e0b860'))
def h_blond(): hairdo(c('e6d0c4'),back=.10,side=.12,fr='eye',wave=.03,flare=.5,soft=False,tufts=7,sidek=1.4); spike(pi/2+2.6,.47,.20,c('d8bcae'),.06,.5,.08)
def h_violet(): hairdo(c('7a4a80'),c('b06a86'),back=.16,side=.18,fr='part',wave=.05,flare=.9,soft=False,tufts=5); hbow(1.9,.27,.11,c('f2eef2')); ball(pt(-.62,.30,1.44)[0],.024,c('c8443c'),7); ball(pt(-.82,.27,1.44)[0],.024,c('c8443c'),7); clip(-.72,.335,c('5c8a4c'),1.42,1)
def h_crow(): hairdo(c('2a262c'),c('a82e34'),back=.20,side=.24,fr='eye',wave=.05,flare=.6,soft=False,tufts=6); clip(-.42,.33,c('c0362e'),1.34,2)
def h_star(): hairdo(c('3a50b8'),c('43307c'),back=.05,side=.05,fr='side',wave=.03,flare=.6,soft=False,tufts=8,sidek=1.34); hstar(.95,.36,.060,c('6a4cc8'),1.44)
def h_dusk():
    hairdo(c('2e2a2e'),back=.44,side=.42,fr='part',wave=.05,swing=.25,flare=.1,tufts=6)
    with T('head'): [flat(star_(.026,.45),V((s*.262,-.06,1.30-.05*i)),(1,0,0),(0,0,1),c('f0b848'),.010) for s in (-1,1) for i in (0,1)]
def h_curly(): hairdo(c('4a3c40'),back=.14,side=.14,fr='spiky',wave=.07,swing=.5,flare=.5,soft=False,tufts=9)
def h_leila(): hairdo(c('dcb884'),c('c49c6c'),back=.66,side=.52,fr='part',wave=.035,swing=.25); glasses(c('d0508c'),-.315,.070,c('8a3a5c'),1.645)
def h_lelual(): hairdo(c('3c3474'),c('584090'),back=.46,side=.40,fr='side',wave=.075,swing=.60,sl=1.15); ptail(c('3c3474'),.55,1.05); [curl(s*1.30,.10,.50,c('4a3c88'),.045,.050,2.6) for s in (-1,1)]; hbow(pi,.43,.16,c('a6e4d8'),1.36,.7); hbow(-1.35,.25,.075,c('f0fbf8'),1.58,.5)
def h_gezaria(): hairdo(c('2e2a30'),back=.78,side=.20,fr='straight',wave=.008,swing=.04,sidek=1.30); clip(-.92,.27,c('3c6ce0'),1.34,2)
def h_pale(): hairdo(c('d8c2ae'),c('c0a692'),back=.84,side=.50,fr='side',wave=.065,swing=.45); hstar(-.7,.33,.03,c('fff6ee'),1.40,4,.35); hstar(.2,.37,.024,c('fff6ee'),1.36,4,.35)
def h_blue(): hairdo(c('3a54b4'),c('5a3a9c'),back=.14,side=.12,fr='spiky',wave=.03,swing=.2,flare=.2,soft=False); spike(-pi/2,.47,.16,c('3a54b4'),.05,.7,.06)
def h_duo(): hairdo(c('a8a4ac'),c('3a343c'),back=.74,side=.34,fr='part',wave=.06,swing=.45); [curl(s*1.12,.16,.50,c('b8b4bc'),.042,.045,2.6) for s in (-1,1)]; hstar(-.8,.36,.040,c('5c565e'),1.42)
def h_wine(): hairdo(c('4a3a4c'),back=.86,side=.66,fr='part',wave=.014,swing=.10)
def h_azazel():
    hairdo(c('2c2828'),back=.82,side=.50,fr='part',wave=.05,swing=.28,tufts=4)
    with T('head'): [torus((s*.255,-.05,1.31),.030,.008,c('ecc04c'),(1,0,0),10,5) for s in (-1,1)]
def h_rafael(): hairdo(c('56386c'),c('8a3c5c'),back=.40,side=.34,fr='part',wave=.07,swing=.55); [curl(s*1.25,.14,.42,c('6a4480'),.046,.045,2.4) for s in (-1,1)]; p,o=pt(-1.15,.34,1.50); ball(p,.050,c('a03848'),8,.9); hbow(-1.15,.27,.085,c('f2e6ee'),1.56,1.6); spike(-pi/2+.5,.46,.22,c('56386c'),.05,.55,.10)
def h_adimus(): hairdo(c('2c4a68'),c('20364e'),back=.24,side=.22,fr='spiky',wave=.04,flare=.6,soft=False,tufts=9); glasses(c('d8dce4'))
def h_ramael(): hairdo(c('a8b878'),c('7c7c4c'),back=.80,side=.56,fr='side',wave=.05,swing=.35); hbow(-1.25,.28,.090,c('e88c84'),1.50,1.3); hstar(-.8,.38,.03,c('5c8a5c'),1.40)
def h_ananael():
    hairdo(c('dc7c3c'),c('c05c34'),back=.16,side=.18,fr='side',wave=.05,swing=.4,flare=.2)
    for s in (-1,1): [curl(s*(1.55+.28*i),.10,.44-.06*i,c('e88c48'),.052,.055,2.4) for i in range(3)]; hbow(s*1.5,.12,.085,c('fbf4ec'),1.62,1)
    glasses(c('8a4a3c')); 
    with T('head'): [ball(sk(pi/2+a,.43,1.20)+V((0,-.06,.05)),.030,c('fbf0e6'),6) for a in L(-1.9,1.9,10)]
def h_kronos(): hairdo(c('3a3036'),c('5a5870'),back=.22,side=.62,fr='eye',wave=.035,swing=.25,flare=.4,tufts=8,sl=1.1); ptail(c('3a3036'),.62,.8); wing_head(c('3e353a'),c('2c262a')); crownhalo(c('332a2e'),c('332a2e'),True)
def h_minerva():
    hairdo(c('c0a4a0'),c('9c7c80'),back=.86,side=.46,fr='side',wave=.030,swing=.22); pw=c('fbf6fa'); crownhalo(c('f4f0f8'),c('e4dff0'))
    for i in range(13): a=-1.25+2.5*i/12; ball(sk(F0+a,.36-.05*math.cos(a*1.2),1.33),.013,pw,6)
    for a,z,r in ((-1.15,.34,.075),(-.95,.25,.045),(.10,.44,.050),(1.1,.37,.05)): hstar(a,z,r,pw,1.50,4,.32)
    with T('lockL'): [ball(pt(-1.25,.24-.045*i,1.64)[0],.012,pw,6) for i in range(9)]; p,_=pt(-1.25,-.18,1.64); flat(star_(.045,.32,4),p,(1,0,0),Z3,pw,.018)
    with T('halo'):
        for x,z,s in ((-.34,1.84,.075),(.34,1.86,.070),(.41,1.66,.045),(-.28,1.66,.040)):
            for e in (-1,1): flat([(0,-.15*s/.075*.1),(e*s*.9,s*.95),(e*s*1.25,s*.35),(e*s*.85,-.25*s),(e*s*.6,-s*.8),(0,-s*.25)],(x,.20,z),(.95,-.25*e,0),(0,.1,1),pw,.010)
def h_athena(): hairdo(c('4a3640'),c('2e2428'),back=.66,side=.10,fr='straight',wave=.05,swing=.30,topk=1.0,sidek=1.2); [braid(s*1.02,.06,.50,c('3c2e34'),.050,k=1.50) for s in (-1,1)]; helmet(c('f2eef4'),c('b0444a'),c('d8d0dc')); wing_head(c('f6f2f8'),c('d9d2e2')); crownhalo(c('f4f0f8'),c('e4dff0'))
def h_chaos(): hairdo(c('efe8f0'),c('d9cede'),back=.16,side=.18,fr='spiky',wave=.045,flare=.5,soft=False,tufts=10); hstar(-1.1,.36,.070,c('f6dfe8'),1.52); hstar(.95,.47,.070,c('fffdfa'),1.44)
def h_barakiel():
    hairdo(c('e6dcc0'),c('ccbd98'),back=.50,side=.44,fr='side',wave=.070,swing=.50); glasses(c('8a5a4c')); [hstar(a,z,.030,c('fffaf0'),1.44,5,.6) for a,z in ((-1.2,.30),(-.8,.38),(.9,.36))]
def h_kamila():
    hairdo(c('3a2e48'),back=.30,side=.44,fr='part',wave=.045,swing=.3,sidek=1.24,topk=1.02)
    with T('head'): # капюшон
        rs=[]
        for t in L(0,1,7):
            r=[]
            for q in range(21): f=pi/2+2.32*(-1+2*q/20); p=over(f,.46*(1-t),.150+.02*t,.07*(1-t)); k_=1-.62*(1-t)**4; r.append(V((p.x*k_,p.y*k_+.02*(1-t),p.z+.10*(1-k_)-.02*t)))
            rs.append(r)
        n=21; solid(mesh([p for r in rs for p in r],[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(7) for j in range(n-1)]+[tuple(range(n))],c('8e7ba6'),ang=40),.03)
exec(compile(open('hair2.py').read(),'hair2.py','exec'))
NOHALO={'kronos','minerva','athena','chaos','kamila','guard'}
def wings(kind):
    global LAY,feath,tipc,wing,TS
    v=[V((r*math.cos(a),r*math.sin(a)+.02,z)) for z,r in ((1.1,.16),(.9,.19),(.3,.33)) for a in L(0,pi,10)]; TS=BVHTree.FromPolygons(v,[(i*11+j,i*11+j+1,(i+1)*11+j+1,(i+1)*11+j) for i in (0,1) for j in range(10)])
    wing,feath,tipc=(c('b9b7c2'),c('9d99a8'),c('85808f')) if kind=='grey' else (c('f2eef6'),c('dad2e4'),c('c4bad2')); LAY=kind!='angel'
    for s in (-1,1):
        if kind=='angel': bwing(s,V((s*.055,.125,1.07)),.80,.92,-12,(wing,feath),.0,.30)
        else: bwing(s,V((s*.050,.125,.975)),.86,1.02,-42,(feath,tipc),.0,.42); bwing(s,V((s*.050,.125,1.085)),1.12,1.36,0,(wing,feath),.060,.16)
for a in ARGS:
    k,n=a.split(':'); reset()
    if k=='body': BODY[n]()
    elif k=='head':
        head(); globals()['h_'+n]()
        if n not in NOHALO: halo_()
    elif k=='acc': globals()['acc_'+n]()
    else: wings(n)
    par={o.name for o,_,_ in PARTS}; rig.pack(f'{DST}/{k}_{n}.ppr',[o for o in ALL if o.name not in par],TAGS,PARTS)

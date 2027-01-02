import bpy,math,random,sys
from mathutils import Vector as V, Matrix
import os; POSE=os.environ.get('POSE','T'); TP=POSE=='T'; OPEN=float(os.environ.get('WINGS','0')); OUT=sys.argv[1]; VIEW=sys.argv[2]; Q=int(sys.argv[3]); pi=math.pi; R=random.Random(3)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; D=bpy.data
rgb=lambda h:tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)); mats={}
def M(n,c,img=None,alpha=False,emit=0):
    if n in mats: return mats[n]
    m=D.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes;l=m.node_tree.links;b=N['Principled BSDF']; b.inputs['Roughness'].default_value=.75; b.inputs['Specular IOR Level'].default_value=.18; b.inputs['Base Color'].default_value=(*rgb(c),1)
    if img:
        t=N.new('ShaderNodeTexImage'); t.image=D.images.load(img); t.interpolation='Linear'; t.extension='REPEAT' if alpha else 'EXTEND'
        l.new(t.outputs['Alpha'],b.inputs['Alpha']) if alpha else l.new(t.outputs['Color'],b.inputs['Base Color'])
    if emit: b.inputs['Emission Color'].default_value=(*rgb(c),1); b.inputs['Emission Strength'].default_value=emit
    mats[n]=m; return m
import os; P=os.getcwd()+'/'; exec(open('kit.py').read()); from mathutils.bvhtree import BVHTree; import numpy as np
hair=M('hair','2c2338'); skin=M('skin','e2bad0'); face=M('face','ffffff',P+'face_p.png'); rust=M('rust','b0654c'); rust2=M('rust2','c98468'); cream=M('cream','fbe6da'); dark=M('dark','4a2c36'); boot=M('boot','d9cfe6'); sole=M('sole','bdaccb'); wing=M('wing','ece7f4'); gold=M('gold','f0c060'); sand=M('sand','ffdc80',emit=1); lace=M('lace','ffeef0',P+'lace.png',True); halo=M('halo','fff0c8',emit=.9)
HEAD=[];ALL=[]
def mesh(v,f,mat,uv=None,ang=48,head=False):
    me=D.meshes.new('m'); me.from_pydata([tuple(p) for p in v],[],f); me.update(); o=D.objects.new('m',me); S.collection.objects.link(o); me.materials.append(mat)
    for p in me.polygons: p.use_smooth=True
    if uv:
        L=me.uv_layers.new(name='UV')
        for p in me.polygons:
            for li in p.loop_indices: L.data[li].uv=uv[me.loops[li].vertex_index]
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); me.set_sharp_from_angle(angle=math.radians(ang)); ALL.append(o); (HEAD.append(o) if head else None); return o
def rings(rs,mat,caps=True,**k):
    n=len(rs[0]); v=[p for r in rs for p in r]; f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rs)-1) for j in range(n)]
    if caps: f+=[tuple(range(n-1,-1,-1)),tuple(range((len(rs)-1)*n,len(rs)*n))]
    return mesh(v,f,mat,**k)
def limb(pts,mat,n=7,flat=1,up=V((.02,-1,.013)),**k): # pts: (точка, радиус)
    rs=[]
    for i,(p,r) in enumerate(pts):
        p=V(p); a=V(pts[max(i-1,0)][0]); b=V(pts[min(i+1,len(pts)-1)][0]); T=(b-a).normalized(); w=T.cross(up).normalized(); h=w.cross(T); rs.append([p+w*math.cos(2*pi*j/n)*r+h*math.sin(2*pi*j/n)*r*flat for j in range(n)])
    return rings(rs,mat,**k)
def skirt(zs,mat,n=11,wob=.0,**k): return rings([[V((cx+rx*(1+wob*(-1)**j*t)*math.cos(2*pi*j/n),cy+ry*(1+wob*(-1)**j*t)*math.sin(2*pi*j/n),z)) for j in range(n)] for (z,cx,cy,rx,ry),t in zip(zs,[i/(len(zs)-1) for i in range(len(zs))])],mat,**k)
def lacer(c,rx,ry,dz,out,n,rep,mtx=None,ph=0):
    v=[];uv=[];f=[]; T=mtx or Matrix()
    for i in range(2):
        for j in range(n+1): a=2*pi*j/n+ph; k=1+out*i*(1+.25*(-1)**j); v.append(V(c)+T@V((rx*k*math.cos(a),ry*k*math.sin(a),-dz*i*(1+.18*(-1)**j)))); uv.append((j/n*rep,.97-.94*i))
    for j in range(n): f.append((j,j+1,j+n+2,j+n+1))
    return mesh(v,f,lace,uv=uv,ang=180)
def ribbon(pts,mat,head=False,th=.018): # (точка, полуширина, направление ширины)
    rs=[]
    for i,(p,w,d) in enumerate(pts):
        p=V(p); d=V(d).normalized(); a=V(pts[max(i-1,0)][0]); b=V(pts[min(i+1,len(pts)-1)][0]); n=(b-a).cross(d).normalized()*th*min(1,w/.05); rs.append([p-d*w,p+n,p+d*w,p-n])
    return rings(rs,mat,head=head,ang=35)
# ——— ноги по «Принцессе» (толстые), одежда Ноны: чулки, гетры, кеды на платформе ———
def shoe(ankle,d,up=V((0,0,1)),sc=1,s=1):
    ankle=V(ankle); d=V(d).normalized(); up=V(up); up=(up-d*up.dot(d)).normalized(); sd=d.cross(up).normalized(); X=lambda f,w,u: ankle+d*f*sc+sd*w*sc+up*u*sc
    o=[(-.14,.045),(-.115,.082),(-.05,.098),(.03,.104),(.13,.122),(.23,.112),(.295,.062),(.31,.0)]; o=o+[(f,-w) for f,w in o[-2::-1]]
    rings([[X(f*1.03,w*1.04,-.112) for f,w in o],[X(f*1.05,w*1.05,-.070) for f,w in o]],sole,ang=30) # стелька-платформа
    fr=[(.055,.112),(.13,.127),(.235,.117),(.302,.064),(.318,.0)]; fr=fr+[(f,-w) for f,w in fr[-2::-1]]; rings([[X(f+(.022 if f<.06 else 0),w*.97,-.172) for f,w in fr],[X((f-.03 if f<.06 else f*.985),w*.985,-.100) for f,w in fr]],sole,ang=30) # носок платформы
    he=[(-.140,.045),(-.115,.083),(-.055,.092)]; he=he+[(f,-w) for f,w in he[::-1]]; rings([[X(-.108+(f+.108)*.80,w*.80,-.172) for f,w in he],[X(f*1.02+(.022 if f>-.06 else 0),w*1.02,-.110) for f,w in he]],sole,ang=30) # каблук
    op=lambda f:(-.118+(f+.14)*.73); n=len(o)
    rings([[X(f,w*.98,-.070) for f,w in o],[X(f*.99,w*.97,-.030-.012*(f>.2)) for f,w in o],[X(f*.93-.002,w*.90,.000+.020*(f<0)) for f,w in o],[X(op(f),w*.76,.016+.052*max(0,-(f+.02)/.12)) for f,w in o]],boot,caps=False,ang=40)
    rings([[X(op(f)*.98,w*.74,.004+.050*max(0,-(f+.02)/.12)) for f,w in o],[X(op(f)*.66-.008,w*.62,.034+.02*(f<0)) for f,w in o],[X(-.02+f*.20,w*.48,.11) for f,w in o]],stock,ang=40) # чулок в вырезе
    v=[];F_=[]
    for o_ in ALL[-2:]: b_=len(v); v+=[tuple(p.co) for p in o_.data.vertices]; F_+=[tuple(b_+i for i in p.vertices) for p in o_.data.polygons]
    T_=BVHTree.FromPolygons(v,F_); h=T_.ray_cast(X(.190,0,.4),-up)[0] or X(.190,0,0); m_=(up+d*.55).normalized(); b0=h-m_*.004*sc # бантик на мыске
    for v_,f_ in bow(b0,m_,.066*sc,5,4,curve=.1,tail=.01): o_=mesh(v_,f_,lilac,ang=30); md=o_.modifiers.new('s','SOLIDIFY'); md.thickness=.006; md.offset=1
def warmer(a,b,r0,r1): # вязаная гетра: рубчик, складки мешком, тёмные манжеты сверху и снизу
    a=V(a);b=V(b); T=(b-a).normalized(); w=T.cross(V((0,1,0))).normalized(); h=w.cross(T); N=28
    def ring(t,r,rib,tilt=0): c=a.lerp(b,t); return [c+(w*math.cos(2*pi*j/N)+h*math.sin(2*pi*j/N))*r*(1+rib*(1 if j%2 else -1))+T*tilt*math.sin(2*pi*j/N) for j in range(N)]
    F_=lambda t:(r0+(r1-r0)*t)*(1+.050*math.sin(t*19-1.2)*smooth(0,.2,t)+.05*math.sin(pi*t)) # складки
    rings([ring(.04+.95*i/18,F_(.04+.95*i/18),.060,.012*math.sin(i*1.3)) for i in range(19)],knit,caps=False,ang=34)
    for t,r,hh in ((.02,r0*1.05,.085),(1.0,r1*1.085,.10)): rings([ring(t-hh,r*.93,0),ring(t-hh*.7,r*1.02,0),ring(t+hh*.5,r*1.03,0),ring(t+hh,r*.93,0)],band,ang=35)
M('band','5a4048'); band=mats['band']; knit=M('knit','e6cabd'); puff=M('puff','7d5048'); slv=M('slv','4d3230'); peach=M('peach','e0a894'); trim=M('trim','75473a'); hemc=M('hemc','8a4a2e'); skirtd=M('skirtd','40292e'); white=M('white','f6eef2'); wing2=M('wing2','b9aec6'); brooch=M('brooch','f6c49a'); stock=M('stock','6e4a42'); lilac=M('lilac','8f80a0')
if TP: # ноги зеркальные
    for s in (-1,1):
        limb([((s*.088,0,.80),.126),((s*.112,-.012,.66),.118),((s*.130,-.016,.52),.104),((s*.138,-.004,.38),.096)],stock,n=8); warmer((s*.133,-.012,.470),(s*.151,-.002,.240),.106,.136); shoe((s*.152,.0,.181),(s*.16,-1,0),sc=1.05,s=s); limb([((s*.088,-.006,.735),.131),((s*.098,-.010,.668),.131)],white,n=8); limb([((s*.103,-.011,.642),.131),((s*.108,-.012,.600),.128)],knit,n=10)
else:
    limb([((.085,0,.80),.128),((.10,-.04,.64),.122),((.10,-.07,.52),.108),((.095,-.05,.38),.1)],stock,n=8); warmer((.097,-.06,.475),(.090,-.035,.240),.108,.136); shoe((.09,-.03,.181),(.52,-.86,0),sc=1.06,s=1)
    limb([((-.085,0,.80),.128),((-.10,-.08,.67),.12),((-.11,-.12,.58),.108),((-.12,.05,.50),.098)],stock,n=8); warmer((-.117,-.0,.52),(-.134,.220,.437),.106,.128); shoe((-.14,.27,.42),(-.2,-.30,-.93),(.05,.93,.1),1.04,s=-1)
    for s in (-1,1): limb([((s*.088,-.01,.735),.131),((s*.092,-.03,.69),.13)],white,n=8)
# ——— шлейф: раскрыт спереди, ярусами до голени ———
DIP=.05
def train(zt,zb,r0,r1,op,mat,n=13,jag=0.0,dy=0.0,th=1,hem=None):
    v=[];f=[]
    for i,(z,r) in enumerate(((zt,r0),((zt+zb)/2,r0+(r1-r0)*.62),(zb,r1))):
        for j in range(n+1): a=-pi/2+op*(1-.0*i)+(2*pi-2*op)*j/n; q=r*(1+.05*(-1)**j*(i/2)); back=max(0,math.sin(a)); v.append(V((q*math.cos(a),q*.88*math.sin(a)+.02+dy*i/2,max(.035,z-(.10*back+DIP*back**4)*(i/2)+jag*(-1)**j*(i==2)))))
    for i in range(2):
        for j in range(n): a=i*(n+1)+j; f.append((a,a+1,a+n+2,a+n+1))
    o=mesh(v,f,mat,ang=28); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.014
    if hem: # рыжая кайма по низу
        m=n+1; g=[]
        for t in (.66,1.03): g+=[v[m+j].lerp(v[2*m+j],t)+V((v[2*m+j].x,v[2*m+j].y,0)).normalized()*.012 for j in range(m)]
        o=mesh(g,[(j,j+1,j+m+1,j+m) for j in range(n)],hem,ang=28); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.018; md.offset=-.6
    return o
tr1=M('tr1','6a3826'); tr2=M('tr2','54291f'); train(.90,.235,.13,.425,.85,skirtd); train(.925,.645,.155,.385,.95,tr1,jag=.016); train(.74,.47,.215,.430,.95,tr2,jag=.016); train(.56,.245,.255,.485,.95,tr1,jag=.018,hem=hemc)
# ——— торс, корсет, передняя юбка с белой оборкой ———
def scal(z,zb,rx,ry,out,n,depth,mat): # оборка с фестонами
    N=n*6; v=[];f=[]
    for i in range(3):
        for j in range(N): a=2*pi*j/N; e=abs(math.sin(a*n/2))**.7; k=1+out*i/2+.018*(i>0)*math.cos(a*n); v.append(V((rx*k*math.cos(a),ry*k*math.sin(a),z+(zb-z)*i/2-(depth*e if i==2 else 0))))
    for i in range(2):
        for j in range(N): f.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
    o=mesh(v,f,mat,ang=35); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.008; return o
scal(.745,.672,.240,.212,.13,20,.020,white)
skirt([(.700,0,0,.282,.250),(.770,0,0,.266,.236),(.845,0,0,.222,.196),(.905,0,0,.168,.142),(.935,0,0,.142,.118)],skirtd,n=18,ang=30,wob=0)
skirt([(.895,0,0,.160,.134),(.97,0,0,.135,.11),(1.06,0,-.008,.150,.122)],dark,n=18,wob=0)
skirt([(1.03,0,-.004,.118,.092),(1.075,0,-.010,.149,.119),(1.115,0,-.012,.155,.125),(1.165,0,-.004,.122,.098),(1.205,0,.006,.066,.058)],rust2,n=12)
limb([((0,.01,1.10),.10),((0,.01,1.17),.085),((0,.01,1.215),.050),((0,.0,1.28),.045)],skin,n=9) # плечи открыты
limb([((0,.006,1.190),.071),((0,.004,1.212),.066),((0,.004,1.226),.056)],peach,n=10)
def tree(*ms): # внешняя поверхность юбки и шлейфа
    v=[];f=[]
    for o in ALL:
        if o.data.materials[0].name in ms: b=len(v); v+=[tuple(q.co) for q in o.data.vertices]; f+=[tuple(b+i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(v,f)
def drape(vf,n,T,gap=.012): # ничего не проваливается: глубина каждой точки не меньше, чем у ткани под ней
    n=V(n).normalized(); out=[]
    for v,f in vf:
        q=[]
        for p in v:
            h=T.ray_cast(p+n*.5,-n,1.0)[0]; q.append(p if h is None else p+n*max(0,(h-p).dot(n)+gap))
        out.append((q,f))
    return out
def put(vf,mat):
    for v,f in vf: o=mesh(v,f,mat,ang=30); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.008; md.offset=1
TS=tree('skirtd','tr1','tr2'); TC=tree('dark'); TK=tree('skirtd')
def at(T,a,z): d=V((math.sin(a),-math.cos(a),0)); h=T.ray_cast(V((0,0,z))+d,-d)[0]; return h if h else d*.15+V((0,0,z)),d # a=0 спереди
def decal(T,g,mat,gap=.006,th=.006): # накладка по поверхности: сетка (угол, высота)
    v=[];n=len(g[0]);f=[]
    for r_ in g:
        for a,z in r_: p,d=at(T,a,z); v.append(p+d*gap)
    for i in range(len(g)-1):
        for j in range(n-1): f.append((i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j))
    o=mesh(v,f,mat,ang=30); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=th; md.offset=0; return o
L=lambda a,b,n:[a+(b-a)*i/n for i in range(n+1)]
for s in (-1,1): # корсет: боковые вставки, борта с острыми мысками, пуговицы
    decal(TC,[[(s*a,z-(.030*(1-abs(a-.95)/.33) if q==4 else 0)) for a in L(.62,1.28,4)] for q,z in enumerate(L(1.050,.915,4))],trim)
    decal(TC,[[(s*(.20+.10*t*t),z),(s*(.30+.22*t*t),z-(.0 if t<1 else -.022))] for t,z in zip(L(0,1,5),L(1.052,.902,5))],trim,gap=.010)
    for z in (1.030,.995,.960):
        p,d=at(TC,s*.45,z); limb([(p,.0085),(p+d*.010,.006)],gold,n=6)
    # драпировка на юбке и банты у подола
    decal(TK,[[(s*a,.852-.052*math.sin(pi*u)+(.018*(1-u)**6)-k*(.004+.020*math.sin(pi*u))) for u,a in zip(L(0,1,12),L(.0,1.02,12))] for k in (-.5,0,.6)],band,gap=.008,th=.008)
    d=V((s*.80,-.60,0)).normalized(); p=TS.ray_cast(V((0,0,.775))+d*1,-d)[0]; n=(d+V((0,0,.20))).normalized(); put(drape(bow(p+n*.016,n,.118,5,4,curve=.15,tail=1.5),n,TS),band)
for q in range(4): # шнуровка
    z=.930+.029*q
    for s in (-1,1):
        P=[]
        for u in L(0,1,2): p,d=at(TC,s*(-.19+.38*u),z+.027*u); P.append((p+d*.008,.0045,(0,0,1)))
        ribbon(P,peach,th=.005)
p,d=at(TK,.20,.760); w_=V((0,0,1)).cross(d).normalized(); h_=d.cross(w_)*(1 if d.cross(w_).z>0 else -1); c_=p+d*.016; v=[c_+(w_*math.cos(pi*i/4)*.72+h_*math.sin(pi*i/4))*(.030 if i%2==0 else .008)*(1 if i%2==0 else 1) for i in range(8)]; mesh(v+[c_+d*.008],[(i,(i+1)%8,8) for i in range(8)],lilac,ang=5) # звёздочка на подоле
if TP: # банты на чулках, как на листе автора
    TG=tree('knit','stock')
    for s in (-1,1):
        d=V((s*.80,-.60,0)).normalized(); c0=V((s*.107,-.011,.600)); p=TG.ray_cast(c0+d*.5,-d)[0]; put(drape(bow(p+d*.012,d,.062,5,4,curve=.1,tail=1.3),d,TG,.008),band)
TB=tree('rust2','skin','peach'); n=V((0,-1,.28)).normalized(); p=TB.ray_cast(V((0,-1,1.180)),V((0,1,0)))[0]; put(drape(bow(p+n*.012,n,.070,5,4,curve=.10,tail=1.9),n,TB,.010),peach) # ворот: бант и брошь-звезда
c_=p+n*.040; w_=V((1,0,0)); h_=n.cross(w_)*(1 if n.cross(w_).z>0 else -1); v=[c_+(w_*math.sin(pi*i/5)+h_*math.cos(pi*i/5))*(.036 if i%2==0 else .019) for i in range(10)]; mesh(v+[c_+n*.014,c_-n*.012],[(i,(i+1)%10,10) for i in range(10)]+[((i+1)%10,i,11) for i in range(10)],brooch,ang=8)
# ——— руки опущены, ладони сложены перед юбкой ———
HG=V((0,-.315,.80))
def frill(c,m,r,ln,out,n,mat): # стоячая плиссированная оборка
    v=[];f=[]; N=n*2
    for i in range(3):
        for j in range(N): a=2*pi*j/N; k=r*(1+out*i/2)*(1+(.085*i/2)*(1 if j%2 else -1)); v.append(V(c)+m@V((k*math.cos(a),k*math.sin(a),ln*i/2+(.010 if i==2 and j%2 else 0))))
    for i in range(2):
        for j in range(N): f.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
    o=mesh(v,f,mat,ang=12); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.006; return o
for s in (-1,1):
    if TP: sh=V((s*.12,.0,1.165)); el=V((s*.315,.0,1.150)); wr=V((s*.475,-.0,1.145))
    else: sh=V((s*.13,0,1.15)); el=V((s*.215,-.085,.975)); wr=V((s*.058,-.245,.86))
    limb([(sh.lerp(el,-.35),.050),(sh,.054),(sh.lerp(el,.5),.05)],skin,n=8)
    limb([(sh.lerp(el,.60),.056),(el,.057),(el.lerp(wr,.5),.063),(wr.lerp(el,.06),.080),(wr,.076)],slv,n=10)
    limb([(sh.lerp(el,.26),.064),(sh.lerp(el,.40),.084),(sh.lerp(el,.62),.090),(sh.lerp(el,.80),.080),(sh.lerp(el,.88),.060)],puff,n=11,ang=20)
    t=(sh-el).normalized().to_track_quat('Z','Y').to_matrix(); frill(sh.lerp(el,.36),t,.070,.050,.32,11,peach)
    if TP:
        x=V((s,0,0)); limb([(wr-x*.02,.036),(wr+x*.03,.046),(wr+x*.080,.050),(wr+x*.122,.042),(wr+x*.145,.024)],skin,n=8,flat=.70,up=V((0,0,1))); b=wr+x*.030+V((0,-.030,0)); limb([(b,.018),(b+x*.030+V((0,-.030,-.004)),.016),(b+x*.052+V((0,-.040,-.006)),.008)],skin,n=6)
    else: p=HG+V((s*.004,-.014*(s>0),.02)); limb([(wr,.036),(wr.lerp(p,.6),.047),(p+V((-s*.012,0,-.03)),.044),(p+V((-s*.02,.004,-.07)),.022)],skin,n=6)
# ——— голова: высокое «яйцо», плоское лицо, низкие щёки, короткий подбородок, глубокий затылок ———
CZ=1.25; prof=[(.0,.075,-.15,.05),(.03,.145,-.222,.12),(.065,.192,-.252,.165),(.105,.216,-.25,.205),(.16,.221,-.238,.245),(.23,.219,-.235,.258),(.31,.211,-.238,.25),(.39,.187,-.222,.22),(.45,.138,-.17,.17),(.495,.06,-.08,.09)]
def sk(a,z,k=1,y0=.01): # точка на черепе: a=-pi/2 спереди
    z_=min(max(z,0),.4949); q=[lerp3(p0,p1,(z_-p0[0])/(p1[0]-p0[0])) for p0,p1 in zip(prof,prof[1:]) if p0[0]<=z_<=p1[0]][0]; _,rx,yf,yb=q; c,sn=math.cos(a),math.sin(a); e=.74 if sn<0 else .95; cy=.0
    return V((rx*k*math.copysign(abs(c)**e,c),cy+(abs(yf) if sn<0 else yb)*k*math.copysign(abs(sn)**e,sn),CZ+.24+(z-.24)*(1+(k-1)*(1 if z>.24 else .3))))
lerp3=lambda p,q,t:tuple(a+(b-a)*t for a,b in zip(p,q))
rs=[];uv=[];n=14
for z,rx,yf,yb in prof:
    r=[]
    for q in range(n):
        a=2*pi*q/n-pi/2; p=sk(a,z); 
        if q==0 and .05<z<.12: p.y-=.014
        r.append(p); uv.append(((p.x/.43+.5) if p.y<-.02 else (.01 if p.x<0 else .99),(z+.08)/.43))
    rs.append(r)
rings(rs,face,uv=uv,head=True,ang=50)
hc=V((0,.03,CZ+.245))
# ——— волосы: подложка по черепу, рельефные пряди от макушки, отдельный пласт чёлки, гранёные локоны ———
def hl(a): # линия волос
    f=abs((a+pi/2+pi)%(2*pi)-pi); return .37 if f<.55 else (.37-.25*(f-.55)/.45 if f<1.0 else (.12 if f<1.5 else .04))
N_=32; rs=[]
TOP=V((0,.015,CZ+.555)); rs=[[TOP.lerp(sk(-pi/2+2*pi*q/32,.494,1.07),u) for q in range(32)] for u in (.1,)]
for t in (.06,.2,.45,.7,1): rs.append([sk(-pi/2+2*pi*q/N_,.494+(hl(-pi/2+2*pi*q/N_)-.494)*t,1.07) for q in range(N_)])
rings(rs,hair,head=True,ang=40)
limb([(TOP+V((0,0,-.05)),.085),(TOP+V((0,0,-.012)),.072),(TOP+V((0,0,.006)),.030)],hair,n=9,head=True)
SEP=.46
def psc(u,f,k): # макушка -> вниз по черепу
    T=TOP+V((0,0,-.006)); k=1.07+(k-1.07)*(.25+.75*smooth(0,.45,u)); return T.lerp(sk(f,.494,k),u/.16) if u<.16 else sk(f,.494-.300*((u-.16)/.84)**1.15,k)
BT=[(.55,.30,.27,.43),(.70,.28,.25,.37),(.85,.25,.215,.285),(.95,.23,.18,.265),(1.08,.215,.155,.250),(1.17,.19,.12,.225),(1.26,.10,.08,.12),(1.38,.01,.01,.01)]
if not TP: BT=[(.55,.33,.27,.43),(.70,.36,.24,.40),(.95,.34,.21,.35),(1.08,.31,.19,.32),(1.16,.27,.15,.28),(1.26,.10,.08,.12),(1.38,.01,.01,.01)]
def push(p,k): # мягко огибает плечи, руки и сложенные крылья
    if p.z>1.38: return p
    q=[np.interp(p.z,[b[0] for b in BT],[b[i] for b in BT]) for i in (1,2,3)]; r=math.hypot(p.x,p.y)+1e-6; cx,cy=p.x/r,p.y/r; ry=q[1] if cy<0 else q[2]; q[0]+=.15*smooth(.0,.45,cy); d=((abs(cx)/q[0])**2.4+(abs(cy)/ry)**2.4)**(-1/2.4)+.03+(k-1.07)*.25-r; e=.045; a=e*math.log1p(math.exp(min(30,d/e))); return p+V((cx*a,cy*a,0))
class PF(Field):
    soft=False
    def at(S,f,s,k):
        if not S.soft: return Field.at(S,f,s,k)
        h=.11*smooth(.16,.44,s); p=V((0,0,0)); W=0
        for i in range(-4,5): w=math.exp(-(i/2.3)**2); p+=Field.at(S,f,max(0,s+h*i/4),k)*w; W+=w
        return p/W
    def base(S,f,s,k): # ниже плеч пряди уходят от рук вперёд и назад
        d=max(0,s-SEP); c=math.cos(f); sg=1 if c>=0 else -1; a=f if sg>0 else pi-f; a=(a+pi)%(2*pi)-pi; sd=1 if S.side>0 else -1; w=smooth(.0,.24,d)*(.30 if TP else .10); a2=a+sd*w*max(0,1-abs(a)/(pi/2)); g=a2 if sg>0 else pi-a2; p=Field.base(S,g,s,k)
        if S.soft: b_=((.014+.185*abs(math.cos(g))**1.2)*math.sin(pi*min(1,d/.66)**.95)+.020*math.sin(d*15+1.1*math.sin(3*g))*smooth(.03,.16,d))*smooth(-.30,.20,math.sin(g)); p=p+V((math.cos(g),math.sin(g),0))*b_
        if S.soft and s>.33: q=S.scalp(.33/S.se,g,k); e=S.scalp(min(s,S.se)/S.se,g,k); m=smooth(.33,.37,s); p=p+V((q.x-e.x,q.y-e.y,0))*m
        r=math.hypot(p.x,p.y)+1e-6; return p-V((p.x/r,p.y/r,0))*(k-1)*(.02 if S.soft else .13)*smooth(0,.22,d)
FL=PF(psc,SEP,.034,14.5,lambda f,d:-.075*smooth(.02,.36,d)*(1 if math.sin(f)<0 else .55),.25,push); FL.side=-1
F0=-pi/2
def lock(f0,hw,s1,k,th=.040,a=.5,n=11,shift=None,s0=0): # гранёная прядь: две плоскости с ребром, острый конец
    rs=[]; FL.side=1 if math.sin(f0)>0 else -1
    for i in range(n+1):
        t=i/n; s=s0+(s1-s0)*t; p,ax,nn,T=FL.frame(f0+(shift(t) if shift else 0),s,k); r=hw*ax.length*max(.015,taper(t,a)); w=ax.normalized(); w=(w-T*w.dot(T)).normalized(); h=th*min(1,r/.04)*min(1,.25+t*4); sag=r*r*(1.6 if r>.05 else 1)
        rs.append([p-w*r-nn*(sag+h*.15),p-w*r*.5+nn*(h*.55-sag*.25),p+w*r*.12+nn*h,p+w*r*.62+nn*(h*.5-sag*.35),p+w*r-nn*(sag+h*.15),p-nn*(h*.35)])
    return rings(rs,hair,head=True,ang=22)
def split(a,b,n,j=.16):
    c=[0]
    for _ in range(n): c.append(c[-1]+R.uniform(1-j,1+j))
    return [(a+(b-a)*(x+y)/2/c[-1],(b-a)*(y-x)/2/c[-1]) for x,y in zip(c,c[1:])]
U=R.uniform
def sym(n1,n2,lo,hi,k,a,n,gap,f1): # сектора от лица до бока и от бока до затылка, затем зеркало
    L=[(f,h,U(lo,hi)) for f,h in split(F0+f1,0,n1)+split(0,pi/2,n2)]
    for f,h,l in L:
        for g in (f,pi-f): lock(g,h*gap,SEP+l,k,a=a,n=n)
w0_,sw0=FL.wave,FL.swing; FL.wave,FL.swing=.044,.36
FL.soft=True
sym(2,3,.66,.76,1.10,.58,24,.98,1.0); sym(2,3,.50,.64,1.25,.5,22,.98,.95); sym(1,3,.34,.52,1.42,.45,20,.93,.92); FL.soft=False
spread=lambda f0:(lambda t:(f0-F0-.04)*.20*t*t)
zs=lambda z: SEP*(.16+.84*(max(0,.494-z)/.300)**(1/1.15)) if z>=.194 else SEP+.194-z # путь до высоты z над подбородком
for f,h,z in ((-.62,.24,.155),(-.18,.19,.235),(.20,.17,.225),(.58,.22,.16)): lock(F0+f,h,zs(z),1.13,a=.45,shift=spread(F0+f),n=9)
for f,h,z in ((-.80,.20,.085),(-.385,.215,.185),(.01,.17,.130),(.36,.165,.20),(.74,.20,.09)): lock(F0+f,h,zs(z),1.22,a=.40,shift=spread(F0+f),n=9)
FL.soft=True; lock(pi/2,.30,SEP+.60,1.05,a=.5,n=22); FL.soft=False
# хвост: собран высоко на затылке, падает волнами поверх распущенных волос
hair2=M('hair2','352a43'); FL.wave,FL.swing=w0_,sw0; tie=sk(pi/2,.405,1.26)+V((0,.030,.010)); limb([(tie+V((0,-.110,-.030)),.075),(tie+V((0,-.030,-.008)),.060)],hair,n=9,head=True); limb([(tie+V((0,-.040,-.010)),.060),(tie+V((0,-.028,-.007)),.070),(tie+V((0,.014,.004)),.070),(tie+V((0,.026,.007)),.058)],band,n=10,head=True)
def tail(t): # ось хвоста: дуга от резинки назад и вниз, не касается распущенных волос
    return tie+V((.030*math.sin(t*8.5)*smooth(.1,.4,t),-.022+.190*math.sin(min(1,t/.20)*pi/2)-.050*smooth(.35,1,t)+.022*math.sin(t*11)*smooth(.2,.5,t),.085*math.sin(min(1,t/.17)*pi)-.98*max(0,t-.06)))
def girth(t): return .026+.088*smooth(.02,.34,t)*(1-.80*smooth(.42,1,t))
def tress(th,T1,w0,ph,rk=1,n=24): # прядь на поверхности хвоста под углом th
    def P(t): a=t*13+ph; g=smooth(.10,.35,t); r=girth(t)*rk; return tail(t)+V((math.cos(th)*r*1.42+.036*math.sin(a)*g,math.sin(th)*r*.95+.022*math.cos(a)*g,0))
    rs=[]
    for i in range(n+1):
        t=T1*i/n; u=i/n; p=P(t); T=(P(t+.01)-P(t-.01)).normalized(); nn=V((math.cos(th),math.sin(th),.25*(1-smooth(0,.3,t)))); nn=(nn-T*nn.dot(T)).normalized(); w=nn.cross(T).normalized(); r=w0*max(.02,(.45+.55*smooth(0,.22,u))*(1 if u<.55 else 1-((u-.55)/.45)**1.8)); h=min(.046,r*.8)
        rs.append([p-w*r-nn*h*.35,p-w*r*.5+nn*h*.5,p+w*r*.10+nn*h,p+w*r*.62+nn*h*.45,p+w*r-nn*h*.35,p-nn*h*.6])
    return rings(rs,hair2,head=True,ang=22)
limb([(tail(t),girth(t)*.80) for t in (0,.05,.11,.18,.28,.40,.52,.64,.74,.82)],hair,n=9,head=True)
for q in range(8): th=pi/2+2*pi*q/8; tress(th,(1.0,.90,.97,.84,.93,.86,.96,.88)[q],.066,.10*math.cos(th))
for q,(th,T1) in enumerate(((.95,.72),(2.2,.66),(1.57,.80))): tress(th,T1,.046,.1*math.cos(th),1.22)
FL.soft=True
for f in (0,pi):
    for o_ in (.30,.75): lock(f+(o_ if f<1 else -o_),.36,SEP+.16,1.075,a=.8,n=9,th=.03)
for f in (0,pi): lock(f+(.46 if f<1 else -.46),.20,SEP+.30,1.43,a=.55,n=12,th=.045)
for f in (0,pi): [lock(f+(o_ if f<1 else -o_),.25,SEP+l_,1.10,a=.5,n=11) for o_,l_ in ((-.08,.17),(.26,.26))]; lock(f,.30,SEP+.175,1.41,a=.35,n=9,th=.035)
FL.soft=False
for s in (-1,1): # пушистые пряди от чёлки по бокам: одна большая и два отщепа
    lock(F0+s*1.16,.18,SEP+.47,1.46,a=.55,n=14,th=.055); lock(F0+s*.90,.08,SEP+.27,1.46,a=.5,n=11,th=.045,shift=lambda t:-s*.10*t*t); lock(F0+s*1.43,.09,SEP+.34,1.46,a=.5,n=11,th=.045)
PARTS=[] # (деталь, голова?, поза(раскрытие 0..1) -> матрица): каждое перо и кость — отдельный объект со своей осью
mix=lambda a,b,t:a+(b-a)*t
feath=M('feath','cdc1dd'); tipc=M('tipc','b0a3c6')
def frame(p,X,Y,Z,sc=1): m=Matrix((X*sc,Y*sc,Z*sc)).transposed().to_4x4(); m.translation=p; return m
def part(o,head,fn): PARTS.append((o,head,fn)); return o
def feather(L_,w,mat,bend=0,th=.010): # перо вдоль +X, ось в нуле: стержень-ребро, закруглённый кончик
    rs=[]
    for t,k in ((-.04,.30),(.10,.62),(.32,.92),(.58,1),(.80,.86),(.93,.50),(1,.06)): c=V((L_*t,bend*L_*t*t,0)); rs.append([c+V((0,-w*k,0)),c+V((0,-w*k*.10,th*(1.2-t*.7))),c+V((0,w*k,0)),c+V((0,-w*k*.10,-th*(1.2-t*.7)))])
    return rings(rs,mat,ang=14)
def bone(L_,r0,r1,mat): return limb([(V((-r0*.5,0,0)),r0*.7),(V((0,0,0)),r0),(V((L_*.5,0,0)),(r0+r1)/2),(V((L_,0,0)),r1),(V((L_+r1*.5,0,0)),r1*.6)],mat,n=8,flat=.62,up=V((0,1,0)))
for s in (-1,1): # крылышки на голове: прежний внешний силуэт, к нему достроены плечо и корневые перья; при раскрытии из-под него выходит веер
    o=FL.at(F0+s*1.10,SEP-.02,1.56); nn=V((s*.30 if TP else (-.50 if s<0 else .05),-1,.12)).normalized(); dn=V((s*.16,.06,-1)).normalized(); sd=dn.cross(nn).normalized(); sd=sd if sd.x*s>0 else -sd
    E_=sk(F0+s*1.45,.235,1.02); top=o+sd*.012+dn*.035
    def hp(E_=E_,nn=nn,s=s): # поворот вокруг корня у уха
        def f(t,extra=0): t1=smooth(0,.85,t); return Matrix.Translation(E_)@Matrix.Rotation(-s*t1*1.42,4,-nn)@Matrix.Rotation(t1*.25*s,4,'Z')@Matrix.Scale(1+.42*t1,4)@Matrix.Translation(-E_)
        return f
    H=hp()
    part(limb([(E_,.046),(E_.lerp(top,.45),.046),(top+dn*.015,.040),(top+sd*.020+dn*.03,.030)],wing,n=8,flat=.75,ang=30),1,H) # плечо входит в голову под волосами
    for q,(a_,L_) in enumerate(((-.62,.060),(-.46,.085),(-.30,.130),(-.10,.150),(.10,.135))): # корневые перья закрывают стык
        for z_,mt in ((.040,wing),(-.030,feath)):
            d=(dn*math.cos(a_)+sd*math.sin(a_)).normalized(); w_=nn.cross(d).normalized(); p=E_.lerp(top,.30+.16*q)+nn*(z_+.004*q); part(feather(L_,.040,mt),1,lambda t,p=p,d=d,w_=w_,H=H,nn=nn:H(t)@frame(p,d,w_,d.cross(w_)))
    for off,g,O in ((0,1,[(-.035,.01),(.02,-.03),(.075,-.005),(.10,.06),(.105,.14),(.085,.125),(.088,.205),(.062,.18),(.060,.265),(.032,.225),(.018,.272),(-.008,.235),(-.03,.13)]),(.026,.62,[(-.045,.01),(.02,-.04),(.10,-.005),(.13,.07),(.125,.15),(.095,.125),(.085,.215),(.05,.165),(.03,.24),(-.002,.175),(-.035,.10)])):
        n=len(O); B=[o+sd*a*g+dn*b*g+nn*(off-.014*(a*g/.06)**2) for a,b in O]; c=o+sd*.025*g+dn*.07*g+nn*(off+.030); v=[p-nn*.010 for p in B]+B+[c,c-nn*.05]; part(mesh(v,[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)]+[(n+k,n+(k+1)%n,2*n) for k in range(n)]+[((k+1)%n,k,2*n+1) for k in range(n)],wing,head=True,ang=14),1,H)
    for q in range(6): # веер больших перьев спрятан за внешней частью
        a0=.02+.035*q; a1=-.62+.27*q; L_=(.20,.25,.295,.31,.30,.26)[q]; b0=o+sd*(.012+.006*q)+dn*.045-nn*(.018+.005*q)
        def ff(t,b0=b0,a0=a0,a1=a1,H=H,nn=nn,dn=dn,sd=sd): a=mix(a0,a1,smooth(.2,1,t)); d=dn*math.cos(a)+sd*math.sin(a); w_=nn.cross(d).normalized(); return H(t)@frame(b0,d,w_,d.cross(w_),mix(.74,1.0,smooth(.1,.8,t)))
        part(feather(L_,.036,feath if q%2 else wing,bend=0),1,ff)
q=Matrix.Rotation(.2,3,'Y')@Matrix.Rotation(.34,3,'X'); hcx=hc+V((0,-.01,.375)); n=14; rs=[]
for i in range(n+1):
    o=q@V((math.cos(2*pi*i/n),math.sin(2*pi*i/n),0)); u=q@V((0,0,1)); p=hcx+o*.375; rs.append([p+o*.013,p+u*.013,p-o*.013,p-u*.013])
rings(rs,halo,caps=False,head=True); st=hcx+q@V((.375*math.cos(-.6),.375*math.sin(-.6),0))
def star(c,r,rot=0): # объёмная четырёхлучевая звезда, видна со всех сторон
    M_=Matrix.Rotation(rot,3,'Z'); tp=[V((1,0,0)),V((-1,0,0)),V((0,1,0)),V((0,-1,0)),V((0,0,1.35)),V((0,0,-1.35))]; inn=[V((a,b,e))*.17 for a in (-1,1) for b in (-1,1) for e in (-1,1)]; v=[c+M_@p*r for p in tp+inn]; f=[]
    for t,p in enumerate(tp):
        q=sorted([i for i,x in enumerate(inn) if x.dot(p)>0],key=lambda i:math.atan2(*((inn[i].y,inn[i].z) if abs(p.x)>.5 else (inn[i].x,inn[i].z) if abs(p.y)>.5 else (inn[i].x,inn[i].y)))); f+=[(t,6+q[i],6+q[(i+1)%4]) for i in range(4)]
    mesh(v,f,halo,head=True,ang=5)
star(st,.062)
for a,rr,h,z in ((-2.35,.47,.030,.05),(-1.55,.56,.020,.03),(-.15,.49,.034,.06),(.55,.44,.018,.11),(1.25,.50,.026,.03),(2.1,.46,.020,.10),(2.95,.50,.032,-.03),(-2.9,.43,.014,.12),(-1.0,.45,.015,.10),(1.75,.42,.013,.14)): star(hcx+q@V((rr*math.cos(a),rr*math.sin(a),z)),h,a)
# ——— большие крылья: пять гранёных плоскостей ———
def bwing(s,root,S0,S1,rot,mats_,y0,psi): # крыло-рука: плечо, предплечье, кисть; сложено буквой Z, раскрыто дугой
    LH,LF,LK=.20,.26,.20; rad=math.radians
    def skel(t):
        a=smooth(0,.80,t); b=smooth(.12,.92,t); sc=mix(S0,S1,smooth(.05,.95,t)); ps=mix(-.42,psi,a); th=mix(.40,.10,a)
        U_=V((s*math.cos(ps),math.sin(ps),0)); W_=V((0,-math.sin(th),math.cos(th))); W_=(W_-U_*W_.dot(U_)).normalized(); B=V((0,1,0)); B=(B-U_*B.dot(U_)-W_*B.dot(W_)).normalized()
        D=lambda g:U_*math.cos(rad(g))+W_*math.sin(rad(g)); hA,fA,kA=mix(-38,12,a)+rot*a,mix(78,50,b)+rot*a,mix(-84,34,b)+rot*a; r=root+V((0,-.012,-.085))*(1-a); e=r+D(hA)*LH*sc; w=e+D(fA)*LF*sc; return sc,D,B,(r,e,w),(hA,fA,kA),a
    clr={}
    def place(seg,u,a0,a1,off,t,q=None,L_=.4): # в сложенном виде перо ложится поверх шлейфа
        if (q,off) not in clr:
            clr[q,off]=0; m=raw(seg,u,a0,a1,off,0,q); d=0
            for k in (.15,.4,.7,1.0):
                p=m@V((L_*k,0,0)); h=TS.ray_cast(V((p.x,1.5,p.z)),V((0,-1,0)))[0]
                if h: d=max(d,(h.y+.022+off*.5-p.y)*(1 if k>.5 else 1))
            clr[q,off]=min(.16,d)
        m=raw(seg,u,a0,a1,off,t,q); m.translation=m.translation+V((0,clr[q,off]*(1-smooth(0,.7,t)),0)); return m
    def raw(seg,u,a0,a1,off,t,q=None):
        sc,D,B,J,A,a=skel(t); p=J[seg]+D(A[seg])*u*(LH,LF,LK)[seg]*sc; sp=(q/11) if q is not None else 0; p=p+(s*V((1,0,0)))*(.085-.17*sp)*sc*(1-smooth(0,.7,t)); g=mix(a0+7-14*sp,a1+rot,smooth(.10,1,t)); d=D(g); w_=B.cross(d).normalized(); return frame(p+B*(y0*(.55-.55*a)+off*mix(.55,1,a)),d,w_,d.cross(w_),sc)
    def seg(k): return lambda t:(lambda q:frame(q[3][k]+q[2]*y0*(.55-.55*q[5]),q[1](q[4][k]),q[2].cross(q[1](q[4][k])).normalized(),q[1](q[4][k]).cross(q[2].cross(q[1](q[4][k])).normalized()),q[0]))(skel(t))
    for k,(L_,r0,r1) in enumerate(((LH,.040,.040),(LF,.042,.036),(LK,.036,.020))): part(bone(L_,r0,r1,mats_[0]),0,seg(k))
    # маховые: кисть (веер вверх-наружу), предплечье, плечо
    FE=[(2,1.0,-86,44,.56,.072),(2,.84,-88,27,.62,.077),(2,.66,-89,9,.63,.078),(2,.46,-90,-9,.60,.076),(2,.24,-91,-27,.55,.072),(1,1.0,-92,-43,.50,.058),(1,.78,-94,-56,.46,.056),(1,.55,-95,-67,.42,.056),(1,.30,-97,-76,.38,.054),(1,.05,-98,-84,.34,.052),(0,.62,-99,-91,.29,.048),(0,.30,-100,-98,.23,.042)]
    for q,(k,u,a0,a1,L_,w) in enumerate(FE):
        of=-.0035*q; part(feather(L_,w,mats_[1] if q%2 else mats_[0],bend=-.05*s),0,lambda t,k=k,u=u,a0=a0,a1=a1,of=of,q=q,L_=L_:place(k,u,a0,a1,of,t,q,L_))
        for side in (1,-1): # кроющие в два ряда с обеих сторон
            part(feather(L_*.50,w*.92,mats_[0] if q%2 else mats_[1]),0,lambda t,k=k,u=u,a0=a0,a1=a1,side=side,q=q,L_=L_:place(k,u,a0-2,a1+5,side*.026-.0025*q,t,q,L_*.5))
            if q%1==0: part(feather(L_*.25+.02,w*.85,mats_[0]),0,lambda t,k=k,u=u,a0=a0,a1=a1,side=side,q=q,L_=L_:place(k,u,a0-4,a1+12,side*.042-.002*q,t,q,L_*.3))
for s in (-1,1): bwing(s,V((s*.050,.120,.975)),.70,.86,-42,(feath,tipc),.000,.42); bwing(s,V((s*.050,.120,1.085)),.98,1.24,0,(wing,feath),.060,.16)
# ——— поза, свет ———
root=D.objects.new('r',None); hd=D.objects.new('h',None); S.collection.objects.link(root); S.collection.objects.link(hd); hd.parent=root; piv=V((0,.02,1.255)); hd.location=piv
for o in ALL:
    if any(o is q[0] for q in PARTS): continue
    if o in HEAD: o.parent=hd; o.matrix_parent_inverse=Matrix.Translation(-piv)
    else: o.parent=root
for o,h_,fn in PARTS:
    o.parent=hd if h_ else root
    if h_: o.matrix_parent_inverse=Matrix.Translation(-piv)
def setwings(t):
    for o,h_,fn in PARTS: o.matrix_basis=fn(t)
setwings(OPEN)
root.rotation_euler=(0,0,0) if TP else (.0,-.05,.52); hd.rotation_euler=(.0,0,0) if TP else (.11,.06,-.14)
def area(loc,t,size,p,c): l=D.lights.new('a','AREA'); l.size=size; l.energy=p; l.color=c; o=D.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(V(t)-V(loc)).to_track_quat('-Z','Y').to_euler()
w=D.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background'].inputs
if TP: # ровный мягкий свет для проверки формы
    bg[0].default_value=(.62,.56,.80,1); bg[1].default_value=.75; area((-2.2,-2.8,2.9),(0,0,.95),1.6,150,(1,.90,.86)); area((2.8,-1.6,1.4),(0,0,.9),2,45,(.70,.66,1)); area((1.2,2.8,2.6),(0,0,1.1),1.2,40,(1,.66,.88)); area((-2.4,1.8,1.6),(0,0,1),1.2,70,(.45,.95,.90))
else:
    bg[0].default_value=(.42,.28,.85,1); bg[1].default_value=.32
    area((-2.8,-.1,1.7),(0,0,.9),1.2,210,(.15,1,.55)); area((.9,-2.8,1.9),(0,0,1.2),1.2,31,(1,.62,.86)); area((-1.2,-2.6,.5),(0,0,.6),1.6,46,(.56,.6,1)); area((-.3,-1.7,2.9),(0,0,1.5),1,34,(.72,.55,1)); area((2.4,1.0,2.0),(0,0,1),1,95,(1,.22,.72)); area((1.8,-1.2,.2),(0,0,.4),1,16,(1,.5,.6))
cm=D.cameras.new('c'); co=D.objects.new('c',cm); S.collection.objects.link(co); S.camera=co; cm.sensor_fit='VERTICAL'
if VIEW=='full': cm.lens=69; co.location=(0,-6.2,1.0); t=(-.03,0,.975)
else: cm.lens=65; co.location=(.02,-2.95,1.56); t=(.02,0,1.53)
ANG=None
if VIEW.startswith('turn'): ANG=[float(x) for x in VIEW[5:].split(',')]; cm.lens=99 if OPEN<.5 else 84; co.location=(0,-9.6,1.19); t=(0,0,1.075)
if VIEW.startswith('zoom'): _,a_,z_,l_,x_=VIEW.split(':'); ANG=[float(a_)]; cm.lens=float(l_); co.location=(float(x_),-4,float(z_)+.15); t=(float(x_),0,float(z_))
co.rotation_euler=(V(t)-co.location).to_track_quat('-Z','Y').to_euler(); r=S.render; r.engine='CYCLES'; r.film_transparent=True; r.resolution_x,r.resolution_y=((1000,1400) if VIEW=='full' else ((900,1120) if OPEN<.5 else (1180,1120)) if VIEW[:4]=='turn' else (1000,1000) if VIEW[:4]=='zoom' else (1000,800)); r.resolution_percentage=Q; S.cycles.samples=32; S.cycles.use_denoising=True; S.view_settings.view_transform='Standard'; r.image_settings.color_mode='RGBA'; 
if VIEW.startswith('eyes'): # eyes:кадры — взгляд, моргание, зрачок; кадры eye_NN.png готовит eyes.py
    cm.lens=235; co.location=(0,-4,1.48); co.rotation_euler=(V((0,0,1.44))-co.location).to_track_quat('-Z','Y').to_euler(); r.resolution_x,r.resolution_y=1000,620; S.cycles.samples=16; im_=[i for i in D.images if 'face_p' in i.filepath][0]
    for k in VIEW[5:].split(','): im_.filepath=os.path.abspath('eye_%02d.png'%int(k)); im_.reload(); r.filepath=OUT.replace('#','%02d'%int(k)); bpy.ops.render.render(write_still=True)
    sys.exit()
if VIEW.startswith('anim'): # кадры раскрытия: anim:c,кадры
    FR=[int(x) for x in VIEW[5:].split(',')]; cm.lens=80; co.location=(0,-9.6,1.19); co.rotation_euler=(V((0,0,1.075))-co.location).to_track_quat('-Z','Y').to_euler(); r.resolution_x,r.resolution_y=1180,1120; root.rotation_euler=(0,0,math.radians(25)); S.cycles.samples=16
    for k in FR: setwings(k/20); r.filepath=OUT.replace('#','%02d'%k); bpy.ops.render.render(write_still=True)
    sys.exit()
for a in (ANG or [0]):
    if ANG: root.rotation_euler=(0,0,math.radians(a))
    r.filepath=OUT.replace('#',str(int(a))); bpy.ops.render.render(write_still=True)

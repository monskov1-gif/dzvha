import bpy,math,random,sys
from mathutils import Vector as V, Matrix
OUT=sys.argv[1]; VIEW=sys.argv[2]; Q=int(sys.argv[3]); pi=math.pi; R=random.Random(3)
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
hair=M('hair','2c2338'); skin=M('skin','e2bad0'); face=M('face','ffffff',P+'face_p.png'); rust=M('rust','b0654c'); rust2=M('rust2','c98468'); cream=M('cream','fbe6da'); dark=M('dark','4a2c36'); boot=M('boot','d9cfe6'); sole=M('sole','efe8f4'); wing=M('wing','f4f0fa'); gold=M('gold','f0c060'); sand=M('sand','ffdc80',emit=1); lace=M('lace','ffeef0',P+'lace.png',True); halo=M('halo','fff0c8',emit=.9)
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
        for j in range(n+1): a=2*pi*j/n+ph; k=1+out*i*(1+.25*(-1)**j); v.append(V(c)+T@V((rx*k*math.cos(a),ry*k*math.sin(a),-dz*i*(1+.18*(-1)**j)))); uv.append((j/n*rep,1-i))
    for j in range(n): f.append((j,j+1,j+n+2,j+n+1))
    return mesh(v,f,lace,uv=uv,ang=180)
def ribbon(pts,mat,head=False,th=.018): # (точка, полуширина, направление ширины)
    rs=[]
    for i,(p,w,d) in enumerate(pts):
        p=V(p); d=V(d).normalized(); a=V(pts[max(i-1,0)][0]); b=V(pts[min(i+1,len(pts)-1)][0]); n=(b-a).cross(d).normalized()*th*min(1,w/.05); rs.append([p-d*w,p+n,p+d*w,p-n])
    return rings(rs,mat,head=head,ang=35)
# ——— ноги по «Принцессе» (толстые), одежда Ноны: чулки, гетры, кеды на платформе ———
def shoe(ankle,d,up=V((0,0,1)),sc=1):
    ankle=V(ankle); d=V(d).normalized(); up=V(up); up=(up-d*up.dot(d)).normalized(); s=d.cross(up).normalized(); X=lambda f,w,u: ankle+d*f*sc+s*w*sc+up*u*sc
    o=[(-.14,.07),(-.05,.105),(.13,.13),(.27,.105),(.31,.0),(.27,-.105),(.13,-.13),(-.05,-.105),(-.14,-.07)]
    rings([[X(f*1.03,w*1.03,-.17) for f,w in o],[X(f*1.06,w*1.06,-.075) for f,w in o]],sole,ang=30)
    rings([[X(f,w*.97,-.075) for f,w in o],[X(f*.97,w*.93,-.005-.02*(f>.2)) for f,w in o],[X(-.1+(f+.14)*.58,w*.80,.07) for f,w in o],[X(-.11+(f+.14)*.42,w*.72,.13) for f,w in o]],boot,ang=42)
    for k in range(3): a=.17-.06*k; u=-.0+.033*k; ribbon([(X(a,-.055,u),.008,up),(X(a+.02,0,u+.018),.008,up),(X(a,.055,u),.008,up)],dark,th=.006)
    for w in (-1,1):
        for k in range(5): f=-.04+.07*k; e=.109 if k in(0,) else (.136 if k<4 else .12); ribbon([(X(f,w*e*1.05,-.155),.006,d),(X(f+.003,w*e*1.05,-.095),.006,d)],lilac,th=.004)
        for q in (-.05,.05): ribbon([(X(.13,w*.126,-.055),.005,up),(X(.03,w*.105,.03),.005,up)],lilac,th=.004)
def warmer(a,b,r0,r1): # вязаная гетра мешком, тёмные манжеты
    a=V(a);b=V(b); limb([(a,r0),(a.lerp(b,.12),r0*1.04)],band,n=9); limb([(a.lerp(b,.1),r0*.98),(a.lerp(b,.45),r0*1.08),(a.lerp(b,.8),r1*1.1),(b,r1*.92)],knit,n=9,ang=25); limb([(a.lerp(b,.93),r1*.98),(a.lerp(b,1.06),r1*1.02)],band,n=9)
M('band','5d4346'); band=mats['band']; knit=M('knit','dcc0b4'); stock=M('stock','6e4a42'); lilac=M('lilac','8f80a0')
limb([((.085,0,.80),.128),((.10,-.04,.64),.122),((.10,-.07,.52),.108),((.095,-.05,.38),.1)],stock,n=8); warmer((.097,-.06,.475),(.09,-.03,.185),.122,.142); shoe((.09,-.03,.17),(.52,-.86,0),sc=1.08)
limb([((-.085,0,.80),.128),((-.10,-.08,.67),.12),((-.11,-.12,.58),.108),((-.12,.05,.50),.098)],stock,n=8); warmer((-.117,-.0,.52),(-.135,.255,.43),.115,.135); shoe((-.14,.27,.42),(-.2,-.30,-.93),(.05,.93,.1),1.05)
for s in (-1,1): limb([((s*.088,-.01,.735),.131),((s*.092,-.03,.70),.13)],cream,n=8)
# ——— шлейф: раскрыт спереди, ярусами до голени ———
def train(zt,zb,r0,r1,op,mat,n=13,jag=0.0,dy=0.0,th=1):
    v=[];f=[]
    for i,(z,r) in enumerate(((zt,r0),((zt+zb)/2,r0+(r1-r0)*.62),(zb,r1))):
        for j in range(n+1): a=-pi/2+op*(1-.0*i)+(2*pi-2*op)*j/n; q=r*(1+.05*(-1)**j*(i/2)); back=max(0,math.sin(a)); v.append(V((q*math.cos(a),q*.88*math.sin(a)+.02+dy*i/2,z+(-.12*back*(i/2) if i else 0)+jag*(-1)**j*(i==2))))
    for i in range(2):
        for j in range(n): a=i*(n+1)+j; f.append((a,a+1,a+n+2,a+n+1))
    o=mesh(v,f,mat,ang=28); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.014; return o
tr1=M('tr1','6a3826'); tr2=M('tr2','54291f'); train(.90,.28,.13,.39,.85,dark); train(.90,.64,.145,.36,.95,tr1,jag=.02); train(.72,.46,.25,.41,.92,tr2,jag=.022); train(.54,.29,.30,.46,.95,tr1,jag=.022)
# ——— торс, корсет, передняя юбка с белой оборкой ———
skirt([(.665,0,0,.265,.235),(.765,0,0,.232,.205),(.80,0,0,.20,.175)],cream,n=12,ang=30,wob=0); lacer((0,0,.685),.262,.232,.065,.08,16,6)
skirt([(.752,0,0,.262,.232),(.84,0,0,.215,.19),(.93,0,0,.145,.12)],dark,n=10,ang=30)
skirt([(.90,0,0,.15,.125),(.97,0,0,.135,.11),(1.06,0,-.008,.15,.122)],dark2,n=9) if 'dark2' in globals() else skirt([(.90,0,0,.15,.125),(.97,0,0,.135,.11),(1.06,0,-.008,.15,.122)],dark,n=9)
skirt([(1.04,0,-.008,.145,.118),(1.12,0,-.012,.155,.125),(1.19,0,0,.13,.095),(1.225,0,.01,.06,.055)],rust2,n=9); limb([((0,.01,1.2),.05),((0,.0,1.28),.045)],skin,n=7); lacer((0,.008,1.225),.062,.056,.045,.55,9,2)
for q in range(3): z=.945+.035*q; ribbon([((-.03,-.128,z),.0055,(0,0,1)),((.03,-.128,z+.028),.0055,(0,0,1))],cream,th=.005); ribbon([((.03,-.128,z),.0055,(0,0,1)),((-.03,-.128,z+.028),.0055,(0,0,1))],cream,th=.005)
def tree(*ms): # внешняя поверхность юбки и шлейфа
    v=[];f=[]
    for o in ALL:
        if o.data.materials[0].name in ms: b=len(v); v+=[tuple(q.co) for q in o.data.vertices]; f+=[tuple(b+i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(v,f)
TS=tree('dark','tr1','tr2')
for s in (-1,1): # банты на бёдрах: на ткани, а не в ней
    d=V((s*.72,-.69,0)).normalized(); p=TS.ray_cast(V((0,0,.83))+d*1,-d)[0]; n=(d+V((0,0,.25))).normalized()
    for v,f in bow(p+n*.022,n,.135,4,2,curve=.15,tail=1.5): o=mesh(v,f,band,ang=30); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.008
for z,w in ((1.195,.05),(1.145,.066),(1.10,.074)):
    y=-.085-.5*(1.195-z)-.02*(z<1.18); q=[(-w,y+.035),(-w*.55,y-.02),(-w*.2,y+.004),(w*.2,y-.026),(w*.6,y-.002),(w,y+.035)]; mesh([V((a*.5,b+.012,z)) for a,b in q]+[V((a,b-.012,z-.07-.014*(i%2))) for i,(a,b) in enumerate(q)],[(i,i+1,i+7,i+6) for i in range(5)],cream,ang=25)
# ——— руки опущены, ладони сложены перед юбкой ———
HG=V((0,-.285,.80))
for s in (-1,1):
    sh=V((s*.13,0,1.15)); el=V((s*.215,-.085,.975)); wr=V((s*.058,-.245,.86))
    limb([(sh,.052),(sh.lerp(el,.5),.05)],skin); limb([(sh.lerp(el,.45),.058),(el,.062),(el.lerp(wr,.55),.066),(wr,.062)],stock,n=7); limb([(sh.lerp(el,.1),.06),(sh.lerp(el,.25),.085),(sh.lerp(el,.5),.088),(sh.lerp(el,.68),.06)],rust2,n=7)
    t=(sh-el).normalized().to_track_quat('Z','Y').to_matrix().to_4x4(); lacer(sh.lerp(el,.2),.083,.083,.06,.35,10,3,mtx=t)
    p=HG+V((s*.004,-.014*(s>0),.02)); limb([(wr,.036),(wr.lerp(p,.6),.047),(p+V((-s*.012,0,-.03)),.044),(p+V((-s*.02,.004,-.07)),.022)],skin,n=6)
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
SEP=.46
def psc(u,f,k): # макушка -> вниз по черепу
    T=TOP+V((0,0,.03)); k=1.07+(k-1.07)*(.25+.75*smooth(0,.45,u)); return T.lerp(sk(f,.494,k),u/.16) if u<.16 else sk(f,.494-.300*((u-.16)/.84)**1.15,k)
BT=[(.70,.36,.24,.34),(.95,.33,.21,.33),(1.08,.30,.19,.31),(1.16,.26,.15,.28),(1.24,.12,.10,.16),(1.36,.01,.01,.01)]
def push(p,k): # мягко огибает плечи, руки и сложенные крылья
    if p.z>1.36: return p
    q=[np.interp(p.z,[b[0] for b in BT],[b[i] for b in BT]) for i in (1,2,3)]; r=math.hypot(p.x,p.y)+1e-6; cx,cy=p.x/r,p.y/r; ry=q[1] if cy<0 else q[2]; q[0]+=.12*smooth(-.2,.4,cy); d=((abs(cx)/q[0])**2.4+(abs(cy)/ry)**2.4)**(-1/2.4)+.03+(k-1.07)*.25-r; e=.035; a=e*math.log1p(math.exp(min(30,d/e))); return p+V((cx*a,cy*a,0))
FL=Field(psc,SEP,.030,13.5,lambda f,d:.10*smooth(0,.3,d)+.05*smooth(-.2,.9,math.sin(f))*smooth(0,.25,d),.20,push)
F0=-pi/2
def lock(f0,hw,s1,k,th=.040,a=.5,n=11,shift=None,s0=0): # гранёная прядь: две плоскости с ребром, острый конец
    rs=[]
    for i in range(n+1):
        t=i/n; s=s0+(s1-s0)*t; p,ax,nn,T=FL.frame(f0+(shift(t) if shift else 0),s,k); r=hw*ax.length*max(.015,taper(t,a)); w=ax.normalized(); w=(w-T*w.dot(T)).normalized(); h=th*min(1,r/.04)*min(1,.25+t*4); sag=r*r*(1.6 if r>.05 else 1)
        rs.append([p-w*r-nn*(sag+h*.15),p-w*r*.5+nn*(h*.55-sag*.25),p+w*r*.12+nn*h,p+w*r*.62+nn*(h*.5-sag*.35),p+w*r-nn*(sag+h*.15),p-nn*(h*.35)])
    return rings(rs,hair,head=True,ang=22)
def split(a,b,n,j=.16):
    c=[0]
    for _ in range(n): c.append(c[-1]+R.uniform(1-j,1+j))
    return [(a+(b-a)*(x+y)/2/c[-1],(b-a)*(y-x)/2/c[-1]) for x,y in zip(c,c[1:])]
U=R.uniform
for f,h in split(F0+1.0,F0+2*pi-1.0,9): lock(f,h*.98,SEP+U(.66,.76),1.10,a=.58,n=14)
for f,h in split(F0+.95,F0+2*pi-.95,8): lock(f,h*.98,SEP+U(.46,.56),1.23,a=.5,n=13)
for f,h in split(F0+.92,F0+2*pi-.92,7): lock(f,h*.97,SEP+U(.24,.33),1.36,a=.45,n=12)
spread=lambda f0:(lambda t:(f0-F0-.04)*.20*t*t)
zs=lambda z: SEP*(.16+.84*(max(0,.494-z)/.300)**(1/1.15)) if z>=.194 else SEP+.194-z # путь до высоты z над подбородком
for f,h,z in ((-.62,.24,.155),(-.18,.19,.235),(.20,.17,.225),(.58,.22,.16)): lock(F0+f,h,zs(z),1.13,a=.45,shift=spread(F0+f),n=9)
for f,h,z in ((-.80,.20,.085),(-.385,.215,.185),(.01,.17,.130),(.36,.165,.20),(.74,.20,.09)): lock(F0+f,h,zs(z),1.22,a=.40,shift=spread(F0+f),n=9)
for s in (-1,1): # пушистые пряди от чёлки по бокам: одна большая и два отщепа
    lock(F0+s*1.16,.18,SEP+.47,1.46,a=.55,n=14,th=.055); lock(F0+s*.90,.08,SEP+.27,1.46,a=.5,n=11,th=.045,shift=lambda t:-s*.10*t*t); lock(F0+s*1.44,.09,SEP+.34,1.46,a=.5,n=11,th=.045,shift=lambda t:s*.22*t*t)
for s in (-1,1): # крылышки у ушей: сложены вниз, силуэт с уступами перьев, два слоя «бумаги»
    o=FL.at(F0+s*1.10,SEP-.02,1.76); nn=V((-.50 if s<0 else .05,-1,.12)).normalized(); dn=V((s*.16,.06,-1)).normalized(); sd=dn.cross(nn).normalized(); sd=sd if sd.x*s>0 else -sd
    for off,g,O in ((0,1,[(-.035,.01),(.02,-.03),(.075,-.005),(.10,.06),(.105,.14),(.085,.125),(.088,.205),(.062,.18),(.060,.265),(.032,.225),(.018,.272),(-.008,.235),(-.03,.13)]),(.026,.62,[(-.045,.01),(.02,-.04),(.10,-.005),(.13,.07),(.125,.15),(.095,.125),(.085,.215),(.05,.165),(.03,.24),(-.002,.175),(-.035,.10)])):
        n=len(O); B=[o+sd*a*g+dn*b*g+nn*(off-.014*(a*g/.06)**2) for a,b in O]; c=o+sd*.025*g+dn*.07*g+nn*(off+.030); v=[p-nn*.010 for p in B]+B+[c,c-nn*.05]; mesh(v,[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)]+[(n+k,n+(k+1)%n,2*n) for k in range(n)]+[((k+1)%n,k,2*n+1) for k in range(n)],wing,head=True,ang=14)
q=Matrix.Rotation(.2,3,'Y')@Matrix.Rotation(.34,3,'X'); hcx=hc+V((0,-.01,.375)); n=14; rs=[]
for i in range(n+1):
    o=q@V((math.cos(2*pi*i/n),math.sin(2*pi*i/n),0)); u=q@V((0,0,1)); p=hcx+o*.375; rs.append([p+o*.013,p+u*.013,p-o*.013,p-u*.013])
rings(rs,halo,caps=False,head=True); st=hcx+q@V((.375*math.cos(-.6),.375*math.sin(-.6),0))
c=[V((math.cos(pi/2+i*pi/4),0,math.sin(pi/2+i*pi/4)))*(.065 if i%2==0 else .024) for i in range(8)]; mesh([st+p for p in c]+[st+V((0,-.028,0)),st+V((0,.028,0))],[(i,(i+1)%8,8) for i in range(8)]+[((i+1)%8,i,9) for i in range(8)],halo,head=True,ang=10)
# ——— большие крылья: пять гранёных плоскостей ———
for s in (-1,1):
    b=V((s*.06,.15,1.02)); J=[b,b+V((s*.13,.08,.15)),b+V((s*.235,.10,.17)),b+V((s*.30,.09,.04))]
    for p,an,L,w in [(J[3],-.02,.56,.07),(J[2].lerp(J[3],.5),-.06,.68,.07),(J[2],-.10,.74,.07),(J[1].lerp(J[2],.5),-.14,.66,.07),(J[1],-.16,.54,.07)]:
        d=V((s*math.sin(an),.08,-math.cos(an))); sd=V((1,.25*s,0)).normalized(); sd=(sd-d*sd.dot(d)).normalized(); ribbon([(p,w*.7,sd),(p+d*L*.4,w,sd),(p+d*L*.8,w*.85,sd),(p+d*L,w*.08,sd)],wing,th=.035)
    limb([(J[0],.03),(J[1],.065),(J[2],.07),(J[3],.045)],wing,n=6)
# ——— поза, свет ———
root=D.objects.new('r',None); hd=D.objects.new('h',None); S.collection.objects.link(root); S.collection.objects.link(hd); hd.parent=root; piv=V((0,.02,1.255)); hd.location=piv
for o in ALL:
    if o in HEAD: o.parent=hd; o.matrix_parent_inverse=Matrix.Translation(-piv)
    else: o.parent=root
root.rotation_euler=(.0,-.05,.52); hd.rotation_euler=(.11,.06,-.14)
def area(loc,t,size,p,c): l=D.lights.new('a','AREA'); l.size=size; l.energy=p; l.color=c; o=D.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(V(t)-V(loc)).to_track_quat('-Z','Y').to_euler()
w=D.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.28,.85,1); w.node_tree.nodes['Background'].inputs[1].default_value=.32
area((-2.8,-.1,1.7),(0,0,.9),1.2,210,(.15,1,.55)); area((.9,-2.8,1.9),(0,0,1.2),1.2,31,(1,.62,.86)); area((-1.2,-2.6,.5),(0,0,.6),1.6,46,(.56,.6,1)); area((-.3,-1.7,2.9),(0,0,1.5),1,34,(.72,.55,1)); area((2.4,1.0,2.0),(0,0,1),1,95,(1,.22,.72)); area((1.8,-1.2,.2),(0,0,.4),1,16,(1,.5,.6))
cm=D.cameras.new('c'); co=D.objects.new('c',cm); S.collection.objects.link(co); S.camera=co; cm.sensor_fit='VERTICAL'
if VIEW=='full': cm.lens=69; co.location=(0,-6.2,1.0); t=(-.03,0,.975)
else: cm.lens=65; co.location=(.02,-2.95,1.56); t=(.02,0,1.53)
co.rotation_euler=(V(t)-co.location).to_track_quat('-Z','Y').to_euler(); r=S.render; r.engine='CYCLES'; r.film_transparent=True; r.resolution_x,r.resolution_y=((1000,1400) if VIEW=='full' else (1000,800)); r.resolution_percentage=Q; S.cycles.samples=32; S.cycles.use_denoising=True; S.view_settings.view_transform='Standard'; r.image_settings.color_mode='RGBA'; r.filepath=OUT; bpy.ops.render.render(write_still=True)

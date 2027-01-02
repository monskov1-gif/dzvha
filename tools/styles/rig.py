# Скелет и упаковка .ppr: общие для Ноны (export.py) и остальных (cast.py). Координаты Blender: z вверх, лицо в −Y.
import bpy,json,struct,os,numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
def smooth(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
TIE=(0,.2914,1.7079); T2=(-.0026,.4469,1.3943); T3=(-.0145,.4544,1.1003); HC=(0,.02,1.87)
B=[('hips',-1,(0,0,.86)),('chest',0,(0,0,1.0)),('head',1,(0,.02,1.255))]; I={b[0]:i for i,b in enumerate(B)}
def bone(n,p,at): I[n]=len(B); B.append((n,I[p],tuple(at)))
for s,x in (('L',-1),('R',1)): # L — слева на экране
    bone('arm'+s,'chest',(x*.12,0,1.165)); bone('fore'+s,'arm'+s,(x*.315,0,1.150)); bone('hand'+s,'fore'+s,(x*.475,0,1.145)); bone('leg'+s,'hips',(x*.088,0,.80)); bone('shin'+s,'leg'+s,(x*.124,-.014,.56)); bone('foot'+s,'shin'+s,(x*.152,0,.20)); bone('wing'+s,'chest',(x*.05,.12,1.03)); bone('lock'+s,'head',(x*.19,-.06,1.28)); bone('lock2'+s,'lock'+s,(x*.24,-.10,.95))
for a in (('back','head',(0,.20,1.28)),('back2','back',(0,.27,.95)),('tail','head',TIE),('tail2','tail',T2),('tail3','tail2',T3),('train','hips',(0,.06,.88)),('train2','train',(0,.26,.56)),('halo','head',HC),('stars','halo',HC)): bone(*a)
def W(a,b,t): return (I[a],I[b],t) # t — доля второй кости
def weight(tag,mat,p,s,zone):
    x,y,z=p; S='R' if s>0 else 'L'
    if tag in I: return W(tag,tag,0)
    if tag=='torso': return W('hips','chest',smooth(.93,1.04,z))
    if tag=='gown': return W('hips','chest',smooth(.93,1.04,z)) if z>.80 else W('hips','leg'+('R' if x>0 else 'L'),.62*(1-smooth(.35,.78,z))*min(1,abs(x)/.07)*(1 if y<.05 else max(.25,1-(y-.05)*5)))
    if tag=='train_': return W('hips','train',1-smooth(.72,.90,z)) if z>.60 else W('train','train2',1-smooth(.40,.60,z))
    if tag=='cape': return W('chest','train',1-smooth(.80,1.08,z)) if z>.62 else W('train','train2',1-smooth(.38,.62,z))
    if tag=='legs':
        if zone=='foot': return W('shin'+S,'foot'+S,1)
        if zone=='low': return W('leg'+S,'shin'+S,1)
        return W('hips','leg'+S,1-smooth(.76,.86,z)) if z>.66 else W('leg'+S,'shin'+S,1-smooth(.47,.63,z))
    if tag=='arms':
        x=abs(x); return W('chest','arm'+S,smooth(.085,.155,x)) if x<.23 else W('arm'+S,'fore'+S,smooth(.285,.345,x)) if x<.42 else W('fore'+S,'hand'+S,smooth(.462,.495,x))
    if tag=='hair':
        a,b=('back','back2') if zone=='b' else ('lock'+S,'lock2'+S); return W('head',a,1-smooth(1.14,1.38,z)) if z>1.10 else W(a,b,1-smooth(.78,1.06,z))
    if tag=='tail_': t=max(0,(TIE[2]-z)/.98+.1) if y>TIE[1]-.02 else 0; return W('head','tail',smooth(.0,.12,t)) if t<.2 else W('tail','tail2',smooth(.24,.50,t)) if t<.52 else W('tail2','tail3',smooth(.54,.80,t))
    raise KeyError(tag)
toY=lambda a:np.stack([a[...,0],a[...,2],-a[...,1]],-1) # z вверх -> y вверх
f3=lambda a:[round(float(x),5) for x in a]
def pack(dst,objs,TAGS,PARTS=(),K=6,AO_R=.30):
    dg=bpy.context.evaluated_depsgraph_get(); hexof={}
    def col(m):
        if m.name not in hexof: b=m.node_tree.nodes['Principled BSDF'].inputs; hexof[m.name]=[round(255*(c**(1/2.2))) for c in b['Base Color'].default_value[:3]]+[255 if b['Emission Strength'].default_value>0 and m.name!='sand' or m.name=='sand' else 128 if m.name=='skin' else 0]
        return hexof[m.name]
    P_=[];N_=[];C_=[];J_=[];T_=[];U_=[];F=[];fs=None;bv=[];bf=[]; objs=sorted(objs,key=lambda o:o.data.materials[0].name=='face')
    for o in objs:
        tag=TAGS[o.name]; m=o.data.materials[0]; me=o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); co=np.array([v.co[:] for v in me.vertices]); cn=me.corner_normals; c=co.mean(0); lo,hi=co.min(0),co.max(0)
        if hexcol:=col(m)[3]!=255: b0=len(bv); bv+=[V(q) for q in co]; bf+=[tuple(b0+i for i in t.vertices) for t in me.loop_triangles]
        s=c[0]; zone=''; cl=tag in('train_','gown','cape') or tag=='torso' and hi[2]<.90 and lo[2]<.78 and hi[0]-lo[0]>.3 # ткань: в игре её отодвигают ноги
        if tag=='foot': tag,zone='legs','foot'
        if tag=='low': tag,zone='legs','low'
        if tag=='legs' and not zone: zone='foot' if hi[2]<.36 and m.name in('boot','sole','lilac','stock') else 'low' if hi[2]<.60 and m.name in('knit','band') and abs(c[2]-.6)>.08 else ''
        if tag=='hair': low=co[co[:,2]<=np.median(co[:,2])]; c2=low.mean(0); zone='b' if c2[1]>.07 else 'f'; s=c2[0]
        uv=me.uv_layers[0].data if m.name=='face' else None; key={}
        if uv and fs is None: fs=len(F)
        for t in me.loop_triangles:
            tr=[]
            for li,vi in zip(t.loops,t.vertices):
                n=cn[li].vector; k=(vi,round(n.x,2),round(n.y,2),round(n.z,2))
                if k not in key:
                    key[k]=len(P_); P_.append(co[vi]); N_.append(n[:]); C_.append(col(m) if not cl else col(m)[:3]+[64]); a,b,w=weight(tag,m.name,co[vi],s,zone); J_.append((a,b)); T_.append(w); U_.append(uv[li].uv[:] if uv else (0,0))
                tr.append(key[k])
            F.append(tr)
    P_=np.array(P_).reshape(-1,3);N_=np.array(N_).reshape(-1,3); AO=[]
    if bv: # мягкое затенение складок
        T=BVHTree.FromPolygons(bv,bf); rs=np.random.RandomState(1); D_=rs.normal(size=(40,3)); D_/=np.linalg.norm(D_,axis=1)[:,None]; memo={}
        for p,n in zip(P_,N_):
            k=tuple(np.round(p,3))+tuple(np.round(n,1))
            if k not in memo:
                q=V(p)+V(n)*.006; h=0
                for d in D_:
                    hit=T.ray_cast(q,V(d+n*1.02).normalized(),AO_R)[3]
                    if hit is not None: h+=1-(hit/AO_R)**.7*.9
                memo[k]=1-h/len(D_)
            AO.append(memo[k])
    else: AO=[1]*len(P_)
    wp=[[] for _ in range(K)]; wc=[];wj=[];wf=[] # крылья: K положений раскрытия, нормали считает шейдер
    for o,h_,fn in PARTS:
        me=o.data; me.calc_loop_triangles(); b0=len(wc); M_=[fn(k/(K-1)) for k in range(K)]; c=M_[-1]@me.vertices[0].co; S='R' if c.x>0 else 'L'
        for v in me.vertices:
            for k in range(K): wp[k].append((M_[k]@v.co)[:])
            wc.append(col(me.materials[0])); wj.append(I['head'] if h_ else I['wing'+S])
        wf+=[[b0+i for i in t.vertices] for t in me.loop_triangles]
    P_=toY(P_); N_=toY(N_); wp=toY(np.array(wp).reshape(K,-1,3)); allp=np.concatenate([P_,wp.reshape(-1,3)]); lo,hi=allp.min(0),allp.max(0); q16=lambda a:np.round((a-lo)/(hi-lo)*65535).astype('<u2')
    ar=[q16(P_),np.round(N_*127).astype('i1'),np.array(C_,'u1'),np.round(np.array(AO)*255).astype('u1'),np.array(J_,'u1'),np.round(np.array(T_)*255).astype('u1'),np.round(np.clip(np.array(U_),0,1)*65535).astype('<u2'),np.array(F,'<u4' if len(P_)>65535 else '<u2')]
    if wc: ar+=[q16(wp),np.array(wc,'u1'),np.array(wj,'u1'),np.array(wf,'<u2')]
    H=dict(n=len(P_),t=len(F),ix=2 if len(P_)<65536 else 4,lo=f3(lo),hi=f3(hi),face=[fs*3,(len(F)-fs)*3] if fs is not None else None,wn=len(wc),wt=len(wf),wk=K,bones=[[n,p,f3((a[0],a[2],-a[1]))] for n,p,a in B]); j=json.dumps(H,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
    with open(dst,'wb') as f:
        f.write(struct.pack('<I',len(j))+j)
        for a in ar: b=a.tobytes(); f.write(b+b'\0'*(-len(b)%4))
    print('OK',os.path.basename(dst),H['n'],H['t'],H['wn'],H['wt'],os.path.getsize(dst))

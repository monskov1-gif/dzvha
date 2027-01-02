# Нона для игры: та же сцена, что в paper.py, но вместо рендера — сетка с костями и раскрытием крыльев по кадрам.
# POSE=T python export.py nona.ppr   (рядом нужны kit.py, pface.py, face_p.png, lace.png)
import sys,os,json,struct,math,numpy as np
DST=os.path.abspath(sys.argv[1]); os.environ['POSE']='T'; os.environ['WINGS']='0'; sys.argv=['paper.py','x','full','1']
src=open('paper.py').read().split('# ——— поза, свет ———')[0]; TAG=['x']; TAGS={}
def ins(mark,tag):
    global src; assert src.count(mark)==1,(mark,src.count(mark)); src=src.replace(mark,f"TAG[0]='{tag}'\n"+mark)
assert src.count('ALL.append(o);')==1; src=src.replace('ALL.append(o);','ALL.append(o); TAGS[o.name]=TAG[0];')
for a,b in (('if TP: # ноги','legs'),('# ——— шлейф','train'),('# ——— торс','torso'),('if TP: # банты на чулках','legs'),("TB=tree('rust2'",'torso'),('# ——— руки','arms'),('# ——— голова','head'),('# ——— волосы','hair'),('# хвост: собран','tail'),('FL.soft=True\nfor f in (0,pi):','hair'),('PARTS=[] #','hwing'),("q=Matrix.Rotation(.2,3,'Y')",'halo'),('for a,rr,h,z in ((-2.35','stars'),('# ——— большие крылья','bwing')): ins(a,b)
# в игре руки опущены: вырез в волосах над плечом, оставленный под Т-позу, закрыт тремя короткими прядями с каждой стороны
a_='for s in (-1,1): # пушистые пряди от чёлки'; assert src.count(a_)==1
src=src.replace(a_,'''TP=False; BT_=BT; BT=[(.95,.27,.20,.30),(1.10,.265,.19,.28),(1.20,.24,.17,.26),(1.28,.16,.10,.16),(1.38,.01,.01,.01)]; w1_=FL.wave,FL.swing; FL.wave,FL.swing=.012,.10
for f in (0,pi): [lock(f+(o_ if f<1 else -o_),.27,SEP+l_,k_,a=.45,n=14,th=.045) for o_,l_,k_ in ((-.16,.24,1.06),(.14,.31,1.04),(.44,.31,1.08))]
FL.wave,FL.swing=w1_
TP=True; BT=BT_
'''+a_); exec(compile(src,'paper.py','exec')); dg=bpy.context.evaluated_depsgraph_get(); parts={o.name:(h,f) for o,h,f in PARTS}
B=[('hips',-1,(0,0,.86)),('chest',0,(0,0,1.0)),('head',1,(0,.02,1.255))]; I={b[0]:i for i,b in enumerate(B)}
def bone(n,p,at): I[n]=len(B); B.append((n,I[p],tuple(at)))
for s,x in (('L',-1),('R',1)): # L — слева на экране
    bone('arm'+s,'chest',(x*.12,0,1.165)); bone('fore'+s,'arm'+s,(x*.315,0,1.150)); bone('hand'+s,'fore'+s,(x*.475,0,1.145)); bone('leg'+s,'hips',(x*.088,0,.80)); bone('shin'+s,'leg'+s,(x*.124,-.014,.56)); bone('foot'+s,'shin'+s,(x*.152,0,.20)); bone('wing'+s,'chest',(x*.05,.12,1.03)); bone('lock'+s,'head',(x*.19,-.06,1.28)); bone('lock2'+s,'lock'+s,(x*.24,-.10,.95))
bone('back','head',(0,.20,1.28)); bone('back2','back',(0,.27,.95)); bone('tail','head',tuple(tie)); bone('tail2','tail',tuple(tail(.38))); bone('tail3','tail2',tuple(tail(.68))); bone('train','hips',(0,.06,.88)); bone('train2','train',(0,.26,.56)); bone('halo','head',tuple(hcx)); bone('stars','halo',tuple(hcx))
def W(a,b,t): return (I[a],I[b],t) # t — доля второй кости
def weight(tag,mat,p,s,zone): 
    x,y,z=p; S='R' if s>0 else 'L'
    if tag=='torso': return W('hips','chest',smooth(.93,1.04,z))
    if tag=='train': return W('hips','train',smooth(.90,.72,z) if False else 1-smooth(.72,.90,z)) if z>.60 else W('train','train2',1-smooth(.40,.60,z))
    if tag=='legs':
        if zone=='foot': return W('shin'+S,'foot'+S,1)
        if mat in('knit','band') and zone=='low': return W('leg'+S,'shin'+S,1)
        return W('hips','leg'+S,1-smooth(.76,.86,z)) if z>.66 else W('leg'+S,'shin'+S,1-smooth(.47,.63,z))
    if tag=='arms':
        x=abs(x); return W('chest','arm'+S,smooth(.085,.155,x)) if x<.23 else W('arm'+S,'fore'+S,smooth(.285,.345,x)) if x<.42 else W('fore'+S,'hand'+S,smooth(.462,.495,x))
    if tag=='head': return W('head','head',0)
    if tag=='hair':
        a,b=('back','back2') if zone=='b' else ('lock'+S,'lock2'+S); return W('head',a,1-smooth(1.14,1.38,z)) if z>1.10 else W(a,b,1-smooth(.78,1.06,z))
    if tag=='tail': t=max(0,(tie.z-z)/.98+.1) if y>tie.y-.02 else 0; return W('head','tail',smooth(.0,.12,t)) if t<.2 else W('tail','tail2',smooth(.24,.50,t)) if t<.52 else W('tail2','tail3',smooth(.54,.80,t))
    return W('head',tag,1)
# сетка: позиции, нормали углов, цвета
P_=[];N_=[];C_=[];J_=[];T_=[];U_=[];F=[];GR=[];V_=[];bv=[];bf=[]
hexof={}; col=lambda m:hexof.setdefault(m.name,[round(255*(c**(1/2.2))) for c in m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]]+[255 if m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value>0 and m.name in('halo','sand') else 0])
body=[o for o in ALL if o.name not in parts]; body.sort(key=lambda o:o.data.materials[0].name=='face')
for o in body:
    tag=TAGS[o.name]; m=o.data.materials[0]; me=o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); nv=len(me.vertices); co=np.array([v.co[:] for v in me.vertices]); cn=me.corner_normals; c=co.mean(0); lo,hi=co.min(0),co.max(0)
    b0=len(bv); bv+=[V(q) for q in co]; bf+=[tuple(b0+i for i in t.vertices) for t in me.loop_triangles]
    s=c[0]; zone=''
    if tag=='legs': zone='foot' if hi[2]<.36 and m.name in('boot','sole','lilac','stock') else 'low' if hi[2]<.60 and m.name in('knit','band') and abs(c[2]-.6)>.08 else ''
    if tag=='hair': low=co[co[:,2]<np.median(co[:,2])] if len(co)>8 else co; c2=low.mean(0); zone='b' if c2[1]>.07 else 'f'; s=c2[0]
    uv=me.uv_layers[0].data if m.name=='face' else None; key={}; start=len(F)*3
    for t in me.loop_triangles:
        tr=[]
        for li,vi in zip(t.loops,t.vertices):
            n=cn[li].vector; k=(vi,round(n.x,2),round(n.y,2),round(n.z,2))
            if k not in key:
                key[k]=len(P_); P_.append(co[vi]); N_.append(n[:]); C_.append(col(m)); a,b,w=weight(tag,m.name,co[vi],s,zone); J_.append((a,b)); T_.append(w); U_.append(uv[li].uv[:] if uv else (0,0))
            tr.append(key[k])
        F.append(tr)
    if GR and GR[-1][0]==(m.name=='face'): GR[-1][2]=len(F)*3-GR[-1][1]
    else: GR.append([m.name=='face',start,len(F)*3-start])
# мягкое затенение складок
T=BVHTree.FromPolygons(bv,bf); P_=np.array(P_);N_=np.array(N_); rs=np.random.RandomState(1); D_=rs.normal(size=(40,3)); D_/=np.linalg.norm(D_,axis=1)[:,None]; memo={}; AO=[]
for p,n in zip(P_,N_):
    k=tuple(np.round(p,3))+tuple(np.round(n,1))
    if k not in memo:
        q=V(p)+V(n)*.006; h=0
        for d in D_:
            d=d+n*1.02; hit=T.ray_cast(q,V(d).normalized(),.30)[3]
            if hit is not None: h+=1-(hit/.30)**.7*.9
        memo[k]=1-h/len(D_)
    AO.append(memo[k])
# крылья: 6 положений раскрытия, нормали считает шейдер
K=6; wp=[[] for _ in range(K)]; wc=[];wj=[];wf=[]
for o,h_,fn in PARTS:
    me=o.data; me.calc_loop_triangles(); b0=len(wc); M_=[fn(k/(K-1)) for k in range(K)]; c=M_[-1]@me.vertices[0].co; S='R' if c.x>0 else 'L'
    for v in me.vertices:
        for k in range(K): wp[k].append((M_[k]@v.co)[:])
        wc.append(col(me.materials[0])); wj.append(I['head'] if h_ else I['wing'+S])
    wf+=[[b0+i for i in t.vertices] for t in me.loop_triangles]
toY=lambda a:np.stack([a[...,0],a[...,2],-a[...,1]],-1) # z вверх -> y вверх
P_=toY(P_); N_=toY(N_); wp=toY(np.array(wp)); allp=np.concatenate([P_,wp.reshape(-1,3)]); lo,hi=allp.min(0),allp.max(0); q16=lambda a:np.round((a-lo)/(hi-lo)*65535).astype('<u2')
ar=[q16(P_),np.round(N_*127).astype('i1'),np.array(C_,'u1'),np.round(np.array(AO)*255).astype('u1'),np.array(J_,'u1'),np.round(np.array(T_)*255).astype('u1'),np.round(np.clip(np.array(U_),0,1)*65535).astype('<u2'),np.array(F,'<u4' if len(P_)>65535 else '<u2'),q16(wp),np.array(wc,'u1'),np.array(wj,'u1'),np.array(wf,'<u2')]
f3=lambda a:[round(float(x),5) for x in a]
H=dict(n=len(P_),t=len(F),ix=2 if len(P_)<65536 else 4,lo=f3(lo),hi=f3(hi),face=[g[1:] for g in GR if g[0]][0],wn=len(wc),wt=len(wf),wk=K,bones=[[n,p,f3((a[0],a[2],-a[1]))] for n,p,a in B]); j=json.dumps(H,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
with open(DST,'wb') as f:
    f.write(struct.pack('<I',len(j))+j)
    for a in ar: b=a.tobytes(); f.write(b+b'\0'*(-len(b)%4))
print('OK',H['n'],H['t'],H['wn'],H['wt'],os.path.getsize(DST),GR)

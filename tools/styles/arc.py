import bpy, sys, math, random, os
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion
A=sys.argv[sys.argv.index('--')+1:]; STYLE=A[0]; OUT=A[1]; VIEW=A[2] if len(A)>2 else 'full'; Q=float(A[3]) if len(A)>3 else .5
PAPER=STYLE=='paper'; R=random.Random(7); pi=math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
HC=V((0,-.01,1.56)) # центр головы
parts=[]
def cat(pts,n):
    pts=[V(p) for p in pts]; q=[pts[0]*2-pts[1]]+pts+[pts[-1]*2-pts[-2]]; m=len(pts)-1; o=[]
    for i in range(n+1):
        u=i/n*m; k=min(int(u),m-1); t=u-k; a,b,c,d=q[k:k+4]; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o
def lerp(xs,t):
    u=t*(len(xs)-1); k=min(int(u),len(xs)-2); return xs[k]+(xs[k+1]-xs[k])*(u-k)
def mesh(name,v,f,mat,group='body',smooth=True,col=None,uv=None):
    if PAPER and uv is None and mat.name!='halo': # каждая грань отдельным листком со своим тоном
        k0=.34 if mat.name=='hair' else .1; c0=col or [(1,1,1)]*len(v); nv=[];nf=[];nc=[]
        for q in f:
            t=1+R.uniform(-k0,k0*1.3); tv=V((t*R.uniform(.92,1.08),t*.98,t*R.uniform(.92,1.1))); i0=len(nv); m=sum((V(c0[i]) for i in q),V())/len(q)
            for i in q: nv.append(v[i]); nc.append([x*y for x,y in zip(m,tv)])
            nf.append(tuple(range(i0,i0+len(q))))
        v,f,col=nv,nf,nc
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v],[],f); me.update(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(mat)
    for p in me.polygons: p.use_smooth=smooth and (not PAPER or name=='head')
    ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); 
    for i in range(len(v)): ca.data[i].color=(*((col[i] if col else (1,1,1))),1)
    if uv:
        l=me.uv_layers.new(name='UV')
        for p in me.polygons:
            for li in p.loop_indices: l.data[li].uv=uv[me.loops[li].vertex_index]
    o['g']=group; parts.append(o); return o
def rings(name,rs,mat,group='body',caps=True,cols=None):
    n=len(rs[0]); v=[p for r in rs for p in r]; f=[]
    for i in range(len(rs)-1):
        for j in range(n): a=i*n+j; b=i*n+(j+1)%n; f.append((a,b,b+n,a+n))
    if caps: f+= [tuple(range(n-1,-1,-1)),tuple(range((len(rs)-1)*n,len(rs)*n))]
    return mesh(name,v,f,mat,group,col=[c for c in cols for _ in range(n)] if cols else None)
N=lambda hi,lo: lo if PAPER else hi
def loft(name,zs,mat,disp=None,seg=64,group='body',caps=True,cols=None,steps=40): # zs: (z,cx,cy,rx,ry)
    seg=N(seg,9); steps=N(steps,len(zs)-1); rs=[]; cc=[]
    for i in range(steps+1):
        t=i/steps; z,cx,cy,rx,ry=[lerp([q[k] for q in zs],t) for k in range(5)] if PAPER else [x for x in (cat([(q[0],q[1],q[2]) for q in zs],steps)[i])]+list(cat([(q[3],q[4],0) for q in zs],steps)[i])[:2]
        r=[]
        for j in range(seg):
            a=2*pi*j/seg; d=disp(a,t) if disp else 1; r.append(V((cx+rx*math.cos(a)*d,cy+ry*math.sin(a)*d,z)))
        rs.append(r); cc.append(lerp([V(c) for c in cols],t) if cols else V((1,1,1)))
    return rings(name,rs,mat,group,caps,cc)
def tube(name,pts,rad,mat,seg=16,steps=20,group='body',flat=1,up=V((0,-1,0)),cols=None,disp=None,bulge=None):
    seg=N(seg,5); steps=N(steps,max(2,min(steps,len(pts)+1))); c=cat(pts,steps); rs=[]; cc=[]
    for i,p in enumerate(c):
        T=(c[min(i+1,steps)]-c[max(i-1,0)]).normalized(); u=up(p) if callable(up) else up; w=T.cross(u); w=w.normalized() if w.length>1e-4 else V((1,0,0)); h=w.cross(T).normalized(); t=i/steps; r=lerp(rad,t); rr=[]
        for j in range(seg): a=2*pi*j/seg; d=disp(a,t) if disp else 1; rr.append(p+w*math.cos(a)*r*d+h*math.sin(a)*r*flat*d)
        rs.append(rr); cc.append(lerp([V(k) for k in cols],t) if cols else V((1,1,1)))
    return rings(name,rs,mat,group,True,cc)
def ball(name,c,r,mat,group='body',sc=(1,1,1),u=24,w=14):
    u=N(u,7);w=N(w,5); rs=[]
    for i in range(1,w): a=pi*i/w; rs.append([V(c)+V((r*sc[0]*math.sin(a)*math.cos(2*pi*j/u),r*sc[1]*math.sin(a)*math.sin(2*pi*j/u),-r*sc[2]*math.cos(a))) for j in range(u)])
    return rings(name,rs,mat,group)
def ruffle(name,c,rx,ry,drop,wave,n,mat,tilt=None,group='body',col=((1,1,1),(.75,.7,.75)),out=.03,arc=(0,2*pi)):
    seg=N(150,26); st=N(7,2); v=[];f=[];cs=[];uv=[]; T=tilt or Matrix()
    for i in range(st+1):
        t=i/st
        for j in range(seg+1):
            a=arc[0]+(arc[1]-arc[0])*j/seg; k=1+ (out*t**.8+wave*t*math.sin(a*n)+wave*.4*t*math.sin(a*n*1.7+2))/max(rx,.01); uv.append((j/seg*max(6,round(2*pi*rx/(drop*1.1)))*(arc[1]-arc[0])/(2*pi),1-t)); v.append(V(c)+T@V((rx*k*math.cos(a),ry*k*math.sin(a),-drop*t*(1+.16*math.sin(a*n*.5+1))))); cs.append(V(col[0]).lerp(V(col[1]),t))
    for i in range(st):
        for j in range(seg): a=i*(seg+1)+j; f.append((a,a+1,a+seg+2,a+seg+1))
    return mesh(name,v,f,LACE.get(mat.name,mat),group,col=cs,uv=uv)
# ——— материалы ———
def rgb(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255)**2.2) for i in (0,2,4))
mats={}
LACE={}
def M(name,c,rough=.6,brush=.28,emit=0,img=None,metal=0,sheen=0,scale=(7,7,2.2),alpha=False):
    if name in mats: return mats[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; col=rgb(c); m.use_backface_culling=False
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if PAPER:
        b.inputs['Roughness'].default_value=.95; b.inputs['Specular IOR Level'].default_value=0
    at=n.new('ShaderNodeAttribute'); at.attribute_name='Col'; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; l.new(at.outputs['Color'],mx.inputs[7])
    if img:
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); t.extension='EXTEND'; t.interpolation='Closest' if PAPER else 'Cubic'; src=t.outputs['Color']
        if alpha:
            t.extension='REPEAT'; l.new(t.outputs['Alpha'],b.inputs['Alpha']); r=n.new('ShaderNodeRGB'); r.outputs[0].default_value=(*col,1); src=r.outputs[0]
    else:
        r=n.new('ShaderNodeRGB'); r.outputs[0].default_value=(*col,1); src=r.outputs[0]
    if not PAPER and brush: # мазки: вытянутый шум, разбитый на плоские ступени
        tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; mp.inputs['Rotation'].default_value=(0,.35,.2); ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3.4; ns.inputs['Detail'].default_value=4; ns.inputs['Roughness'].default_value=.62; ns.inputs['Distortion'].default_value=.25; rp=n.new('ShaderNodeValToRGB'); rp.color_ramp.interpolation='EASE'; e=rp.color_ramp.elements
        for i,(p,k,tint) in enumerate([(.34,1-brush*1.5,(.86,.84,1.12)),(.46,1-brush*.4,(.95,.95,1.04)),(.56,1+brush*.4,(1.02,1,.97)),(.68,1+brush*1.7,(1.1,1,.88))]):
            q=e[i] if i<2 else e.new(p); q.position=p; q.color=(*[k*t for t in tint],1)
        l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],ns.inputs[0]); l.new(ns.outputs[0],rp.inputs[0]); m2=n.new('ShaderNodeMix'); m2.data_type='RGBA'; m2.blend_type='MULTIPLY'; m2.inputs[0].default_value=1; l.new(src,m2.inputs[6]); l.new(rp.outputs[0],m2.inputs[7]); src=m2.outputs[2]
        # светлые рёбра и тёмные впадины, как будто прописаны кистью
        ge=n.new('ShaderNodeNewGeometry'); ed_=n.new('ShaderNodeValToRGB'); z=ed_.color_ramp.elements; z[0].position=.40; z[0].color=(.42,.34,.5,1); z[1].position=.475; z[1].color=(1,1,1,1); y=z.new(.535); y.color=(1,1,1,1); y=z.new(.60); y.color=(1.75,1.5,1.3,1); l.new(ge.outputs['Pointiness'],ed_.inputs[0]); m3=n.new('ShaderNodeMix'); m3.data_type='RGBA'; m3.blend_type='MULTIPLY'; m3.inputs[0].default_value=.0 if name in('face','skin','feath') else .85; l.new(src,m3.inputs[6]); l.new(ed_.outputs[0],m3.inputs[7]); src=m3.outputs[2]
        bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.22; bu.inputs['Distance'].default_value=.006; l.new(ns.outputs[0],bu.inputs['Height']); l.new(bu.outputs[0],b.inputs['Normal'])
    l.new(src,mx.inputs[6]); l.new(mx.outputs[2],b.inputs['Base Color'])
    if emit: l.new(mx.outputs[2],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    mats[name]=m; return m
def PM(name,img,em,rough=.6):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.getcwd()+'/'+img); t.interpolation='Cubic'; t.extension='EXTEND' if 'face' in img else 'REPEAT'; l.new(t.outputs['Color'],p.inputs['Base Color']); l.new(t.outputs['Color'],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=em; p.inputs['Roughness'].default_value=rough; p.inputs['Specular IOR Level'].default_value=.25; return m
hairT=PM('hairT','hair_a.png',.4,.7)
skin=M('skin','#dfb9b2',.6,.05,emit=.22); hair=M('hair','#1f1825' if not PAPER else '#2b2035',.42,.22,scale=(26,26,1.0)); rust=M('rust','#5c3830' if not PAPER else '#9a5b48',.78,.09); rustL=M('rustL','#794d44' if not PAPER else '#b0735c',.78,.09); dark=M('dark','#4a2d2b' if not PAPER else '#6b3c38',.75); corset=M('corset','#33262a',.42,.3); peach=M('peach','#cf9a85' if not PAPER else '#f2c2a4',.8,.14); jab=M('jab','#c9937c',.75,.18); boot=M('boot','#35252b' if not PAPER else '#7a5464',.35,.4); feath=M('feath','#d2c8ce' if not PAPER else '#ece6e6',.8,.1); gold=M('gold','#d8a04a',.28,.25,metal=.85); halo=M('halo','#fff0d8',.5,0,emit=5); wood=M('wood','#3b2230',.9)
if PAPER: LACE={'peach':M('lace','#ffe6d6',.9,0,img='lace.png',alpha=True),'jab':M('lace2','#f4c0ac',.9,0,img='lace.png',alpha=True)}
exec(open('abuild.py').read())

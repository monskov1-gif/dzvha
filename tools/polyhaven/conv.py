import bpy,sys,json,os,numpy as np
a=sys.argv[sys.argv.index('--')+1:];O='/root/scans/out/'
for spec in a:
    p=spec.split(':');n=p[0];tr=int(p[1]);keep=p[2].split('+') if len(p)>2 and p[2] else None;out=p[3] if len(p)>3 else n
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f'/root/ph/{n}/{n}.gltf')
    G=json.load(open(f'/root/ph/{n}/{n}.gltf'));im=[x['uri'] for x in G['images']];tx=[t['source'] for t in G['textures']];M={}
    for m in G['materials']:
        b=m.get('pbrMetallicRoughness',{});g=lambda d,k:os.path.basename(im[tx[d[k]['index']]]) if k in d else None
        M[m['name']]=dict(map=g(b,'baseColorTexture'),arm=g(b,'metallicRoughnessTexture'),nor=g(m,'normalTexture'),alpha=m.get('alphaMode','OPAQUE'))
    ob=[o for o in bpy.data.objects if o.type=='MESH' and (not keep or o.name in keep)];tot=0
    for o in ob: o.data.calc_loop_triangles();tot+=len(o.data.loop_triangles)
    P={}
    for o in ob:
        if tot>tr: d=o.modifiers.new('d','DECIMATE');d.ratio=tr/tot;d.use_collapse_triangulate=True
        e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles();e.calc_normals_split();mw=np.array(o.matrix_world);nl=len(e.loops)
        v=np.zeros(len(e.vertices)*3,'f');e.vertices.foreach_get('co',v);v=v.reshape(-1,3);li=np.zeros(nl,'i');e.loops.foreach_get('vertex_index',li);N=np.zeros(nl*3,'f');e.loops.foreach_get('normal',N);N=N.reshape(-1,3);U=np.zeros(nl*2,'f')
        if e.uv_layers: e.uv_layers[0].data.foreach_get('uv',U)
        U=U.reshape(-1,2);T=np.zeros(len(e.loop_triangles)*3,'i');e.loop_triangles.foreach_get('loops',T);T=T.reshape(-1,3);mi=np.zeros(len(T),'i');e.loop_triangles.foreach_get('material_index',mi)
        V=v[li]@mw[:3,:3].T+mw[:3,3];N=N@np.linalg.inv(mw[:3,:3]);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);V=V[:,[0,2,1]]*[1,1,-1];N=N[:,[0,2,1]]*[1,1,-1]
        for k in set(mi): P.setdefault(o.material_slots[k].material.name.split('.')[0],[]).append((V,N,U,T[mi==k]))
    al=np.vstack([x[0][np.unique(x[3])] for q in P.values() for x in q]);lo,hi=al.min(0),al.max(0);c=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]);lo=lo-c;hi=hi-c
    VV,NN,UU,TT,gr=[],[],[],[],[];base=0;ic=0
    for mn,q in P.items():
        V=np.vstack([x[0] for x in q])-c;N=np.vstack([x[1] for x in q]);U=np.vstack([x[2] for x in q]);off=np.cumsum([0]+[len(x[0]) for x in q]);T=np.vstack([x[3]+off[i] for i,x in enumerate(q)])
        K=np.c_[np.round((V-lo)/(hi-lo)*65535),np.round(N*60),np.round(U*4096)].astype(np.int64);K=K[T.ravel()];_,ix,iv=np.unique(K,axis=0,return_index=True,return_inverse=True);s=T.ravel()[ix]
        VV.append(V[s]);NN.append(N[s]);UU.append(U[s]);TT.append(iv.reshape(-1)+base);gr.append([ic,len(iv),mn]);ic+=len(iv);base+=len(s)
    V,N,U,T=map(np.concatenate,(VV,NN,UU,TT));u0,u1=U.min(0),U.max(0);it='<u2' if len(V)<65536 else '<u4'
    parts=[np.round((V-lo)/(hi-lo)*65535).astype('<u2').tobytes(),np.round(N*127).astype(np.int8).tobytes(),np.round((U-u0)/np.maximum(u1-u0,1e-9)*65535).astype('<u2').tobytes(),T.astype(it).tobytes()]
    h=dict(n=len(V),t=len(T)//3,lo=[round(float(x),4) for x in lo],hi=[round(float(x),4) for x in hi],ix=2 if it=='<u2' else 4,uv=[float(x) for x in (*u0,*u1)],gr=[[s,c,M.get(m,{})] for s,c,m in gr])
    pad=lambda b:b+b'\0'*(-len(b)%4);hb=json.dumps(h).encode();hb+=b' '*(-len(hb)%4)
    open(O+out+'.mdl','wb').write(len(hb).to_bytes(4,'little')+hb+b''.join(map(pad,parts)));print('OK',out,len(V),len(T)//3,(hi-lo).round(2),[g[2] for g in gr])

# скан → компактная модель: упрощение, нормали с оригинала, вершинное затенение (AO)
import sys,numpy as np,trimesh,fast_simplification as fs,json
from scipy.spatial import cKDTree
name,f,up,yaw,tris,tilt=sys.argv[1:7]; yaw=float(yaw);tris=int(tris);tilt=eval(tilt)
m=trimesh.load(f,process=False,force='mesh'); 
V=np.asarray(m.vertices,np.float64);F=np.asarray(m.faces)
# склейка вершин
k=np.round((V-V.min(0))/np.ptp(V,0).max()*2e6).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);V=V[ix];F=inv.reshape(-1)[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
R={'+Y':np.eye(3),'-Y':np.diag([1,-1,-1.]),'+Z':np.array([[1,0,0],[0,0,1],[0,-1,0.]]),'-Z':np.array([[1,0,0],[0,0,-1],[0,1,0.]])}[up]
def rot(ax,a):
  a=np.radians(a);c,s=np.cos(a),np.sin(a);return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]])}[ax]
for ax,a in tilt: R=rot(ax,a)@R
R=rot('y',yaw)@R; V=V@R.T; lo,hi=V.min(0),V.max(0); H=hi[1]-lo[1]; V=(V-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])/H
def nrm(V,F):
  n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
  for i in range(3):
    for d in range(3): N[:,d]+=np.bincount(F[:,i],n[:,d],len(V))
  return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-20)
vol=(V[F[:,0]]*np.cross(V[F[:,1]],V[F[:,2]])).sum()
if vol<0: F=F[:,::-1]
N=nrm(V,F)
v,t=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=tris) if len(F)>tris else (V,F)
v=np.asarray(v,float);t=np.asarray(t);use,iv=np.unique(t,return_inverse=True);v=v[use];t=iv.reshape(-1,3)
d,i=cKDTree(V).query(v,k=6);n=N[i].mean(1);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);ln=nrm(v,t);bad=(n*ln).sum(1)<.2;n[bad]=ln[bad]
# AO: буферы глубины по плотному облаку точек из 96 направлений
rng=np.random.default_rng(1);P=V if len(V)<4e5 else V[rng.choice(len(V),400000,False)]; P=np.vstack([P,v]);g=np.arange(96)+.5;ph=np.arccos(1-2*g/96);th=np.pi*(1+5**.5)*g;D=np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)]
res=170;ao=np.zeros(len(v));w=np.zeros(len(v))
for q in D:
  if q[1]<-.35: continue
  a=np.cross(q,[0,1,.01]);a/=np.linalg.norm(a);b=np.cross(q,a);R2=1.2*max(np.ptp(V,0))
  ij=lambda X:(np.clip(((X@a)/R2+.5)*res,0,res-1).astype(int),np.clip(((X@b)/R2+.5)*res,0,res-1).astype(int))
  c=np.array([0,.5,0]);x,y=ij(P-c);z=(P-c)@q;buf=np.full(res*res,-9.);np.maximum.at(buf,x*res+y,z);x,y=ij(v-c);vis=((v-c)@q+.022>=buf[x*res+y]);k=np.maximum(n@q,0);ao+=vis*k;w+=k
ao=np.clip(ao/np.maximum(w,1e-6),0,1);ao=.25+.75*ao**.9
lo,hi=v.min(0),v.max(0);q=np.round((v-lo)/(hi-lo)*65535).astype('<u2');nq=np.round(n*127).astype(np.int8);col=np.round(ao*255).astype(np.uint8)
it='<u2' if len(v)<65536 else '<u4';parts=[q.tobytes(),nq.tobytes(),col.tobytes(),t.astype(it).tobytes()]
h=dict(n=len(v),t=len(t),lo=lo.round(4).tolist(),hi=hi.round(4).tolist(),ix=2 if it=='<u2' else 4)
pad=lambda b:b+b'\0'*(-len(b)%4);hb=json.dumps(h).encode();hb+=b' '*(-len(hb)%4)
open(f'/root/scans/out/{name}.mdl','wb').write(len(hb).to_bytes(4,'little')+hb+b''.join(map(pad,parts)))
np.savez(f'/root/scans/out/{name}.npz',v=v,t=t,n=n,ao=ao);print(name,len(v),len(t),(hi-lo).round(2))

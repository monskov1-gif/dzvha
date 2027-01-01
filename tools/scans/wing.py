# крыло ангела: слои перьев (скульптурная лепка), экспорт в .mdl вместе с вершинным затенением
import numpy as np,json
def feather(L,W,bend):
    n,m=9,5;V=[];F=[]
    for s in (1,-1):
        o=len(V)
        for i in range(n):
            t=i/(n-1);w=W*np.sin(np.pi*min(1,.16+t*.84)**.75)*(1-.25*t)+.002
            if i==n-1:w=W*.12
            for j in range(m):
                u=j/(m-1)*2-1;z=s*(.012*(1-abs(u))+.006*(1-u*u))*(1.3-t)*3*W/.1;rib=.35*W*.12*(1 if j==2 else 0)*s;V.append([u*w*(.8 if u<0 else 1.1),-L*t,z+rib+bend*t*t+ .01*np.sin(u*9+t*22)*W*2])
        for i in range(n-1):
            for j in range(m-1):
                a,b,c,d=o+i*m+j,o+i*m+j+1,o+(i+1)*m+j,o+(i+1)*m+j+1;F+= [[a,c,b],[b,c,d]] if s>0 else [[a,b,c],[b,d,c]]
    return np.array(V),np.array(F)
VV,FF=[],[];o=0
def put(L,W,x,y,z,a,b=.05,ry=0):
    global o
    v,f=feather(L,W,b);c,s=np.cos(a),np.sin(a);v=np.c_[v[:,0]*c-v[:,1]*s,v[:,0]*s+v[:,1]*c,v[:,2]];v+=[x,y,z];VV.append(v);FF.append(f+o);o+=len(v)
# кость крыла: от плеча вверх-наружу и к запястью
def bone(t): 
    P=np.array([[0,0],[.18,.42],[.5,.72],[.86,.74],[1.0,.62]]);k=t*4;i=min(3,int(k));f=k-i;return P[i]*(1-f)+P[i+1]*f
for i in range(15): t=i/14;p=bone(.18+.82*t);put(1.0+.75*t**.8-.25*(t>.9),.085,p[0],p[1],-.05-.006*i,(.28+.42*t)*(1),-.05)      # маховые
for i in range(13): t=i/12;p=bone(.1+.88*t);put(.66+.35*t,.08,p[0],p[1]-.01,.0-.004*i,.24+.42*t,-.03)
for i in range(12): t=i/11;p=bone(.05+.92*t);put(.42+.16*t,.072,p[0],p[1]-.01,.045-.003*i,.2+.45*t,-.02)
for i in range(12): t=i/11;p=bone(.03+.94*t);put(.25+.06*t,.06,p[0],p[1],.08-.002*i,.16+.5*t,-.02)
for r in range(3):
    for i in range(14): t=i/13;p=bone(.02+.97*t);put(.13,.045,p[0],p[1]+.035-r*.035,.1+.012*(2-r),.3*t,-.02)
V=np.vstack(VV);F=np.vstack(FF);V[:,2]-=.16*V[:,0]**2
n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
for i in range(3): np.add.at(N,F[:,i],n)
N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
# затенение: у основания пера темнее
ao=np.concatenate([np.clip(.45+.62*(np.tile(np.repeat(np.linspace(0,1,9),5),2)),0,1) for _ in VV]);ao*=np.where(N[:,2]<-.2,.8,1)
lo,hi=V.min(0),V.max(0);S=hi[1]-lo[1];sh=np.array([0,0,0]);V=V-sh;lo,hi=V.min(0),V.max(0)
q=np.round((V-lo)/(hi-lo)*65535).astype('<u2');h=dict(n=len(V),t=len(F),lo=lo.round(4).tolist(),hi=hi.round(4).tolist(),ix=2);pad=lambda b:b+b'\0'*(-len(b)%4);hb=json.dumps(h).encode();hb+=b' '*(-len(hb)%4)
open('/root/scans/out/wing.mdl','wb').write(len(hb).to_bytes(4,'little')+hb+b''.join(map(pad,[q.tobytes(),np.round(N*127).astype(np.int8).tobytes(),np.round(ao*255).astype(np.uint8).tobytes(),F.astype('<u2').tobytes()])));np.savez('/root/scans/out/wing.npz',v=(V-lo)/S,t=F,n=N,ao=ao);print(len(V),len(F),lo,hi)

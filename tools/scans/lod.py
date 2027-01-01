import json,struct,sys,numpy as np,fast_simplification as fs
from scipy.spatial import cKDTree
D='/home/user/dzvha/assets/models/';pad=lambda b:b+b'\0'*(-len(b)%4)
for n in 'aion aphrodite athena bust eagle font knight lion lion_head margaret penelope wing'.split():
    b=open(D+n+'.mdl','rb').read();L=struct.unpack('I',b[:4])[0];h=json.loads(b[4:4+L]);o=4+L
    def take(t,c):
        global o;a=np.frombuffer(b,t,c,o);o+=(a.nbytes+3)//4*4;return a
    if 'uv' in h: print('uv',n);continue
    q=take('<u2',h['n']*3).reshape(-1,3);N=take('i1',h['n']*3).reshape(-1,3);ao=take('u1',h['n']);I=take('<u2' if h['ix']==2 else '<u4',h['t']*3).reshape(-1,3);lo,hi=np.array(h['lo']),np.array(h['hi']);V=lo+q/65535*(hi-lo)
    v,t=fs.simplify(V.astype('f4'),I.astype('i4'),target_count=5200 if n!='wing' else 2400);v=np.asarray(v);t=np.asarray(t);u,iv=np.unique(t,return_inverse=True);v=v[u];t=iv.reshape(-1,3);_,i=cKDTree(V).query(v)
    H=dict(h,n=len(v),t=len(t),ix=2);hb=json.dumps(H).encode();hb+=b' '*(-len(hb)%4)
    open(D+n+'_lo.mdl','wb').write(struct.pack('I',len(hb))+hb+b''.join(pad(x.tobytes()) for x in [np.clip(np.round((v-lo)/(hi-lo)*65535),0,65535).astype('<u2'),N[i],ao[i],t.astype('<u2')]));print(n,len(t))

# общее для двух 3D-стилей: бант, кисть руки, причёска по «полю» — соседние пряди не могут пересечься
import math,os,numpy as np
from mathutils import Vector as V
pi=math.pi
def smooth(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def bow(c,out,L,nu,nv,down=V((0,0,-1)),curve=.25,tail=1.5): # -> [(вершины, грани)] петли, хвосты, узел; c лежит НА ткани, out наружу
    c=V(c); out=V(out).normalized(); up=-V(down); up=(up-out*up.dot(out)).normalized(); x=up.cross(out).normalized(); res=[]; P=lambda a,b,d:c+x*a+up*b+out*d
    for e in (-1,1):
        v=[]; n=nu*2
        for i in range(n+1): # петля: перед туда, изнанка обратно
            u=i/n; q=1-abs(2*u-1); fr=u<=.5; X=L*(.06+.94*q); hh=L*(.15+.42*q**.8-.10*smooth(.75,1,q)); bul=L*.20*math.sin(pi*min(1,q*.96+.02))**.7
            for j in range(nv+1):
                w=-1+2*j/nv; cr=L*.045*(1-q)*math.cos(w*pi*2.5)*smooth(0,.15,q); d=L*.20+(bul*(1-.35*w*w)+cr if fr else -bul*.55)-curve*X*X/L*.35
                v.append(P(e*X*(1-.07*w*w*q),w*hh+L*.10*math.sin(q*pi*.6)-L*.10*q*q,max(d,L*.05)))
        m=nv+1; res.append((v,[(i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j) for i in range(n) for j in range(nv)]))
        v=[]; n=nu+2
        for i in range(n+1): # хвост с вырезом «ласточкой»
            t=i/n; a=e*L*(.06+.52*t**.9+.05*math.sin(t*5)); b=-L*tail*t*(1 if e>0 else .88); hw=L*(.09+.20*t**.7)
            for j in range(nv+1): w=-1+2*j/nv; v.append(P(a+w*hw,b+(L*.26*(abs(w)-.5)*-1 if i==n else 0)+w*hw*.25*e,L*(.12+.06*math.sin(t*6+e)+.05*math.cos(w*pi)*t)))
        res.append((v,[(i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j) for i in range(n) for j in range(nv)]))
    v=[]; A=max(8,nv*2)
    for r,d in ((1,.10),(1.0,.30),(.72,.42),(.3,.46)):
        for j in range(A): a=2*pi*j/A; s=abs(math.cos(a))**.7; k=abs(math.sin(a))**.7; v.append(P(L*.15*r*math.copysign(s,math.cos(a)),L*.19*r*math.copysign(k,math.sin(a)),L*d))
    res.append((v,[(i*A+j,i*A+(j+1)%A,(i+1)*A+(j+1)%A,(i+1)*A+j) for i in range(3) for j in range(A)]+[tuple(range(3*A,4*A))])); return res
def hand(path,w,F,D,sc,s,lod=2,fat=1,tuck=1): # w — запястье, F — куда смотрят пальцы, D — тыльная сторона, s — правая/левая
    z=np.load(path); p=z[f'P{lod}'].astype(float); f=z[f'F{lod}']; F=V(F).normalized(); D=V(D); D=(D-F*D.dot(F)).normalized(); T=D.cross(F)
    p[:,0]=np.where(p[:,0]>.3,.3+(p[:,0]-.3)*tuck,p[:,0]); k=np.clip((p[:,0]-.15)/1.0,0,1); p[:,1]=p[:,1]*(1-.16*k) # пальцы собраны
    q=(p[:,0]+.56)[:,None]*np.array(F)+p[:,1:2]*np.array(T)*fat+p[:,2:3]*np.array(D)*fat; q*=sc; q[:,0]*=s
    return [V(a)+V(w) for a in q],[tuple(int(i) for i in r if i>=0) for r in f]
class Field: # φ — сектор, s — путь от макушки, k — слой. Сдвиги гладкие и монотонные по φ: порядок прядей сохраняется
    def __init__(S,scalp,se,wave,freq,flare,swing,push=None,ph=0): S.scalp,S.se,S.wave,S.freq,S.flare,S.swing,S.push,S.ph=scalp,se,wave,freq,flare,swing,push,ph
    def base(S,f,s,k):
        d=max(0,s-S.se); g=math.cos(f); f2=f+g*S.swing*math.sin(d*S.freq+S.ph+.5*math.sin(f))*smooth(0,.10,d); p=S.scalp(min(s,S.se)/S.se,f2,k)
        if d: o=V((math.cos(f2),math.sin(f2),0)); p=p+V((0,0,-d))+o*(S.flare(f2,d)+(k-1)*.25*d+S.wave*math.sin(d*S.freq+S.ph+1.3+.5*math.sin(f))*smooth(0,.12,d))
        return p
    def at(S,f,s,k): p=S.base(f,s,k); return S.push(p,k) if S.push else p
    def frame(S,f,s,k): p=S.at(f,s,k); e=.01; a=(S.at(f+e,s,k)-S.at(f-e,s,k))/(2*e); t=(S.at(f,s+.004,k)-S.at(f,s-.004,k)); n=a.cross(t).normalized(); o=S.at(f,s,k+.03)-p; n=n if n.dot(o)>0 else -n; return p,a,n,t.normalized()
def taper(t,a=.55): return (.55+.45*smooth(0,.25,t))*(1 if t<a else max(0,1-((t-a)/(1-a))**2.3))

# ——— тело: CC0-модель Blender Studio (Human Base Meshes) в позе Ноны; одежда — оболочки по самому телу ———
from mathutils.bvhtree import BVHTree
Zb=np.load('body.npz'); KB=1.188; BN=[str(x) for x in Zb['names']]; BG=np.array([BN[g] for g in Zb['G']]); BR=Zb['R']; BF=Zb['F']
def inv(z): # обратное к rise(): тело сразу в конечных пропорциях
    return z-.2 if z>=.8 else ((z+.2*.07/.53)/(1+.2/.53) if z>.07 else z)
BP=Zb['P'].astype(float)*KB; BP[:,2]+=.022; BP[:,2]=[inv(z) for z in BP[:,2]]
JP={str(k):V((p[0]*KB,p[1]*KB,inv(p[2]*KB+.022))) for k,p in zip(Zb['jk'],Zb['jv'])}
# та же анатомия, но хрупкая: всё стянуто к осям костей, плечи и таз уже
def zfac(z,tab):
    return np.interp(z,[a for a,_ in tab],[b for _,b in tab])
rz0=BR[:,2]; FX=zfac(rz0,[(.80,.76),(.92,.77),(1.04,.74),(1.16,.80),(1.30,.80),(1.40,.80),(1.47,.80)]); FY=zfac(rz0,[(.80,.74),(.92,.74),(1.04,.78),(1.16,.80),(1.30,.82),(1.47,.82)]); D0=np.zeros_like(BP); tor=np.isin(BG,['pel','spi','che','nec','claL','claR','hea']); cy0=.03; D0[tor,0]=BP[tor,0]*(FX[tor]-1); D0[tor,1]=(BP[tor,1]-cy0)*(FY[tor]-1)
def thin(names,a,b,k,da,db):
    m=np.isin(BG,names); a=np.array(a);b=np.array(b); d=b-a; t=np.clip(((BP[m]-a)@d)/(d@d),0,1)[:,None]; ax=a+t*d; D0[m]=(BP[m]-ax)*(k-1)+np.array(da)*(1-t)+np.array(db)*t; return
for s,t in ((1,'L'),(-1,'R')):
    hp,kn,an,sh,el,wr=[JP[k+t].copy() for k in ('hip','kne','ank','sho','elb','wri')]; dh=V((-s*.024,0,0)); dk=V((-s*.030,0,0)); da_=V((-s*.030,0,0)); ds=V((-s*.030,0,0)); de=V((-s*.034,0,0)); dw=V((0,0,0))
    thin(['th'+t],hp,kn,.70,dh,dk); thin(['sh'+t],kn,an,.74,dk,da_); thin(['fo'+t],an,an+V((0,0,-.05)),.8,da_,da_); thin(['ua'+t],sh,el,.70,ds,de); thin(['fa'+t],el,wr,.72,de,dw); thin(['ha'+t],wr,JP['fin'+t],.8,dw,dw)
    for k,d in (('hip',dh),('kne',dk),('ank',da_),('sho',ds),('elb',de)): JP[k+t]=JP[k+t]+d
E_=np.concatenate([BF[:,[i,(i+1)%4]] for i in range(4)])
cn=np.zeros(len(BP)); np.add.at(cn,E_[:,0],1); np.add.at(cn,E_[:,1],1)
for _ in range(14): a=np.zeros_like(D0); np.add.at(a,E_[:,0],D0[E_[:,1]]); np.add.at(a,E_[:,1],D0[E_[:,0]]); D0=D0*.4+.6*a/cn[:,None]
BP=BP+D0
def normals(P):
    a,b,c,d=[P[BF[:,i]] for i in range(4)]; fn=np.cross(c-a,d-b); n=np.zeros_like(P)
    for i in range(4): np.add.at(n,BF[:,i],fn)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
BNm=normals(BP)
def rel(a,b): a=np.array(a);b=np.array(b); d=b-a; return lambda p:((p-a)@d)/(d@d)
ARM={}
for s,t in ((1,'L'),(-1,'R')): ARM[t]=(rel((s*.138,.045,1.315),(s*.215,.045,1.045))(BR),rel((s*.215,.045,1.045),(s*.318,.012,.825))(BR))
isb=lambda *k:np.isin(BG,k)
def shell(name,mask,off,mat,extra=None,smooth=0):
    P=BP.copy()
    for _ in range(smooth): # ткань сглаживает мелкий рельеф
        a=np.zeros_like(P);c=np.zeros(len(P))
        for i in range(4):
            for j in (1,3): np.add.at(a,BF[:,i],P[BF[:,(i+j)%4]]); np.add.at(c,BF[:,i],1)
        P=P*.4+.6*a/np.maximum(c,1)[:,None]
    o=np.full(len(P),off,float)+(extra if extra is not None else 0); P=P+BNm*o[:,None]; fk=mask[BF].all(1); F=BF[fk]; ids=np.unique(F); mp=-np.ones(len(P),int); mp[ids]=np.arange(len(ids))
    e=np.sort(np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]),1); u_,ct=np.unique(e,axis=0,return_counts=True); be=u_[ct==1] # край ткани ровной линией
    if name!='skin':
        for _ in range(25):
            a=np.zeros_like(P); c=np.zeros(len(P))
            for i,j in ((0,1),(1,0)): np.add.at(a,be[:,i],P[be[:,j]]); np.add.at(c,be[:,i],1)
            g=c>=2; P[g]=P[g]*.5+.5*a[g]/c[g][:,None]
    return mesh(name,[V(p) for p in P[ids]],mp[F].tolist(),mat),P
rx,rz=np.abs(BR[:,0]),BR[:,2]; TOR=isb('pel','spi','che','claL','claR','thL','thR','nec')
# кожа: шея, плечи, кисти
sk_=(isb('che','nec','claL','claR')&(rz>1.17)&(rz<1.47))|(isb('hea')&(rz<1.47))
HND=os.path.exists('hand.npz')
for t in 'LR': sk_|=(isb('ua'+t)&(ARM[t][0]<.62))|(isb('ha'+t) if not HND else isb('x'))|(isb('fa'+t)&(ARM[t][1]>.80)&(not HND))
shell('skin',sk_,0,skin)
# лиф: мягкие складки, плечи открыты
ang=np.arctan2(BP[:,1],BP[:,0]); bod=TOR&(rz>1.03)&(rz<1.362)&((rx<.098)|(rz<1.255)); shell('bodice',bod,.009,rustL,.0035*np.sin(ang*24+3*np.sin(BP[:,2]*30))*np.clip((1.30-rz)/.1,0,1),smooth=14)
cor_=TOR&(rz>.955)&(rz<1.150); CP=shell('corset',cor_,.012,corset,smooth=10)[1]
TF=BF[TOR[BF].all(1)]; TREE=BVHTree.FromPolygons([tuple(p) for p in CP],TF.tolist())
def front(x,z,off=.0):
    h=TREE.ray_cast(V((x,-1,z)),V((0,1,0)))[0]; return V((x,(h.y if h else -.1)-off,z))
def ring(z,mask=TOR,e=.011): # обхват тела на высоте z
    p=BP[mask&(abs(BP[:,2]-z)<e)]; return (p[:,0].min()+p[:,0].max())/2,(p[:,1].min()+p[:,1].max())/2,(p[:,0].max()-p[:,0].min())/2,(p[:,1].max()-p[:,1].min())/2
LEG={1:isb('thL','shL'),-1:isb('thR','shR')}
def legs(s,z): return ring(z,LEG[s])
# рукава до кисти, складки у локтя
for s,t in ((1,'L'),(-1,'R')):
    u,w=ARM[t]; m=(isb('ua'+t)&(u>.40))|(isb('fa'+t)&(w<.93)); q=np.where(isb('ua'+t),u,1+w); fold_=.0045*np.sin(q*46+2*np.sin(ang*2))*np.exp(-((q-1.02)/.22)**2)+.0025*np.sin(q*34+BP[:,1]*60)
    shell('sleeve',m,.009,stock,fold_*.8+.013*np.clip((q-1.25)/.7,0,1)**1.3,smooth=5)
    sh,el=JP['sho'+t],JP['elb'+t]; wr=JP['wri'+t]; ax=(sh-el).normalized(); c=sh.lerp(el,.36); MT=ax.to_track_quat('Z','Y').to_matrix().to_4x4()
    tube('puff',[c+ax*.055,c+ax*.032,c-ax*.005,c-ax*.045,c-ax*.068],[.038,.053,.058,.050,.039],rustL,seg=90,steps=22,flat=1,disp=lambda a,t:1+.045*math.sin(a*15+1.5*math.sin(t*5))*math.sin(t*pi)**.5)
    ruffle('puffr',c+ax*.062,.043,.043,.030,.011,10,peach,tilt=MT,out=.03); ruffle('puffr2',c+ax*.076,.041,.041,.018,.009,9,peach,tilt=MT,out=.02)
# шорты, чулки
shell('shorts',(isb('pel','thL','thR'))&(rz>.715)&(rz<.86),.007,white,.003*np.sin(ang*22),smooth=8)
for s,t in ((1,'L'),(-1,'R')):
    shell('leg',LEG[s]&(rz<.735)&(rz>.07),.0035,stock,.0015*np.sin(rz*130+ang*2)*np.exp(-((rz-.47)/.06)**2),smooth=3); n0=len(parts)
    def LR(z,a,b=None): cx,cy,rx_,ry_=legs(s,z); return (z,cx,cy,rx_+a,ry_+(a if b is None else b))
    zc=inv(.722*KB+.022); loft('stcuff',[LR(zc-.03,.004),LR(zc-.02,.011),LR(zc+.012,.013),LR(zc+.024,.006)],knit,seg=60,steps=12,disp=lambda a,t:1+.02*math.sin(a*16)); rib=lambda a,t:1+.03*math.sin(a*15+.5*math.sin(t*6))+.04*math.sin(t*13+a)*.4
    A=JP['ank'+t]; loft('warmer',[(.085,A.x,A.y,.044,.050),(.108,A.x,A.y,.061,.067),LR(.16,.030,.030),LR(.22,.020,.020),LR(.285,.010,.010)],knit,seg=120,steps=40,disp=rib)
    loft('wband',[(.07,A.x,A.y,.044,.050),(.085,A.x,A.y,.050,.056),(.1,A.x,A.y,.046,.052)],band,seg=70,steps=8,disp=lambda a,t:1+.018*math.sin(a*26)); loft('wband',[LR(.280,.012),LR(.297,.017),LR(.313,.012)],band,seg=70,steps=8,disp=lambda a,t:1+.018*math.sin(a*26))
    B=V((A.x,A.y-.010,0)); d=V((-.22,-1,0)).normalized() if s<0 else V((.50,-1,0)).normalized(); sd=d.cross(V((0,0,1)))
    def R_(f,w,z): return B+d*f*.9+sd*w*.86+V((0,0,z))
    O=[(-.062,.026),(-.045,.040),(.0,.044),(.06,.050),(.115,.052),(.155,.040),(.172,.0),(.155,-.036),(.115,-.046),(.06,-.042),(.0,-.040),(-.045,-.036),(-.062,-.024)]
    def lay(k,z,f0=0,df=0): return [R_(f*k+f0+df*(f>.05),w*k,z(f) if callable(z) else z) for f,w in cat2(O)]
    cat2=lambda o:[(p.x,p.y) for p in cat([(a,b,0) for a,b in o+[o[0]]],60)[:-1]]
    rings('sole',[lay(.98,.0),lay(1.06,.006),lay(1.06,.020),lay(1.0,.024)],soleM)
    top=lambda h:(lambda f:.024+h*(1-.50*min(1,max(0,(f-.02)/.13))**1.2)); rings('foot',[lay(1.0,.022),lay(1.02,top(.014)),lay(.98,top(.034)),lay(.84,top(.052)),lay(.60,top(.064),-.006),lay(.34,top(.070),-.014)],shoeM)
    tube('toecap',[R_(.098,-.046,.030),R_(.112,-.030,.050),R_(.116,0,.058),R_(.112,.034,.050),R_(.098,.052,.030)],[.0022,.003,.003,.003,.0022],soleM,seg=8,steps=24)
    for k in range(4): f_=.034+.018*k; z_=.0885-.0095*k; tube('lace',[R_(f_-.005,-.024,z_-.012),R_(f_,0,z_),R_(f_+.005,.024,z_-.012)],[.0036,.0042,.0036],band,seg=8,steps=10)
def fr_(q,m=.010): # кольцо юбки не уже тела
    z,cx,cy,rx_,ry_=q; a,b,c,d=ring(z); k=min(1,max(0,(z-.80)/.2)); return (z,cx,b*k,max(rx_,c+m),max(ry_,d+m))
# кисти: модель руки от автора, одна ладонь поверх другой
if HND:
    for s,t in ((1,'L'),(-1,'R')):
        w=JP['wri'+t]; v,f=hand('hand.npz',w+V((-s*.010,.006-.034*(s<0),.012+.006*(s<0))),(-.52,-.06,-.86),(-.10,-1,.10),.074,s,tuck=.72 if s>0 else 1); hm=mesh('skin',v,f,skin)
        for q,nn_ in [(q,q.normal.copy()) for q in hm.data.vertices]: q.co+=nn_*.0013
        el=JP['elb'+t]; e1=w+V((-s*.017,.000-.028*(s<0),-.024)); e0=w.lerp(el,.20); tube('cuff',[e0,e0.lerp(e1,.5),e1,e1.lerp(e0,.06),e0.lerp(e1,.5)],[.029,.032,.036,.031,.024],stock,seg=44,steps=30,disp=lambda a,t:1+.03*math.sin(a*9)*t)

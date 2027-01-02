# ——— голова по анатомии: силуэт и профиль, глазные яблоки под веками, нос, губы, щёчки ———
SIL=[(.1010,.004,-.006,.012,0),(.0965,.040,-.042,.052,0),(.087,.0585,-.064,.074,0),(.070,.0715,-.0830,.089,0),(.046,.0790,-.0940,.098,0),(.022,.0825,-.0965,.099,0),(-.002,.0828,-.0955,.094,0),(-.022,.0830,-.096,.083,-.002),(-.041,.0818,-.0965,.066,-.006),(-.056,.0715,-.0955,.045,-.014),(-.070,.0550,-.0935,.022,-.026),(-.082,.0370,-.0915,.0,-.040),(-.0915,.0215,-.085,-.020,-.050),(-.0970,.011,-.073,-.040,-.056),(-.0990,.001,-.06,-.054,-.058)]
def gs(x,z,cx,cz,sx,sz,p=2): return math.exp(-abs((x-cx)/sx)**p-abs((z-cz)/sz)**p)
EX,EZ,ER=.0350,-.0030,.0235; EY=-.0638 # глазное яблоко
def lid(x): # верхний и нижний край века; наружный угол чуть опущен
    u=min(1,max(0,(abs(x)-.0145)/.0410)); b=-.0052+.0022*u; s=math.sin(pi*u); return b+.0058*s**.30*(1-.10*u),b-.0108*s**.75
NP=cat([V((0,y,0)) for y in (0,0,.0010,.0030,.0056,.0084,.0112,.0128,.0066,.0006,0)],200)
def nose(z): return NP[int(200*min(1,max(0,(.024-z)/.072)))].y
def face_y(x,z,y): # рельеф лица
    a=abs(x); nw_=.0064+.0018*min(1,max(0,(.010-z)/.045)); D=nose(z)*math.exp(-(a/nw_)**2)
    D+=.0030*gs(a,z,.0074,-.0366,.0036,.0042)-.0012*gs(a,z,.0052,-.0415,.0026,.0016) # крылья носа, ноздри
    D+=-.0050*gs(a,z,.020,.004,.010,.012)+.0022*gs(a,z,.032,.026,.022,.008)+.0078*gs(a,z,.046,-.034,.023,.017)+.0026*gs(a,z,.038,-.054,.018,.014)
    D+=.0042*gs(x,z,0,-.060,.024,.013)+.0030*gs(a,z,.0045,-.0575,.0075,.0030)+.0042*gs(x,z,0,-.0655,.0095,.0036)-.0030*gs(x,z,0,-.0612,.0140,.0011)-.0008*gs(a,z,.0185,-.0625,.003,.003)-.0009*gs(x,z,0,-.0500,.0022,.0045)
    D+=-.0026*gs(x,z,0,-.0735,.013,.0035)+.0040*gs(x,z,0,-.0865,.015,.0085)
    y-=D
    dx=a-EX; t,b=lid(x); zc=EZ-.0005; e=math.sqrt((dx/.0210)**2+((z-zc)/.0094)**2); k=min(1,max(0,(2.05-e)/.85)); k=k*k*(3-2*k)
    if k>0:
        q=ER*ER-dx*dx-(z-EZ)**2; ye=EY-math.sqrt(max(q,0))-.0016-.0016*gs(a,z,EX,t+.0035,.02,.003)+.0012*gs(a,z,EX,t+.0095,.02,.0018); y=y*(1-k)+ye*k
    return y
NU,NB,NV=300,70,250; prof_=cat([V((s[0],s[1],s[2])) for s in SIL],NV); pro2=cat([V((s[0],s[3],s[4])) for s in SIL],NV); rs=[];uv=[]; EYE=[]
for p,q in zip(prof_,pro2):
    z,w,yf=p; _,yb,mid=q; w=max(w,.0006); r=[]
    for j in range(NU+NB):
        if j<NU: c=-1+2*(j+.5)/NU; x=w*math.sin(c*pi/2*.999); s=math.sqrt(max(0,1-(abs(x)/w)**2.15)); y=mid+(yf-mid)*s**.92; y=face_y(x,z,y) if s>.25 else y-(y-face_y(x,z,y))*(s/.25)
        else: a=pi*(j-NU+.5)/NB; x=w*math.cos(a); y=mid+(yb-mid)*math.sin(a)**.9
        r.append(HC+V((x,y,z))); uv.append((min(max(x/.2+.5,.02),.98),z/.3+.5)); t,b=lid(x); EYE.append(j<NU and .0145<abs(x)<.0555 and b<z<t)
    rs.append(r)
n=NU+NB; v=[p for r in rs for p in r]; f=[]
for i in range(len(rs)-1):
    for j in range(n):
        q=(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)
        if not all(EYE[k] for k in q): f.append(q)
fm=PM('faceT','face_a.png',.22,.62); mesh('head',v,f,fm,'head',uv=uv)
em=PM('eyeT','eye_a.png',.5,.12); em.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.35
lash=M('lash','#140a14',.7,0); lidm=M('lidm','#c98f92',.6,0,emit=.15); brow=M('brow','#20161f',.75,.1)
def surf(x,z): # точка поверхности лица
    k=min(range(len(prof_)),key=lambda i:abs(prof_[i][0]-z)); w,yf,mid=prof_[k][1],prof_[k][2],pro2[k][2]; s=math.sqrt(max(0,1-(abs(x)/w)**2.15)); return HC+V((x,face_y(x,z,mid+(yf-mid)*s**.92),z))
for s in (-1,1):
    c=HC+V((s*EX,EY,EZ)); rr=[];u2=[]
    for i in range(1,40):
        a=pi*i/40; row=[]
        for j in range(60): d=V((math.sin(a)*math.cos(2*pi*j/60),math.sin(a)*math.sin(2*pi*j/60),-math.cos(a)))*ER; row.append(c+d); u2.append(((s*EX+d.x)/.2+.5,(EZ+d.z)/.3+.5))
        rr.append(row)
    vv=[p for r in rr for p in r]; mesh('eye',vv,[(i*60+j,i*60+(j+1)%60,(i+1)*60+(j+1)%60,(i+1)*60+j) for i in range(38) for j in range(60)],em,'head',uv=u2)
    X=[.0138,.018,.025,.032,.040,.047,.053,.0565]
    up=[surf(s*x,lid(x)[0]+.0006)+V((0,-.0008,0)) for x in X]; tip=up[-1]+V((s*.0075,.004,.0012))
    tube('lash',up+[tip],[.0006,.0012,.0019,.0023,.0025,.0025,.0023,.0018,.0002],lash,seg=10,steps=50,group='head',flat=.7)
    for x,l,dz in ((.049,.0085,.0034),(.0535,.0095,.0018)): b=surf(s*x,lid(x)[0]+.0012); tube('lash',[b,b+V((s*l*.5,-.0022,dz*.4)),b+V((s*l,-.0005,dz))],[.0011,.0008,.0001],lash,seg=6,steps=10,group='head')
    tube('lidl',[surf(s*x,lid(x)[1]-.0005)+V((0,-.0002,0)) for x in [.0142,.019,.026,.033,.041,.049,.0555]],[.0005,.0011,.0014,.0015,.0014,.0011,.0005],lidm,seg=8,steps=40,group='head')
    # брови мягкие, внутренний край приподнят: грусть, а не злость
    B=[(.0125,.0206),(.022,.0222),(.034,.0222),(.046,.0192),(.058,.0125)]; rr=[]; cc=cat([V((x,0,z)) for x,z in B],30)
    for i,p in enumerate(cc):
        t=i/30; h=lerp([.0030,.0040,.0038,.0028,.0004],t); up_=surf(s*p.x,p.z+h); dn=surf(s*p.x,p.z-h*.9); o=V((0,-.0011,0)); rr.append([dn+o*.1,dn+o,up_+o*1.2,up_+o*.1])
    rings('brow',rr,brow,'head')
'''конец головы'''

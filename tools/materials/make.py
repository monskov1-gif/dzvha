# Графы Material Maker для дома: стена, золото, дамаск, пол, резная панель. Запуск: python3 make.py → src/*.ptex
import json
class G:
    def __init__(s): s.n=[];s.c=[];s.k=0
    def __call__(s,t,ins=(),**p):
        s.k+=1;name=f'{t}_{s.k}';s.n.append(dict(name=name,type=t,node_position=dict(x=s.k%8*260,y=s.k//8*260),parameters=p))
        for i,x in enumerate(ins):
            if x is not None: s.wire(x,name,i)
        return name
    def wire(s,x,to,port): f,o=x if isinstance(x,tuple) else (x,0);s.c.append({'from':f,'from_port':o,'to':to,'to_port':port})
    def grad(s,x,*pts): # (pos,'#hex')
        h=lambda c:[int(c[i:i+2],16)/255 for i in(1,3,5)]
        return s('colorize',[x],gradient=dict(type='Gradient',interpolation=1,points=[dict(pos=p,r=h(c)[0],g=h(c)[1],b=h(c)[2],a=1) for p,c in pts]))
    def math(s,op,a,b=None,d1=0,d2=0,cl=True): return s('math',[a,b],op=op,default_in1=d1,default_in2=d2,clamp=cl)
    def mix(s,base,top,mask,mode=0,amt=1): return s('blend2',[base,top,mask],blend_type1=mode,amount1=amt)
    def save(s,name,albedo,rough,height,metal=None,ns=1,ao=True):
        nm=s('normal_map2',[height],size=10,strength=ns,buffer=1,param2=0)
        m=dict(name='Material',type='material',node_position=dict(x=2400,y=0),parameters=dict(albedo_color=dict(a=1,r=1,g=1,b=1,type='Color'),ao_light_affect=1,depth_scale=.05,emission_energy=1,metallic=1 if metal else 0,normal_scale=1,roughness=1,size=10,subsurf_scatter_strength=0));s.n.append(m)
        s.wire(albedo,'Material',0);s.wire(rough,'Material',2);s.wire(nm,'Material',4)
        if metal: s.wire(metal,'Material',1)
        if ao: s.wire(s('occlusion2',[height],param0=10,param1=12,param2=1.2,param3=1),'Material',5)
        json.dump(dict(name=name,type='graph',label=name,node_position=dict(x=0,y=0),parameters={},seed_int=0,nodes=s.n,connections=s.c),open(f'/root/mm/src/{name}.ptex','w'),indent=1)
ADD,SUB,MUL,POW,MIN,MAX,LT,SMOOTH=0,1,2,6,13,14,15,20
# мрамор: прожилки — складки шума
def marble(g,a,b,v,s=3):
    n=g('fbm2',noise=1,scale_x=s,scale_y=s,folds=0,iterations=7,persistence=.55,offset=0);r=g('fbm2',noise=2,scale_x=s,scale_y=s,folds=2,iterations=6,persistence=.5,offset=3)
    w=g('warp2',[r,n],mode=0,amount=.18);vein=g.grad(w,(0,'#ffffff'),(.05,'#9a9a9a'),(.16,'#101010'),(.4,'#000000'));body=g.grad(n,(.25,a),(.75,b));return g.mix(body,g.grad(n,(0,v),(1,v)),vein,0,.55),n,vein
# 1. Стена: тёсаный известняк цвета слоновой кости
g=G();b=g('bricks3',pattern=0,repeat=1,rows=6,columns=3,row_offset=.5,mortar=.022,bevel=.05,round=.02,corner=.1);rnd=g('fill_to_random_grey2',[(b,1)],edgecolor=.5)
n=g('fbm2',noise=1,scale_x=6,scale_y=6,folds=0,iterations=8,persistence=.58,offset=0);f=g('fbm2',noise=3,scale_x=40,scale_y=40,folds=0,iterations=4,persistence=.6,offset=0)
tone=g.grad(rnd,(0,'#d8c9b4'),(.35,'#efe4d2'),(.7,'#e6d6c4'),(1,'#f6eee0'));st=g.mix(tone,g.grad(n,(.1,'#cfc4bb'),(.5,'#ffffff'),(.8,'#fffaf0')),None,2,.4);al=g.mix(g.grad(n,(0,'#8d7c74'),(1,'#b8a697')),st,g.math(SMOOTH,g.math(MUL,b,None,d2=3)))
h=g.math(ADD,g.math(MUL,b,None,d2=.75),g.math(ADD,g.math(MUL,n,None,d2=.14),g.math(MUL,f,None,d2=.05)));g.save('wall',al,g.grad(n,(0,'#e8e8e8'),(1,'#9c9c9c')),h,ns=1.3)
# 2. Золото: чеканное, с мягкими вмятинами и патиной
g=G();v=g('voronoi2',scale_x=18,scale_y=18,stretch_x=1,stretch_y=1,intensity=.9,randomness=.85);n=g('fbm2',noise=1,scale_x=5,scale_y=5,folds=0,iterations=7,persistence=.6,offset=0);s=g('scratches2',length=.3,width=.25,layers=6,waviness=.5,angle=0,randomness=1)
al=g.mix(g.grad(n,(.15,'#c98a35'),(.45,'#f0bf63'),(.8,'#ffe3a0')),g.grad(v,(0,'#fff3c8'),(1,'#c07f38')),None,6,.5);g.save('gold',al,g.grad(g.math(ADD,n,g.math(MUL,s,None,d2=.25)),(.2,'#3c3c3c'),(.9,'#8a8a8a')),g.math(ADD,g.math(MUL,v,None,d2=.5),g.math(MUL,n,None,d2=.2)),metal=g.grad(n,(0,'#e0e0e0'),(.3,'#ffffff')),ns=.8)
# 3. Дамаск: розетты из лепестков-весиц между стрельчатыми арками, поверх — живое переплетение нитей
def damask(name,c1,c2,t1,t2):
    g=G();pet=g('sdcirclerepeat',[g('sdrhombus',w=.032,h=.13,cx=0,cy=.24)],c=8,variations=False);rose=g('sdboolean',[g('sdroundedshape',[pet],r=.012),g('sdannularshape',[g('sdcircle',r=.1)],r=.012,ripples=1)],op=0)
    leaf=g('sdcirclerepeat',[g('sdrhombus',w=.014,h=.06,cx=.035,cy=.385)],c=16,variations=False);star=g('sdstar',n=8,r=.07,ir=.5,rot=0);big=g('sdboolean',[g('sdboolean',[rose,leaf],op=0),g('sdboolean',[star,g('sdannularshape',[g('sdcircle',r=.46)],r=.008,ripples=1)],op=0)],op=0)
    sh=g('sdshow',[big],bevel=.012,base=0);t=g('tiler',[sh],tx=2,ty=2,overlap=1,inputs=0,scale_x=1,scale_y=1,fixed_offset=.5,offset=0,rotate=0,scale=0,value=0,variations=False)
    w=g('weave2',columns=96,rows=96,width_x=.9,width_y=.9,stitch=1);n=g('fbm2',noise=1,scale_x=8,scale_y=8,folds=0,iterations=6,persistence=.6,offset=0);th=g.grad(w,(0,'#8c8c8c'),(1,'#ffffff'))
    al=g.mix(g.mix(g.grad(n,(.2,c1),(.8,c2)),g.grad(n,(.2,t1),(.8,t2)),t),th,None,2,.7);g.save(name,al,g.grad(t,(0,'#e6e6e6'),(1,'#707070')),g.math(ADD,g.math(MUL,t,None,d2=.45),g.math(MUL,w,None,d2=.28)),metal=g.grad(t,(0,'#000000'),(1,'#8c8c8c')),ns=.9)
damask('damask_rose','#7d2f4b','#9c4560','#d9a055','#f4cf8c');damask('damask_sky','#8fa4cf','#b4c4e4','#e9cf98','#fff0cc')
# 4. Пол: мраморная мозаика со звёздами и золотой жилой
g=G();m1,n1,v1=marble(g,'#f2e8dc','#fffaf2','#b59d94');m2,n2,v2=marble(g,'#d9b9b0','#efd6c8','#9c6f72',4);m3,n3,v3=marble(g,'#8f97bd','#b3bbd8','#e8e4f0',5)
star=g('sdstar',n=8,r=.42,ir=.62,rot=22.5);corner=g('sdrepeat',[g('sdtranslate',[g('sdrhombus',w=.17,h=.17,cx=0,cy=0)],x=.0,y=.0)],rx=1,ry=1,r=0,variations=False)
S=g('sdshow',[star],bevel=.002,base=0);O=g('sdshow',[g('sdcircle',r=.17)],bevel=.002,base=0);d=g.math(SUB,g('sdshow',[g('sdstar',n=8,r=.432,ir=.62,rot=22.5)],bevel=.002,base=0),S);o=g.math(SUB,g('sdshow',[g('sdcircle',r=.18)],bevel=.002,base=0),O)
br=g('bricks3',pattern=0,repeat=1,rows=1,columns=1,row_offset=0,mortar=.016,bevel=.001,round=0,corner=.1);ring=g.math(SUB,None,br,d1=1);in8=g('sdshow',[g('sdstar',n=8,r=.15,ir=.45,rot=0)],bevel=.002,base=0)
gold=g.math(MAX,g.math(MAX,d,o),g.math(MAX,ring,in8));al=g.mix(m1,m2,S);al=g.mix(al,m3,O);al=g.mix(al,g.grad(n1,(.2,'#d79b45'),(.8,'#ffdc90')),gold);t1=lambda x:g('tiler',[x],tx=2,ty=2,overlap=0,inputs=0,scale_x=1,scale_y=1,fixed_offset=0,offset=0,rotate=0,scale=0,value=0,variations=False)
tr=lambda x:g('transform2',[x],translate_x=0,translate_y=0,rotate=0,scale_x=.5,scale_y=.5,mode=1)
al,gold=tr(al),tr(gold);g.save('floor',al,g.mix(g.grad(n1,(0,'#3a3a3a'),(1,'#5a5a5a')),g.grad(n1,(0,'#505050'),(1,'#606060')),gold),g.math(SUB,None,g.math(MUL,gold,None,d2=.18),d1=.6),metal=gold,ns=.35,ao=False)
# 5. Резная панель: квадрифолий в стрельчатой сетке, мрамор с золочёным полем
g=G();q=g('sdcirclerepeat',[g('sdcircle',r=.155,cx=0,cy=.165)],c=4,variations=False);hole=g('sdboolean',[q,g('sdcircle',r=.13)],op=0);ann=g('sdannularshape',[hole],r=.022,ripples=1);rim=g('sdannularshape',[g('sdcircle',r=.44)],r=.022,ripples=1);spand=g('sdcirclerepeat',[g('sdcircle',r=.06,cx=.395,cy=.395)],c=4,variations=False);bud=g('sdcirclerepeat',[g('sdrhombus',w=.03,h=.085,cx=0,cy=.07)],c=4,variations=False)
L=g('sdshow',[g('sdboolean',[g('sdboolean',[ann,rim],op=0),g('sdboolean',[g('sdannularshape',[spand],r=.014,ripples=1),bud],op=0)],op=0)],bevel=.03,base=0);body=g.math(SUB,None,g('sdshow',[hole],bevel=.05,base=0),d1=1)
n=g('fbm2',noise=1,scale_x=6,scale_y=6,folds=0,iterations=7,persistence=.55,offset=0);fr=g('bricks3',pattern=0,repeat=1,rows=1,columns=1,row_offset=0,mortar=.02,bevel=.05,round=0,corner=.1);h=g.math(MIN,g.math(MAX,g.math(MUL,body,None,d2=.55),L),g.math(ADD,fr,None,d2=.2));inside=g('sdshow',[hole],bevel=.004,base=0);gm=g.math(MUL,inside,g.math(SUB,None,L,d1=1))
al=g.mix(g.grad(n,(.2,'#e6d9c8'),(.8,'#fff8ee')),g.grad(n,(.2,'#cf9040'),(.8,'#ffd98c')),gm);g.save('tracery',al,g.grad(gm,(0,'#a0a0a0'),(1,'#555555')),h,metal=gm,ns=2)

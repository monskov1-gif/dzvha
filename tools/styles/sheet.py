import numpy as np, math, random, sys; from PIL import Image, ImageDraw, ImageFont, ImageFilter
from post import kuwahara
from concurrent.futures import ProcessPoolExecutor as PX
PW,FH,CH=1000,1400,800
B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
def noise(w,h,sc,seed,sy=1):
    r=np.random.RandomState(seed); o=0
    for k in range(4): s=max(2,int(w/sc*2**k)); t=max(2,int(h/sc*2**k*sy)); o=o+np.asarray(Image.fromarray(r.rand(t,s).astype('float32')).resize((w,h),Image.BICUBIC))/2**k
    return (o-o.min())/(o.max()-o.min())
def ramp(v,cols): v=np.clip(v,0,.9999)*(len(cols)-1); i=v.astype(int); f=(v-i)[...,None]; c=np.array(cols,float); return c[i]*(1-f)+c[i+1]*f
def dsky(w,h,seed=2): # растрированный закат
    y=np.linspace(0,1,h)[:,None]; v=y*.62+noise(w,h,60,seed,2.4)*.5-.05; cols=np.array([(52,44,98),(92,70,138),(150,98,160),(214,136,164),(246,182,160),(255,222,178),(255,246,222)]); k=np.clip(np.round(v*6+np.tile(B,(h//4+1,w//4+1))[:h,:w]*.95),0,6).astype(int); return Image.fromarray(cols[k].astype('uint8'))
def pixel():
    k=6; W,H=PW//k,FH//k; im=dsky(W,H); d=ImageDraw.Draw(im); s=Image.open('pixel.png'); y=H-s.height-10
    o=im.load()
    for yy in range(y+s.height-14,min(H,y+s.height+8)):
        for xx in range(W//2-60,W//2+60):
            v=1.25-1.05*math.hypot((xx-W/2)/46,(yy-(y+s.height-4))/7.5)+B[yy%4,xx%4]*.9
            if v>.25: o[xx,yy]=(92,70,138) if v>.6 else (150,98,160)
    im.paste(s,((W-s.width)//2,y),s); a=im.resize((PW,FH),0)
    k=12; c=dsky(PW//k,CH//k,5); f=s.crop((42,13,126,80)); c.paste(f,(0,0),f); return a,c.resize((PW,CH),0)
def post_paper(p,k,size,bg):
    a=Image.open(p).convert('RGBA'); s=size[1]/a.height if size[1]>=size[0] else size[0]/a.width; a=a.resize((int(a.width*s/k),int(a.height*s/k)),Image.BOX); al=np.asarray(a)[...,3]>110; c=np.asarray(a.convert('RGB')).astype(float); h,w=al.shape; n=18; c=np.clip(c*1.08,0,255); c=np.round(c/255*n+np.tile(B,(h//4+1,w//4+1))[:h,:w][...,None]*.9)/n*255; o=Image.fromarray(np.dstack([np.clip(c,0,255),al*255]).astype('uint8')); bg=bg.copy(); bg.paste(o,((bg.width-w)//2,(bg.height-h)//2 if size[1]>size[0] else 0),o); return bg.resize(size,0)
def paper():
    k=2; W,H=PW//k,FH//k; im=Image.new('RGB',(W,H),(16,10,26)); g=np.asarray(im).astype(float); Y,X=np.mgrid[:H,:W]; r=np.hypot((X-W/2)/210,(Y-H*.42)/300); v=np.clip(1.1-r,0,1); m=(v*4+np.tile(B,(H//4+1,W//4+1))[:H,:W]).round(); pal=np.array([(16,10,26),(30,18,48),(52,28,76),(84,42,104),(112,58,120)]); im=Image.fromarray(pal[np.clip(m,0,4).astype(int)].astype('uint8')); d=ImageDraw.Draw(im); R=random.Random(5)
    for i in range(24): a=i/24*2*math.pi; d.line([(W/2+math.cos(a)*120,H*.38+math.sin(a)*120),(W/2+math.cos(a)*420,H*.38+math.sin(a)*420)],fill=(84,42,104) if i%2 else (52,28,76),width=2)
    for _ in range(60): x,y=R.randrange(24,W-24),R.randrange(24,H-90); d.point((x,y),(255,220,240)); 
    fc=(240,226,236)
    for o,w in ((8,2),(13,1)): d.rectangle([o,o,W-1-o,H-1-o],outline=fc,width=w)
    for x in range(20,W-20,8): d.rectangle([x,10,x+1,11],fill=(236,110,170)); d.rectangle([x,H-12,x+1,H-11],fill=(236,110,170))
    for y in range(20,H-20,8): d.rectangle([10,y,11,y+1],fill=(110,220,170)); d.rectangle([W-12,y,W-11,y+1],fill=(110,220,170))
    for cx,cy in ((36,36),(W-37,36)): # часы в углах
        d.polygon([(cx-9,cy-12),(cx+9,cy-12),(cx,cy)],fill=(250,210,110)); d.polygon([(cx-9,cy+12),(cx+9,cy+12),(cx,cy)],fill=(250,210,110)); d.rectangle([cx-11,cy-15,cx+11,cy-13],fill=fc); d.rectangle([cx-11,cy+13,cx+11,cy+15],fill=fc)
    a=post_paper('paper_full.png',k,(PW,FH-60),im.crop((0,0,W,(FH-60)//k))); full=im.resize((PW,FH),0); full.paste(a,(0,0)); im=full.resize((W,H),0); d=ImageDraw.Draw(im); d.rectangle([W//2-92,H-62,W//2+92,H-22],fill=(250,214,90)); d.rectangle([W//2-92,H-62,W//2+92,H-22],outline=(30,18,48),width=2)
    t=Image.new('L',(70,17),0); ImageDraw.Draw(t).text((35,8),'НОНА',font=F('B',15),fill=255,anchor='mm'); t=t.point(lambda v:255*(v>110)).resize((140,34),0); im.paste((48,20,60),(W//2-70,H-59),t); full=im.resize((PW,FH),0)
    cb=Image.fromarray(pal[np.clip((np.linspace(1,3.4,CH//k)[:,None]+np.tile(B,(CH//k//4+1,W//4+1))[:CH//k,:W]).round(),0,4).astype(int)].astype('uint8')); return full,post_paper('paper_face.png',k,(PW,CH),cb)
def agrade(x): return np.clip(x,0,1)
def arcane_bg(w,h,close=False):
    Y,X=np.mgrid[:h,:w]; x=X/w; y=Y/h; v=noise(w,h,420,3,.7); b=ramp(.16+.34*(1-y)+.3*(v-.5),[(20,16,38),(38,38,78),(54,84,124),(112,150,176),(210,204,196)])/255
    for cx,hw in ((.16,.1),(.5,.17),(.84,.1)): # стрельчатые окна
        t=.1 if hw>.12 else .2; u=np.abs(x-cx)/hw; top=t+.16*u**1.8; m=np.clip((1-u)*14,0,1)*np.clip((y-top)*40,0,1)*np.clip((.74-y)*9,0,1); mul=np.minimum(np.abs(((x-cx)/hw*1.5+10.5)%1-.5)*2,1); bar=np.clip((mul-.07)*16,0,1)*np.clip((np.abs((y*9)%1-.5)*2-.07)*16,.35,1); c=ramp(np.clip(.35+.7*(1-y)+.35*(v-.5),0,1),[(44,92,140),(110,170,196),(238,214,170),(255,240,206)])/255; b=b*(1-m[...,None]*.8)+c*(m*bar*.8)[...,None]
    ray=np.clip(np.sin((x*1.0-y*.55)*13+v)*.5+.2,0,1)*np.clip(1-y,0,1); b=b+ray[...,None]*np.array([.24,.18,.1])*.6; fl=np.clip((y-.86)*9,0,1)[...,None]; b=b*(1-fl)+fl*ramp(.3+.5*v*np.exp(-((x-.5)/.34)**2),[(20,16,34),(60,52,86),(150,126,130)])/255
    if close: b=np.asarray(Image.fromarray((np.clip(b,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(22)))/255.
    else: b=np.asarray(Image.fromarray((np.clip(b,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(7)))/255.*.85
    b=b+.34*np.exp(-((x-.5)/.25)**2-((y-(.45 if close else .2))/.24)**2)[...,None]*np.array([1,.78,.5])
    return np.clip(b,0,1)
def arcane_one(j):
    p,size,cl=j; w,h=size; a=Image.open(p).convert('RGBA'); s=h/a.height if h>w else w/a.width; a=a.resize((int(a.width*s),int(a.height*s)),Image.LANCZOS); o=Image.new('RGBA',size,(0,0,0,0)); o.paste(a,((w-a.width)//2,0 if h<w else 10)); A=np.asarray(o)/255.; bg=arcane_bg(w,h,cl)
    al=A[...,3:]; sh=Image.new('L',size,0)
    if not cl: ImageDraw.Draw(sh).ellipse([w*.26,h*.925,w*.78,h*.975],fill=170); bg=bg*(1-np.asarray(sh.filter(ImageFilter.GaussianBlur(14)))[...,None]/255.)
    d=Image.open(p.replace('.png','_id.png')).convert('RGBA').resize(a.size,Image.NEAREST); D=Image.new('RGBA',size,(0,0,0,0)); D.paste(d,((w-a.width)//2,0 if h<w else 10)); D=np.asarray(D)/255.; E=0
    for ax in (0,1):
        q=D-np.roll(D,1,ax); E=np.maximum(E,np.maximum((np.abs(q[...,2])>.012)*.85,np.clip((np.hypot(q[...,0],q[...,1])-.16)*3,0,.8)))
    E=np.asarray(Image.fromarray((E*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.9 if not cl else 1.3)))/255.*(.45+.75*noise(w,h,90,8))*np.clip(1.35-A[...,:3].min(-1)*1.15,.0,1)*np.where((A[...,:3].max(-1)-A[...,:3].min(-1)<.22)&(A[...,:3].mean(-1)>.38),.5,1)
    f=bg*.8*(1-al)+A[...,:3]*al; q=kuwahara(f,6 if cl else 4); f=q*.85+f*.15
    l=f.max(-1,keepdims=True); n=8; u=np.sqrt(l)*n; fr=u-np.floor(u); st=((np.floor(u)+np.clip((fr-.38)/.24,0,1))/n)**2; f=np.where(al>.5,f*(1-.8+.8*st/np.maximum(l,1e-3)),f) # жёсткие ступени света
    f=f*(1-E[...,None]*al*np.array([.72,.8,.66]))
    l=f.mean(-1,keepdims=True); f=np.clip(l+(f-l)*1.2,0,1); f=f*(1-.16*(1-l))+.16*(1-l)*np.array([.2,.16,.42])*.9; g=np.asarray(Image.fromarray((np.clip((f-.72)*3,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(18)))/255.; f=f+g*.22
    r=np.random.RandomState(1).rand(h,w); r=np.asarray(Image.fromarray((r*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1)))/255.-.5; f=f+r[...,None]*.06; return Image.fromarray((np.clip(f,0,1)*255).astype('uint8'))
def F(w,s):
    import subprocess; return ImageFont.truetype(subprocess.run(['fc-match','-f','%{file}','DejaVu Serif:bold' if w=='B' else 'DejaVu Sans'],capture_output=True,text=True).stdout,s)
if __name__=='__main__':
    with PX(4) as ex: P=ex.submit(pixel); Q=ex.submit(paper); A=[ex.submit(arcane_one,j) for j in (('arcane_full.png',(PW,FH),False),('arcane_face.png',(PW,CH),True))]; cols=[P.result(),Q.result(),(A[0].result(),A[1].result())]
    g=24; top=170; W=3*PW+4*g; H=top+FH+g+CH+g; S=Image.new('RGB',(W,H),(238,232,240)); d=ImageDraw.Draw(S)
    for i,(a,c) in enumerate(cols):
        x=g+i*(PW+g); S.paste(a,(x,top)); S.paste(c,(x,top+FH+g)); d.text((x+6,26),'1 2 3'.split()[i],font=F('B',104),fill=(70,40,84)); d.text((x+104,34),['Пиксельный','Бумажный 3D','Живописный 3D'][i],font=F('B',56),fill=(70,40,84)); d.text((x+106,106),['по прежним референсам, но милее','по карте «The Princess»','в духе «Аркейна»'][i],font=F('',32),fill=(122,96,136))
    r=Image.open('../../assets/nona.webp').convert('RGB').crop((50,27,338,288)).resize((170,154),Image.LANCZOS); S.paste(r,(W-g-170,9)); d.text((W-g-182,118),'рисунок-канон',font=F('',26),fill=(122,96,136),anchor='ra')
    S.save('sheet.png'); S.resize((W*5//8,H*5//8),Image.LANCZOS).save('sheet_s.png'); print(S.size)

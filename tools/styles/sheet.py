import sys; sys.path.insert(0,'.')
import numpy as np, math, random; from PIL import Image, ImageDraw, ImageFont, ImageFilter
src=open('base_sheet.py').read(); exec(src[:src.index("def post_paper")]) # фоны
exec(src[src.index("def arcane_bg"):src.index("def arcane_one")]); exec(src[src.index("def F(w,s)"):src.index("if __name__")])
G=lambda im,r:im.filter(ImageFilter.GaussianBlur(r)); A8=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
def pixel():
    k=15; w,h=68,94; im=dsky(w,h); im=Image.blend(im,Image.new('RGB',im.size,(226,196,206)),.25); s=Image.open('pixel.png'); d=ImageDraw.Draw(im); y=h-s.height-7; d.ellipse([w//2-19,y+67,w//2+19,y+74],fill=(122,84,140)); im.paste(s,((w-s.width)//2,y),s); a=im.resize((w*k,h*k),0).crop((10,5,1010,1405))
    k=23; c=dsky(44,35,5); c=Image.blend(c,Image.new('RGB',c.size,(226,196,206)),.25); f=s.crop((6,-2,50,33)); c.paste(f,(0,0),f); return a,c.resize((44*k,35*k),0).crop((6,0,1006,800))
def fit(p,size,dx=0,dy=0):
    a=Image.open(p).convert('RGBA'); s=size[1]/a.height if size[0]<=size[1] else size[0]/a.width; a=a.resize((round(a.width*s),round(a.height*s)),Image.LANCZOS); o=Image.new('RGBA',size); o.paste(a,((size[0]-a.width)//2+dx,dy)); return np.asarray(o)/255.
def neon(w,h): # чёрный фон с пятнами цвета, как у карты
    r=np.random.RandomState(4); b=np.zeros((h,w,3)); Y,X=np.mgrid[:h,:w]; 
    for x0,x1,y0,y1,c in ((.25,.62,0,.16,(.03,.26,.02)),(.0,.07,.15,1,(.01,.04,.2)),(.80,1,.04,.6,(.02,.04,.2)),(.84,1,.55,1,(.01,.05,.28)),(.72,.84,0,.12,(.0,.16,.04))): b[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]+=c
    b=np.asarray(G(A8(b),16))/255.; return b
def crescent(d,cx,cy,r,fl): # гранёный полумесяц
    o=[(cx+fl*r*math.cos(a),cy+r*math.sin(a)) for a in np.linspace(-2.2,2.2,9)]; i=[(cx+fl*(r*.72*math.cos(a)-r*.12),cy+r*.74*math.sin(a)) for a in np.linspace(2.05,-2.05,8)]; d.polygon(o+i,fill=(16,124,108),outline=(30,190,140))
def comp(a,b,gl=.26):
    f=b*(1-a[...,3:])+a[...,:3]*a[...,3:]; g=np.asarray(G(A8(a[...,:3]*a[...,3:]),26))/255.; g2=np.asarray(G(A8(a[...,:3]*a[...,3:]),7))/255.; return 1-(1-f)*(1-g*gl)*(1-g2*.04)
def paper():
    iw,ih=900,1130; b=A8(neon(iw,ih)); d=ImageDraw.Draw(b); crescent(d,760,150,92,1); crescent(d,150,960,92,-1); im=A8(comp(fit('p_full.png',(iw,ih)),np.asarray(b)/255.)); C=Image.new('RGB',(1000,1400),(255,255,255)); d=ImageDraw.Draw(C); u=10; K=(28,26,32); d.rectangle([40,60,959,1379],fill=K); 
    for x,y in ((40,60),(950,60),(40,1370),(950,1370)): d.rectangle([x,y,x+u-1,y+u-1],fill=(255,255,255))
    C.paste(im,(50,70)); d.rectangle([50,1210,949,1369],fill=(255,253,232))
    for j in range(8):
        for i in range(45): d.rectangle([52+i*20,1216+j*20,61+i*20,1225+j*20],fill=(252,240,130))
    for s,y in (('НОНА.',None),): t=Image.new('L',(74,15),0); ImageDraw.Draw(t).text((37,7),s,font=F('B',17),fill=255,anchor='mm'); t=t.point(lambda v:255*(v>105)).resize((740,150),0); C.paste(K,(130,1214),t)
    t=Image.new('L',(16,6),0); dd=ImageDraw.Draw(t); dd.line([(1,0),(5,4)],fill=255); dd.line([(5,0),(1,4)],fill=255); dd.line([(8,0),(8,4)],fill=255); dd.line([(11,0),(11,4)],fill=255); C.paste(K,(436,10),t.resize((128,48),0)); return C,A8(comp(fit('p_face.png',(1000,800)),neon(1000,800)))
def arc(p,size,cl):
    w,h=size; a=fit(p,size,0,0 if cl else 10); al=a[...,3:]; bg=arcane_bg(w,h,cl); bg=bg*.62+np.array([.20,.25,.34])*.3
    if not cl: sh=Image.new('L',size); ImageDraw.Draw(sh).ellipse([w*.28,h*.925,w*.78,h*.972],fill=170); bg=bg*(1-np.asarray(G(sh,14))[...,None]/255.)
    f=np.clip(bg*(1-al)+a[...,:3]*al,0,1); q=kuwahara(f,4 if cl else 2); f=np.clip(q*.72+f*.28,0,1); g=np.asarray(G(A8((f-.7)*2.6),16))/255.; f=f+g*.15; return A8(f*(1-.06)+np.array([.10,.10,.2])*.06)
if __name__=='__main__':
    with PX(4) as ex: P=ex.submit(pixel); Q=ex.submit(paper); A=[ex.submit(arc,*j) for j in (('a_full.png',(PW,FH),False),('a_face.png',(PW,CH),True))]; cols=[P.result(),Q.result(),(A[0].result(),A[1].result())]
    g=24; top=170; S=Image.new('RGB',(3*PW+4*g,top+FH+g+CH+g),(238,232,240)); d=ImageDraw.Draw(S)
    for i,(a,c) in enumerate(cols):
        x=g+i*(PW+g); S.paste(a,(x,top)); S.paste(c,(x,top+FH+g)); d.text((x+6,26),'123'[i],font=F('B',104),fill=(70,40,84)); d.text((x+104,34),['Пиксельный','Бумажный 3D','Живописный 3D'][i],font=F('B',56),fill=(70,40,84)); d.text((x+106,106),['сетка как у девушки в красном','по карте «The Princess»','по схеме плоскостей «Аркейна»'][i],font=F('',32),fill=(122,96,136))
    S.save('sheet.png'); S.resize((S.width*5//8,S.height*5//8),Image.LANCZOS).save('sheet_s.png')

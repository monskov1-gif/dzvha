# лист с раскрытыми крыльями и GIF раскрытия
import os; src=open('turn.py' if os.path.exists('turn.py') else 'ts.py').read(); ns={}
exec(src[:src.index("Y,X=np.mgrid")],ns); g=ns['g']; CW,CH=944,896
body=src[src.index("Y,X=np.mgrid"):src.index("for n,(a,t) in enumerate")].replace("бумажный 3D, Т-поза: вид со всех сторон","бумажный 3D, крылья раскрыты")
ns.update(CW=CW,CH=CH,W=4*CW+5*g,H=170+2*(CH+56)+20+980+70+20+620+80); exec(body,ns); put,d,S,FT,Image=(ns[k] for k in ('put','d','S','FT','Image')); C=(206,190,220); P=(74,64,98)
for n,(a,t) in enumerate(((0,'спереди'),(45,'3/4'),(90,'сбоку'),(135,'3/4 сзади'),(180,'сзади'),(225,'3/4 сзади'),(270,'сбоку'),(315,'3/4'))):
    x=g+(n%4)*(CW+g); y=160+(n//4)*(CH+56); put(f'o{a}.png',x,y,(CW,CH)); d.text((x+CW//2,y+CH+22),t,font=FT(0,32),fill=C,anchor='mm')
y=160+2*(CH+56)+20; w3=(ns['W']-4*g)//3
for n,(f,t) in enumerate((('x1.png','крылья на голове спереди'),('x2.png','крылья и волосы сзади'),('x3.png','две пары на спине'))):
    x=g+n*(w3+g); m=(1000-int(1000*980/w3))//2; put(f,x,y,(w3,980),(0,m,1000,1000-m),P); d.text((x+w3//2,y+1008),t,font=FT(0,32),fill=C,anchor='mm')
y+=1050; w6=(ns['W']-7*g)//6
for n,k in enumerate((0,5,8,11,14,20)): put('m%02d.png'%k,g+n*(w6+g),y,(w6,round(w6*1120/1180)))
d.text((ns['W']//2,y+round(w6*.95)+24),'как раскрываются',font=FT(0,32),fill=C,anchor='mm')
S.crop((0,0,ns['W'],y+round(w6*.95)+60)).save('open.png'); q=Image.open('open.png'); q.resize((q.width//2,q.height//2),Image.LANCZOS).save('open_s.png')
fr=[]
for k in range(21):
    a=Image.open('m%02d.png'%k).convert('RGBA'); b=Image.new('RGBA',a.size,(58,50,82,255)); b.alpha_composite(a); fr.append(b.convert('RGB').resize((590,560),Image.LANCZOS))
wd=Image.new('RGB',(590,1160)); wd.paste(fr[20],(0,0)); e=fr[20].crop((270,195,355,250)) # лицо занимает половину палитры: цвет глаз важен
wd.paste(e.resize((590,300),Image.NEAREST),(0,560)); px=[p for p in e.getdata() if max(p)-min(p)>95]; eye=Image.new('RGB',(len(px),1)); eye.putdata(px); wd.paste(eye.resize((590,300),Image.NEAREST),(0,860)); pal=wd.quantize(256); seq=[fr[0]]*8+fr+[fr[20]]*10+fr[::-1]; seq=[f.quantize(palette=pal,dither=0) for f in seq]; seq[0].save('open.gif',save_all=True,append_images=seq[1:],duration=60,loop=0); print('ok')

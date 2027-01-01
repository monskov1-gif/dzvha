# Пиксельные эффекты: 8 кадров 32×32 в строке. Строки: искра, пыль, перо, брызги, песчинка времени, лепесток
import math,random
from PIL import Image
S=32;N=['искра','пыль','перо','брызги','песок времени','лепесток'];im=Image.new('RGBA',(S*8,S*6));random.seed(4)
def p(r,f,x,y,c,a=255):
    x,y=round(x),round(y)
    if 0<=x<S and 0<=y<S: im.putpixel((f*S+x,r*S+y),tuple(int(c[i:i+2],16) for i in(0,2,4))+(a,))
for f in range(8):
    L=[1,3,6,9,7,5,3,1][f]  # искра: четырёхлучевая звезда
    for k in range(-L,L+1):
        c='ffffff' if abs(k)<L*.4 else 'ffe9a0' if abs(k)<L*.75 else 'f0b64a'; p(0,f,16+k,16,c);p(0,f,16,16+k,c)
    for k in range(-(L//3),L//3+1): p(0,f,16+k,16+k,'ffe9a0');p(0,f,16+k,16-k,'ffe9a0')
    for i in range(7):  # пыль: клубы расходятся и тают решёткой
        a=math.pi*(1.05+.9*i/6);d=2+f*1.5;R=max(0,4.2-abs(f-2)*.75-(i%2)*.8);cx,cy=16+math.cos(a)*d*1.35,25+math.sin(a)*d*.62
        for y in range(-5,6):
            for x in range(-5,6):
                if x*x+y*y<=R*R and not(f>4 and (x+y+f)%2): p(1,f,cx+x,cy+y,'fff6ee' if y<-R*.2 else 'e2d3ea' if y<R*.5 else 'b7a6d0')
    a=math.sin(f*math.pi/4)*.8  # перо качается
    for Y in range(S):
        for X in range(S):
            k=(X-16)*math.cos(a)+(Y-16)*math.sin(a);q=-(X-16)*math.sin(a)+(Y-16)*math.cos(a)-k*k*.03;w=3.4*math.sqrt(max(0,1-(k/8.8)**2))
            if abs(k)<8.8 and abs(q)<=w: p(2,f,X,Y,'ffffff' if q<0 else 'd9d2ee' if q<w-1 else 'a79bcb')
    for k in range(-10,8): p(2,f,16+math.cos(a)*k,16+math.sin(a)*k+k*k*.03,'8f83b8' if k<-7 else 'f2edfb')
    for i in range(11):  # брызги по дуге
        a=math.pi*(i/10);v=1.6+(i%3)*.5;x=16+math.cos(a)*v*f*.95;y=27-math.sin(a)*v*f*2.1+f*f*.42
        for (q,w) in [(0,0),(1,0),(0,1),(1,1)][:4 if f<4 else 2 if f<6 else 1]: p(3,f,x+q,y+w,'ffffff' if q+w==0 else '9fe2f2')
    for i in range(18+f*3):  # брызговое кольцо
        b=i*6.283/(18+f*3);p(3,f,16+math.cos(b)*(3+f*1.5),28+math.sin(b)*(1+f*.35),'d9fbff' if f<5 else '8fd0e6',255 if (i+f)%3 or f<4 else 0)
    for i in range(6):  # песчинки бегут по спирали внутрь — время назад
        a=i*1.047-f*.7;r=13*(1-f/8)+1
        for t in range(4): p(4,f,16+math.cos(a+t*.22)*(r+t*.4),16+math.sin(a+t*.22)*(r+t*.4),['ffffff','ffe9a0','f0b64a','b0643f'][t])
    a=f*math.pi/4;sq=abs(math.cos(a))*.75+.25  # лепесток вращается
    for y in range(-6,7):
        for x in range(-6,7):
            u,v=x*math.cos(.6)+y*math.sin(.6),(-x*math.sin(.6)+y*math.cos(.6))/sq
            if (u/6)**2+(v/3.6)**2<=1 and not(u>4.4 and abs(v)<1): p(5,f,16+x,16+y,'fff0ea' if v<-1.2 else 'f4b9b6' if v<1.3 else 'd9858f')
im.save('assets/sprites/fx.png')
import json;json.dump(N,open('/tmp/fx_tags.json','w'),ensure_ascii=False)

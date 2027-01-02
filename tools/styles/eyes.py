# Анимация глаз: eyes.py frames готовит текстуры, eyes.py gif собирает eyes.gif и лист eyes.png
import sys; from PIL import Image
from pface import compose
s=lambda t:t*t*(3-2*t); L=lambda a,b,t:a+(b-a)*t
KEY=[(0,(0,0),0,1),(4,(0,0),0,1),(5,(0,0),.6,1),(6,(0,0),1,1),(7,(0,0),.5,1),(8,(0,0),0,1),(11,(-1,.1),0,1),(15,(-1,.1),0,1),(19,(1,.1),0,1),(23,(1,.1),0,1),(24,(.6,0),.9,1),(25,(.1,0),1,1),(27,(0,-.1),-1,.72),(31,(0,-.1),-1,.72),(35,(0,.5),.35,1.15),(39,(0,0),0,1)]
def at(f):
    for a,b in zip(KEY,KEY[1:]):
        if a[0]<=f<=b[0]: t=s((f-a[0])/(b[0]-a[0])); return (L(a[1][0],b[1][0],t),L(a[1][1],b[1][1],t)),L(a[2],b[2],t),L(a[3],b[3],t)
if sys.argv[1]=='frames':
    for k in range(40): compose(*at(k)).save('eye_%02d.png'%k)
else:
    fr=[]
    for k in range(40):
        a=Image.open('e%02d.png'%k).convert('RGBA'); b=Image.new('RGBA',a.size,(58,50,82,255)); b.alpha_composite(a); fr.append(b.convert('RGB'))
    w=Image.new('RGB',(fr[0].width,fr[0].height*3)); [w.paste(fr[k],(0,i*fr[0].height)) for i,k in enumerate((0,13,29))]; pal=w.quantize(256); q=[f.quantize(palette=pal,dither=0) for f in fr]; q[0].save('eyes.gif',save_all=True,append_images=q[1:],duration=90,loop=0)
    W,H=fr[0].size; o=Image.new('RGB',(W*3,H*2)); [o.paste(fr[k],(i%3*W,i//3*H)) for i,k in enumerate((0,13,21,29,35,6))]; o.save('eyes.png')

# Музыка дома: две хоральные темы одной длины (рассвет — фа мажор, сумерки — ре минор) и слой тревоги.
# Пишем MIDI, играем FluidR3 GM через fluidsynth, добавляем собор: свёртка с семисекундным хвостом. Петля без шва.
import struct,subprocess,sys,os,numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve,butter,sosfilt
# запуск: music.py ПАПКА dawn dusk tense
OUT=sys.argv[1];W='/tmp/mus';os.makedirs(W,exist_ok=True);BPM=60;T=480;BAR=4*T;SF='/usr/share/sounds/sf2/FluidR3_GM.sf2';rng=np.random.default_rng(5)
D=[(53,60,69,72),(52,60,67,72),(50,60,65,(76,77)),(46,62,65,74),(45,60,65,72),(43,62,65,70),(48,60,(65,64),67),(41,60,65,69),
(53,60,69,77),(52,60,69,76),(46,65,70,(74,77)),(48,64,67,79),(41,62,65,81),(50,65,70,77),((43,48),(62,64),(70,67),(74,76)),(41,60,69,77),
(49,65,68,77),(48,63,68,75),(46,61,68,73),(42,61,66,(70,73)),(41,61,68,77),(44,60,63,(72,75)),(48,60,65,(72,79)),(48,64,67,76),
(41,65,69,81),(52,67,72,79),(50,65,69,(77,81)),(46,65,69,84),(48,65,69,81),(48,(65,64),70,79),(41,62,65,74),(41,60,69,(77,72))]
N=[(38,57,62,65),(38,58,62,65),(38,58,62,67),(37,57,61,64),(36,57,62,(65,69)),(35,59,62,67),(34,58,62,67),(33,57,(62,61),64),
(38,57,65,74),(40,60,64,72),(38,58,65,(70,74)),(33,60,65,69),(31,58,62,70),(29,57,62,69),(40,58,62,67),(33,57,61,69),
(34,62,65,74),(33,60,65,77),(31,62,70,79),(38,62,69,77),(39,58,67,70),(38,58,65,74),(33,57,62,67),(33,57,61,64),
(38,57,65,69),(34,57,62,65),(41,57,60,69),(36,55,64,67),(31,58,62,70),(33,57,61,64),(38,57,62,(67,65)),(38,57,62,66)]
# мелодии: такт, доля, нота, длительность в долях
MD=[(2,0,81,3),(2,3,84,1),(3,0,82,1.5),(3,1.5,77,2.5),(4,0,84,3),(4,3,81,1),(5,0,82,2),(5,2,77,2),(6,0,79,4),(7,0,77,3.5),(8,0,84,3),(8,3,86,1),(9,0,88,3),(9,3,84,1),(10,0,86,2),(10,2,89,2),(11,0,91,4),(12,0,93,3),(12,3,91,1),(13,0,89,2),(13,2,86,2),(14,0,86,2),(14,2,88,2),(15,0,89,4),
(16,0,89,3),(16,3,92,1),(17,0,87,4),(18,0,85,3),(18,3,84,1),(19,0,85,4),(20,0,92,3),(20,3,89,1),(21,0,87,4),(22,0,84,2),(22,2,91,2),(23,0,88,4),(24,0,93,3),(24,3,96,1),(25,0,91,4),(26,0,89,2),(26,2,93,2),(27,0,96,4),(28,0,93,3),(28,3,89,1),(29,0,91,4),(30,0,86,3),(30,3,82,1),(31,0,84,4)]
MN=[(2,0,74,3),(2,3,70,1),(3,0,69,4),(4,0,62,3),(4,3,64,1),(5,0,67,4),(6,0,70,3),(6,3,67,1),(7,0,64,4),(8,0,69,3),(8,3,74,1),(9,0,72,3),(9,3,67,1),(10,0,70,2),(10,2,65,2),(11,0,69,4),(12,0,67,3),(12,3,70,1),(13,0,69,2),(13,2,65,2),(14,0,67,3),(14,3,65,1),(15,0,64,4),(16,0,65,2),(16,2,70,2),(17,0,72,4),(18,0,74,3),(18,3,70,1),(19,0,69,4),(20,0,67,2),(20,2,70,2),(21,0,65,4),(22,0,67,3),(22,3,64,1),(23,0,61,4),(28,0,62,3),(28,3,58,1),(29,0,57,4),(30,0,62,4)]
seq=lambda v:v if isinstance(v,tuple) else (v,)
class Mid:
    def __init__(s): s.ev=[]
    def prog(s,c,p,vol,pan): s.ev+=[(0,0,bytes([0xC0|c,p])),(0,0,bytes([0xB0|c,7,vol])),(0,0,bytes([0xB0|c,10,pan])),(0,0,bytes([0xB0|c,11,100]))]
    def note(s,c,b,n,d,v,h=14):
        t=max(0,int(b*T+rng.normal(0,h)));s.ev+=[(t,2,bytes([0x90|c,int(n),int(np.clip(v+rng.normal(0,3),1,127))])),(int((b+d)*T),1,bytes([0x80|c,int(n),0]))]
    def swell(s,c,b0,b1,a,z,n=10):
        for i in range(n+1): s.ev.append((int((b0+(b1-b0)*i/n)*T),0,bytes([0xB0|c,11,int(np.clip(a+(z-a)*i/n,0,127))])))
    def save(s,f):
        o=b'\0\xff\x51\x03'+int(6e7/BPM).to_bytes(3,'big');t0=0
        def vl(n):
            r=[n&127];n>>=7
            while n: r.append(n&127|128);n>>=7
            return bytes(r[::-1])
        for t,_,d in sorted(s.ev,key=lambda e:(e[0],e[1])): o+=vl(t-t0)+d;t0=t
        o+=b'\0\xff\x2f\0';open(f,'wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,T)+b'MTrk'+struct.pack('>I',len(o))+o)
def voices(m,c,bar,b0,ch,vel,which,dy=0):
    for k in which:
        v=seq(ch[k]);q=4/len(v)
        for i,n in enumerate(v): m.note(c,b0+i*q,n+dy,q+.06 if i==len(v)-1 else q,vel)
def song(name,C,M,dawn):
    m=Mid()
    for a in [(0,52,92,64),(1,53,96,50),(2,48,74,78),(3,49,88,46),(4,46,96,86),(5,8,70,36),(6,14,52,64),(7,19,58,64),(8,40 if dawn else 42,92,58),(10,89,80,64),(11,91,78,64),(12,73 if dawn else 53,70,74),(13,11,46,90),(14,19,50,64),(15,53,84,60)]: m.prog(*a)
    for rep in range(2):
        for i,ch in enumerate(C):
            b=(rep*32+i)*4;s=i//8;B=seq(ch[0])[0];inn=[seq(x)[0] for x in ch[1:]]
            lev=[.75,.84,.78,1][s] if dawn else [.72,.84,.95,.9][s]
            # струнные и воздух — основа, дышат через такт
            voices(m,3,i,b,ch,58*lev+14,(1,2,3));voices(m,10,i,b,ch,60*lev,(1,2))
            m.note(2,b,B,4.05,62*lev+8);m.note(2,b,B-12 if B>47 else B,4.05,50*lev)
            hi=i%2==0;[m.swell(c,b,b+4,78 if hi else 104,104 if hi else 78) for c in(3,2,10)]
            # хор: рассвет — «а», сумерки — «у»
            if s>0 or not dawn:
                c=0 if (dawn and s!=2) or (not dawn and s>=2) else 1
                voices(m,c,i,b,ch,72*lev+10,(1,2,3));m.note(c,b,B if B>=41 else B+12,4,58*lev+8);m.swell(c,b,b+2,72,112);m.swell(c,b+2,b+4,112,82)
            if s in(1,3): voices(m,11,i,b,ch,58,(2,3),12 if dawn else 0)
            if s>0: m.note(14,b,B-12 if B>40 else B,4,46) # органный бас в шестнадцать футов
            # арфа: широкая волна вверх и вниз
            H=sorted({B+12 if B<50 else B,*inn,*[n+12 for n in inn]});arp=[H[0],H[1],H[2],H[3],H[4 if len(H)>4 else -1],H[-1],H[-2],H[2]]
            for k,n in enumerate(arp):
                if dawn or k%2==0 or s==2: m.note(4,b+k*.5,n,2.2,(56 if k else 70)*(.8+.25*lev),9)
            if s==3 and dawn and i%2==0:
                for k,n in enumerate([H[1],H[2],H[3],H[-2],H[-1],H[-1]+12]): m.note(4,b+3.25+k*.12,min(n+0,96),2,46+k*3,3)
            # искры челесты и вибрафона
            if dawn and s!=1 or not dawn and s in(0,3):
                for k,q in enumerate([1.5,2.75] if i%2 else [.75,2.25,3.5]): m.note(5,b+q,inn[(i+k)%3]+(24 if inn[(i+k)%3]<72 else 12),1.5,44)
            if s in(0,2): m.note(13,b+2,inn[2]+12,3,40)
            if i%8==0: m.note(6,b,65 if dawn else 62,6,62);m.note(6,b,77 if dawn and s==3 else 53 if dawn else 50,6,40)
            if i%8==4 and s in(1,3): m.note(6,b,60 if dawn else 57,6,44)
            if s==3 or not dawn and s==1: voices(m,7,i,b,ch,54,(0,1,2));m.note(7,b,B-12 if B>47 else B,4,52)
        for (i,q,n,d) in M:
            b=(rep*32+i)*4+q;s=i//8;lead=8
            if i<4: m.note(15,b,n,d+.1,70,8);m.swell(15,b,b+d/2,70,112,5);continue # одинокий голос открывает тему
            m.note(8,b,n-(12 if dawn else 0),d+.05,70 if s!=3 else 80,10);m.swell(8,b,b+d/2,80,112,5);m.swell(8,b+d/2,b+d,112,86,5)
            m.note(12,b,n if dawn else n+12,d,60 if s<2 else 70,10);m.swell(12,b,b+d/2,78,110,5)
    return m
def tens(): # только пульс, без аккордов: ложится на обе темы
    m=Mid();m.prog(0,116,112,64);m.prog(1,47,70,64)
    for i in range(32):
        b=i*4;m.note(0,b,36,1,78);m.note(0,b+.5,36,1,54);m.note(0,b+2.5,36,1,40)
        if i%4==3: [m.note(0,b+2+k*.25,36,.5,36+k*6) for k in range(8)]
    return m
L=128*60/BPM;SR=44100
def ir():
    n=int(7*SR);t=np.arange(n)/SR;o=np.zeros((n,2))
    for lo,hi,rt,g in [(60,300,5.2,.9),(300,1200,6.2,1),(1200,4000,4.6,.62),(4000,9000,2.4,.25)]:
        sos=butter(2,[lo,hi],'band',fs=SR,output='sos')
        for c in(0,1): o[:,c]+=g*sosfilt(sos,rng.standard_normal(n))*10**(-3*t/rt)
    o*=(1-np.exp(-t/.045))[:,None];o[:int(.02*SR)]=0
    for d,g in [(.031,.5),(.047,.4),(.071,.32),(.103,.25)]: o[int(d*SR),0]+=g*3;o[int((d+.006)*SR),1]+=g*3
    return o/np.sqrt((o**2).sum(0))
I=ir()
def synth(name,ev,cents=0):
    m=Mid();pb=8192+int(cents/200*8192);m.ev=ev+[(0,0,bytes([0xE0|c,pb&127,pb>>7])) for c in range(16) if c!=9]
    m.save(f'{W}/{name}.mid');subprocess.run(['fluidsynth','-ni','-R','0','-C','0','-g','.5','-r',str(SR),'-F',f'{W}/{name}.wav',SF,f'{W}/{name}.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    return wavfile.read(f'{W}/{name}.wav')[1].astype(float)/32768
def add(a,b,d=0,gl=1,gr=1):
    n=max(len(a),len(b)+d);o=np.zeros((n,2));o[:len(a)]+=a;o[d:d+len(b)]+=b*[gl,gr];return o
def biquad(kind,f,g,Q=.8):
    A=10**(g/40);w=2*np.pi*f/SR;al=np.sin(w)/(2*Q);c=np.cos(w)
    if kind=='peak': b=[1+al*A,-2*c,1-al*A];a=[1+al/A,-2*c,1-al/A]
    else: q=2*A**.5*al;b=[A*((A+1)+(A-1)*c+q),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-q)];a=[(A+1)-(A-1)*c+q,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-q]
    return np.array([[*b,*a]])/a[0]
def cathedral(a,wet):
    a=np.vstack([a,np.zeros((8*SR,2))]);pre=int(.025*SR);w=np.stack([fftconvolve(a[:,c],I[:,c])[:len(a)] for c in(0,1)],1);w=np.vstack([np.zeros((pre,2)),w[:-pre]]);return a+w*wet
def render(name,make,wet,peak,LL=L,mono=False):
    global rng
    LEAD={4,5,8,12,13,15};pads=np.zeros((1,2));lead=None
    for k,(ct,dl,gl,gr) in enumerate([(0,0,1,1),(-7,.017,1,.45),(6,.029,.45,1)] if not mono else [(0,0,1,1)]): # хор и струнные записаны трижды: чуть разный строй и вход, как живой состав
        rng=np.random.default_rng(5+k);m=make();low=[e for e in m.ev if (e[2][0]&15) not in LEAD];pads=add(pads,synth(f'{name}_p{k}',low,ct),int(dl*SR),gl,gr)
        if k==0 and not mono: lead=synth(f'{name}_l',[e for e in m.ev if (e[2][0]&15) in LEAD])
    x=cathedral(pads*(.5 if not mono else 1),wet)
    if lead is not None: x=add(x,cathedral(lead*1.15,.45))
    for s_ in (butter(2,38,'high',fs=SR,output='sos'),biquad('peak',340,-3.5),biquad('shelf',4800,5)): x=sosfilt(s_,x,axis=0)
    mid,side=x.mean(1),(x[:,0]-x[:,1])/2*.7;x=np.stack([mid+side,mid-side],1)
    s=int((LL-.5)*SR);y=x[s:s+int((LL+1)*SR)].copy();r=np.sqrt((y**2).mean());y=np.tanh(y/r*peak*1.05)/1.05
    # шов: последние 0,4 с перед концом петли перетекают в то, что звучит перед её началом
    n=int(.4*SR);e=int((.5+LL)*SR);b=int(.5*SR);f=(.5-.5*np.cos(np.linspace(0,np.pi,n)))[:,None];y[e-n:e]=y[e-n:e]*(1-f)+y[b-n:b]*f;y[e:]=y[b:b+len(y)-e]
    print(name,len(y)/SR,'пик',abs(y).max().round(2),flush=True);y=y.mean(1) if mono else y
    wavfile.write(f'{W}/{name}_m.wav',SR,(y*32000).astype(np.int16));subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{W}/{name}_m.wav','-b:a','96k' if mono else '144k',f'{OUT}/{name}.mp3'],check=True)
if 'dawn' in sys.argv: render('dawn',lambda:song('dawn',D,MD,True),.8,.14)
if 'dusk' in sys.argv: render('dusk',lambda:song('dusk',N,MN,False),.85,.135)
if 'tense' in sys.argv: render('tense',tens,.5,.09,64,True)

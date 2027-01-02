# Нона для игры: та же сцена, что в paper.py, но вместо рендера — сетка с костями и раскрытием крыльев по кадрам (упаковка в rig.py).
# POSE=T python export.py nona.ppr   (рядом нужны kit.py, pface.py, face_p.png, lace.png)
import sys,os,json,struct,math,numpy as np
ARGV=sys.argv[1:]; DST=os.path.abspath(ARGV[0]); os.environ['POSE']='T'; os.environ['WINGS']='0'; sys.argv=['paper.py','x','full','1']
src=open('paper.py').read().split('# ——— поза, свет ———')[0]; TAG=['x']; TAGS={}
def ins(mark,tag):
    global src; assert src.count(mark)==1,(mark,src.count(mark)); src=src.replace(mark,f"TAG[0]='{tag}'\n"+mark)
assert src.count('ALL.append(o);')==1; src=src.replace('ALL.append(o);','ALL.append(o); TAGS[o.name]=TAG[0];')
for a,b in (('if TP: # ноги','legs'),('# ——— шлейф','train_'),('# ——— торс','torso'),('if TP: # банты на чулках','legs'),("TB=tree('rust2'",'torso'),('# ——— руки','arms'),('# ——— голова','head'),('# ——— волосы','hair'),('# хвост: собран','tail_'),('FL.soft=True\nfor f in (0,pi):','hair'),('PARTS=[] #','hwing'),("q=Matrix.Rotation(.2,3,'Y')",'halo'),('for a,rr,h,z in ((-2.35','stars'),('# ——— большие крылья','bwing')): ins(a,b)
# в игре руки опущены: вырез в волосах над плечом, оставленный под Т-позу, закрыт тремя короткими прядями с каждой стороны
a_='for s in (-1,1): # пушистые пряди от чёлки'; assert src.count(a_)==1
src=src.replace(a_,'''TP=False; BT_=BT; BT=[(.95,.27,.20,.30),(1.10,.265,.19,.28),(1.20,.24,.17,.26),(1.28,.16,.10,.16),(1.38,.01,.01,.01)]; w1_=FL.wave,FL.swing; FL.wave,FL.swing=.012,.10
for f in (0,pi): [lock(f+(o_ if f<1 else -o_),.27,SEP+l_,k_,a=.45,n=14,th=.045) for o_,l_,k_ in ((-.16,.24,1.06),(.14,.31,1.04),(.44,.31,1.08))]
FL.wave,FL.swing=w1_
TP=True; BT=BT_
'''+a_); exec(compile(src,'paper.py','exec')); import rig; parts={o.name for o,_,_ in PARTS}; print([tuple(round(c,4) for c in q) for q in (tie,tail(.38),tail(.68),hcx)])
rig.pack(DST,[o for o in ALL if o.name not in parts],TAGS,PARTS)
# голова, волосы и крылья отдельно: для школьной формы на теле body_girl
if len(ARGV)>1: rig.pack(os.path.abspath(ARGV[1]),[o for o in ALL if o.name not in parts and TAGS[o.name] in('head','hair','tail_','halo','stars')],TAGS,PARTS)

if len(ARGV)>2: rig.pack(os.path.abspath(ARGV[2]),[o for o in ALL if o.name not in parts and TAGS[o.name] in('head','hair','halo','stars')],TAGS,PARTS)

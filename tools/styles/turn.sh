# Рендер листа разворотов: bash turn.sh [качество %]
Q=${1:-80}; B=${BPY_PYTHON:-python3}; R(){ POSE=$1 timeout 400 $B paper.py "$PWD/$2" $3 $Q >$4.log 2>&1; }
python3 pface.py
(R T t#.png turn:0,45,90 a1 & R T t#.png turn:135,180,225 a2 & R T t#.png turn:270,315 a3 & (R T z1.png zoom:0:1.47:135:0 a4; R T z2.png zoom:58:1.47:130:0 a5) & (R T z3.png zoom:22:.74:130:0 a6; R T z4.png zoom:32:.27:125:0 a7) & (R T z5.png zoom:150:1.13:60:0 a8; R card p_full.png full a9; R card p_face.png face a10) & wait)
grep -A9 Traceback a?.log a10.log | head -20; python3 turn.py

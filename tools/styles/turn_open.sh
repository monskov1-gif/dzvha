# Рендер раскрытых крыльев: bash turn_open.sh [качество %]
Q=${1:-75}; B=${BPY_PYTHON:-python3}; R(){ POSE=T WINGS=1 timeout 400 $B paper.py "$PWD/$1" $2 $3 >$4.log 2>&1; }
(R o#.png turn:0,45 $Q c1 & R o#.png turn:90,135 $Q c2 & R o#.png turn:180,225 $Q c3 & R o#.png turn:270,315 $Q c4 & wait)
(R x1.png zoom:15:1.58:72:0 $Q c5 & R x2.png zoom:150:1.35:62:0 $Q c6 & R x3.png zoom:180:1.02:58:0 $Q c7 & wait)
(R m#.png anim:0,1,2,3,4,5 50 d1 & R m#.png anim:6,7,8,9,10 50 d2 & R m#.png anim:11,12,13,14,15 50 d3 & R m#.png anim:16,17,18,19,20 50 d4 & wait)
grep -A9 Traceback c?.log d?.log | head -20; python3 turn_open.py

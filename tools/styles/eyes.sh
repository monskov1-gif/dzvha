# Рендер анимации глаз: bash eyes.sh [качество %]
Q=${1:-70}; B=${BPY_PYTHON:-python3}; python3 eyes.py frames
for a in 0,1,2,3,4,5,6,7,8,9 10,11,12,13,14,15,16,17,18,19 20,21,22,23,24,25,26,27,28,29 30,31,32,33,34,35,36,37,38,39; do timeout 400 $B paper.py "$PWD/e#.png" eyes:$a $Q >e${a%%,*}.log 2>&1 & done; wait
grep -A9 Traceback e*.log | head; python3 eyes.py gif

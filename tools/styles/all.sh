# Нона в трёх стилях. Нужен Python с bpy (pip install bpy), pillow, numpy, scipy.
# Запуск из этой папки: BPY_PYTHON=путь/к/python bash all.sh  ->  sheet.png, sheet_s.png
P=${BPY_PYTHON:-python3}
python3 pface.py & python3 aface.py & python3 pix.py & wait
for v in full face; do POSE=card $P paper.py $PWD/p_$v.png $v ${1:-100} >p_$v.log 2>&1 & $P arc.py -- arcane $PWD/a_$v.png $v ${2:-.8} >a_$v.log 2>&1 & done; wait
grep -hE "Error|Traceback" *.log; python3 sheet.py

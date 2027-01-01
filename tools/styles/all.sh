# Три Ноны: нужен Python с bpy (pip install bpy), pillow, numpy, scipy. Запуск из этой папки: python3 face.py && bash all.sh .8
P=${BPY_PYTHON:-python3}; for s in paper arcane; do for v in full face; do $P nona.py -- $s $PWD/${s}_$v.png $v ${1:-.8} > ${s}_$v.log 2>&1 & done; done; python3 pix.py; wait; grep -hE "Error|Traceback" *.log; python3 sheet.py

# Нона в трёх стилях

`BPY_PYTHON=путь/к/python bash all.sh` собирает `sheet.png` (нужны bpy, pillow, numpy, scipy).

- `pix.py` — пиксельный; `pface.py`, `paper.py` — бумажный 3D; `aface.py`, `arc.py`, `abuild.py`, `fit.py`, `ahead.py`, `ascene.py` — живописный 3D.
- `kit.py` — общее: бант и «поле» причёски, в котором у каждой пряди свой сектор и слой.
- `body.npz` — тело на основе `GEO-body_female_realistic` из набора Human Base Meshes v1.4.1 (Blender Studio и сообщество, CC0), поставленное в позу скриптом `pose.py`; стройность задаётся в `fit.py`.
- `hand.npz` в репозитории нет: это чужая модель руки. Его можно получить из своего .blend через `hand.py`; без него берутся руки из `body.npz`.

## Бумажная Нона: развороты

`BPY_PYTHON=python3 bash turn.sh 75` рендерит Т-позу с восьми сторон, крупные планы и позу карты, затем `turn.py` собирает лист `turn.png`.
Поза выбирается переменной `POSE`: `T` (по умолчанию) или `card`.

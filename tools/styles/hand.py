# рука из файла автора -> hand.npz (в репозиторий не кладём). python hand.py Low_Poly_Hand.blend hand.npz
import bpy,sys,numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[1],use_scripts=False,load_ui=False)
me=bpy.data.objects['HAND'].data.copy(); sc=bpy.data.scenes.new('n'); bpy.context.window.scene=sc; out={}
for k in (0,2):
    o=bpy.data.objects.new('h',me); sc.collection.objects.link(o)
    if k: m=o.modifiers.new('s','SUBSURF'); m.levels=k
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); out[f'P{k}']=np.array([v.co[:] for v in e.vertices],'f4'); F=[list(p.vertices) for p in e.polygons]; out[f'F{k}']=np.array([f+[-1]*(8-len(f)) for f in F if len(f)<=8],'i4'); print(out[f'P{k}'].shape,len(F),out[f'P{k}'].min(0),out[f'P{k}'].max(0)); bpy.data.objects.remove(o)
np.savez_compressed(sys.argv[2],**out)

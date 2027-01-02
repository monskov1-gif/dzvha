# CC0-тело (Blender Studio, Human Base Meshes) -> поза Ноны -> body.npz. Запуск: python pose.py bundle.blend body.npz
import bpy,sys,math,numpy as np
from mathutils import Vector as V, Matrix, Quaternion
bpy.ops.wm.open_mainfile(filepath=sys.argv[1],use_scripts=False,load_ui=False)
me=bpy.data.objects['GEO-body_female_realistic'].data.copy(); me.materials.clear()
sc=bpy.data.scenes.new('n'); bpy.context.window.scene=sc; o=bpy.data.objects.new('b',me); sc.collection.objects.link(o)
for v in me.vertices: # стройнее, грудь спокойнее
    c=v.co
    if 1.08<c.z<1.3 and abs(c.x)<.15 and c.y<-.085: c.y=-.085+(c.y+.085)*.45
    c.x*=.88 if abs(c.x)<.2 and c.z>.5 else .9; c.y=c.y*.93+.033
J={'hip':(.082,.035,.87),'knee':(.103,.045,.46),'ank':(.113,.077,.075),'toe':(.135,-.06,.01),'sho':(.138,.045,1.315),'elb':(.215,.045,1.045),'wri':(.318,.012,.825),'fin':(.368,-.005,.71)}
arm=bpy.data.armatures.new('a'); ao=bpy.data.objects.new('a',arm); sc.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
def bone(n,a,b,p=None):
    e=arm.edit_bones.new(n); e.head=a; e.tail=b
    if p: e.parent=arm.edit_bones[p]
    return e
bone('pel',(0,.04,.84),(0,.02,1.0)); bone('spi',(0,.02,1.0),(0,.03,1.2),'pel'); bone('che',(0,.03,1.2),(0,.045,1.37),'spi'); bone('nec',(0,.045,1.37),(0,.02,1.45),'che'); bone('hea',(0,.02,1.45),(0,.0,1.63),'nec')
for s,t in ((1,'L'),(-1,'R')):
    q=lambda k:(J[k][0]*s,J[k][1],J[k][2])
    bone('cla'+t,(s*.02,.01,1.34),q('sho'),'che'); bone('ua'+t,q('sho'),q('elb'),'cla'+t); bone('fa'+t,q('elb'),q('wri'),'ua'+t); bone('ha'+t,q('wri'),q('fin'),'fa'+t); bone('th'+t,q('hip'),q('knee'),'pel'); bone('sh'+t,q('knee'),q('ank'),'th'+t); bone('fo'+t,q('ank'),q('toe'),'sh'+t)
bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(True); ao.select_set(True); bpy.ops.object.parent_set(type='ARMATURE_AUTO')
rest=np.array([v.co[:] for v in me.vertices]); names=[g.name for g in o.vertex_groups]; W=np.zeros((len(rest),len(names)))
for v in me.vertices:
    for g in v.groups: W[v.index,g.group]=g.weight
print('без весов',int((W.sum(1)<.01).sum()))
pos={}
def aim(n,a,d,tw=0): # кость из точки a в направлении d
    pb=ao.pose.bones[n]; b=pb.bone; r0=(b.tail_local-b.head_local).normalized(); d=V(d).normalized(); R=Quaternion(d,tw).to_matrix()@r0.rotation_difference(d).to_matrix(); pb.matrix=Matrix.Translation(a)@(R@b.matrix_local.to_3x3()).to_4x4(); bpy.context.view_layer.update(); return V(a)+d*b.length
for s,t in ((1,'L'),(-1,'R')):
    a=V((s*.130,.045,1.300)); aim('cla'+t,(s*.02,.01,1.335),a-V((s*.02,.01,1.335))); a=ao.pose.bones['cla'+t].tail.copy()
    e=aim('ua'+t,a,(s*.050,-.055,-.265)); wr=V((s*.040,-.172 -.016*(s>0),.900)); w=aim('fa'+t,e,wr-e,s*.7); h=aim('ha'+t,w,(-s*.42,-.10,-.90),s*.75)
    hp=V((s*J['hip'][0],J['hip'][1],J['hip'][2])); kn=aim('th'+t,hp,(s*(.003 if s<0 else .012),-.012 if s<0 else -.05,-.41)); an=aim('sh'+t,kn,(s*(-.008 if s<0 else .012),.035 if s<0 else .06,-.385)); aim('fo'+t,an,(s*.045 if s<0 else .085,-.135,-.05))
    for k,p in zip(('sho','elb','wri','fin','hip','kne','ank'),(a,e,w,h,hp,kn,an)): pos[k+t]=p[:]
bpy.context.view_layer.update(); md=o.modifiers.new('sub','SUBSURF'); md.levels=1; md.render_levels=1
ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2=ev.to_mesh(); P=np.array([v.co[:] for v in m2.vertices]); F=np.array([p.vertices[:] for p in m2.polygons if len(p.vertices)==4])
# те же подразделения для исходной позы и весов
o.modifiers['sub'].show_viewport=True; [setattr(m,'show_viewport',False) for m in o.modifiers if m.type=='ARMATURE']; bpy.context.view_layer.update(); ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m3=ev.to_mesh(); RS=np.array([v.co[:] for v in m3.vertices]); G=np.zeros(len(RS),int); best=np.zeros(len(RS))
for v in m3.vertices:
    for g in v.groups:
        if g.weight>best[v.index]: best[v.index]=g.weight; G[v.index]=g.group
np.savez_compressed(sys.argv[2],P=P.astype('f4'),F=F.astype('i4'),R=RS.astype('f4'),G=G.astype('i1'),names=np.array(names),jk=np.array(list(pos)),jv=np.array(list(pos.values()),dtype='f4'))
print(P.shape,F.shape,names); 
if len(sys.argv)>3:
    n=bpy.data.meshes.new('n'); n.from_pydata(P.tolist(),[],F.tolist()); q=bpy.data.objects.new('q',n); sc.collection.objects.link(q); o.hide_render=True
    for p in n.polygons: p.use_smooth=True
    sc.render.engine='CYCLES'; sc.cycles.samples=12; sc.cycles.use_denoising=True; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=.6
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=2.5; l.rotation_euler=(.9,0,-.6); sc.collection.objects.link(l); cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=1.75; sc.render.resolution_x=600; sc.render.resolution_y=1000; sc.view_settings.view_transform='Standard'
    for i,a in enumerate((0,50)): a=math.radians(a); d=V((math.sin(a),-math.cos(a),0)); cam.location=V((0,0,.82))+d*4; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{sys.argv[3]}/b{i}.png'; bpy.ops.render.render(write_still=True)

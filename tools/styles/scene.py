for o in parts: # живая стойка: бедро в сторону, плечи встречно, подол в движении
    if o['g']=='head': continue
    nm=o.name.split('.')[0]
    for v in o.data.vertices:
        c=v.co; z=c.z; c.x-=.032*math.exp(-((z-.93)/.24)**2); t=min(1,max(0,(z-1.12)/.2)); c.z+=.11*c.x*t
        if nm in('skirt','hem','under','hemlace'): q=max(0,(.95-z)/.3); c.x+=.045*q*q; c.z+=.05*c.x*q
UP=.2 # длинные ноги: ниже подола всё вытягивается, остальное поднимается
def rise(z): t=min(1,max(0,(z-.07)/.53)); return z+UP*t
NK=1.445+UP; BS=.78 if PAPER else 1; HS=1.42 if PAPER else 1.13
for o in parts:
    nm=o.name.split('.')[0]
    for v in o.data.vertices:
        c=v.co
        if o['g']=='head': c.x*=HS; c.y*=HS; c.z=NK*BS+(c.z-1.445)*HS
        else:
            if nm in('feather','arm'): c.x*=.84
            c.z=rise(c.z)*BS
    o.data.update()
root=bpy.data.objects.new('root',None); S.collection.objects.link(root)
for o in parts: o.parent=root
hd=[o for o in parts if o['g']=='head']; hp=bpy.data.objects.new('hp',None); S.collection.objects.link(hp); hp.parent=root; hp.location=(0,0,(NK+.02)*BS)
for o in hd: o.parent=hp; o.matrix_parent_inverse=Matrix.Translation(-hp.location)
hp.rotation_euler=(.05,-.06,-.1 if not PAPER else .05); root.rotation_euler=(0,0,.34)
def area(loc,tgt,size,power,col):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']
if PAPER: area((-.25,-2.2,1.6),(0,0,1.4),.8,9,(1,.84,.84))
else: area((-.5,-1.4,1.95),(0,0,1.77),.22,11,(1,.76,.56))
if PAPER:
    bg.inputs[0].default_value=(.25,.2,.5,1); bg.inputs[1].default_value=.55
    area((-2.4,-2.2,2.2),(0,0,.8),1.2,120,(1,.42,.72)); area((2.6,-1.6,1.6),(0,0,.8),1.4,70,(.3,1,.72)); area((.2,-3.2,.5),(0,0,.7),1.6,42,(.72,.72,1)); area((-1.6,2.2,1.8),(0,0,1),1,210,(.25,1,.55)); area((1.6,2.2,2.2),(0,0,1),1,200,(1,.3,.8))
else:
    bg.inputs[0].default_value=(.16,.14,.3,1); bg.inputs[1].default_value=.5
    area((-1.9,-2.3,3.1),(0,0,1.4),.3,105,(1,.8,.58)); area((2.3,1.5,2.2),(0,0,1.2),.4,190,(.2,.62,1)); area((-2.1,1.7,1.9),(0,0,1.1),.6,200,(1,.36,.34)); area((1.8,-2.6,.6),(0,0,1),2,13,(.5,.45,1)); area((0,-.75,.98),(0,-.1,1.35),.12,2.6,(1,.7,.35))
cm=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cm); S.collection.objects.link(co); S.camera=co; top=0
if VIEW=='full': cm.lens=57 if not PAPER else 63; d=5.3 if not PAPER else 5.0; tz=.95 if not PAPER else .8; co.location=(0,-d,tz+.12); cm.shift_x=-.045 if PAPER else -.03
else: cm.lens=130; d=2.4 if not PAPER else 2.75; tz=1.725 if not PAPER else 1.37; co.location=(0,-d,tz)
co.rotation_euler=(V((0,0,tz))-co.location).to_track_quat('-Z','Y').to_euler()
r=S.render; r.engine='CYCLES'; r.film_transparent=True; r.resolution_x,r.resolution_y=(1150,1500) if VIEW=='full' else (1000,1000); r.resolution_percentage=int(Q*100); S.cycles.samples=24 if Q<1 else 110; S.cycles.use_denoising=True; S.cycles.max_bounces=5; cm.sensor_fit='VERTICAL' if VIEW=='full' else 'AUTO'
S.view_settings.view_transform='Standard' if PAPER else 'AgX'
if not PAPER: S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.35
r.image_settings.color_mode='RGBA'; r.filepath=OUT
print('verts',sum(len(o.data.vertices) for o in parts),'faces',sum(len(o.data.polygons) for o in parts))
bpy.ops.render.render(write_still=True)

if not PAPER: # карта линий: номер детали + нормаль
    m=bpy.data.materials.new('id'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); oi=n.new('ShaderNodeObjectInfo'); g=n.new('ShaderNodeNewGeometry'); sp=n.new('ShaderNodeSeparateXYZ'); cb=n.new('ShaderNodeCombineXYZ'); l.new(g.outputs['Normal'],sp.inputs[0])
    for k in (0,2): a=n.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.5; a.inputs[2].default_value=.5; l.new(sp.outputs[k],a.inputs[0]); l.new(a.outputs[0],cb.inputs[0 if k==0 else 1])
    l.new(oi.outputs['Random'],cb.inputs[2]); l.new(cb.outputs[0],e.inputs[0]); l.new(e.outputs[0],o.inputs[0]); S.view_layers[0].material_override=m; S.view_settings.view_transform='Raw'; S.view_settings.look='None'; S.view_settings.exposure=0; S.cycles.samples=1; S.cycles.use_denoising=False; r.filepath=OUT.replace('.png','_id.png'); bpy.ops.render.render(write_still=True)

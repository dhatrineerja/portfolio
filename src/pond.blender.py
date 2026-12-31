"""blender -b -P lotus.py -- out w h spp hdri rot exposure  open0 [open1 n first step]"""
import bpy,sys,math,random,os
from mathutils import Vector,Matrix
A=sys.argv[sys.argv.index('--')+1:]; OUT,W,HH,SPP,HD,ROT,EXPO=A[0],int(A[1]),int(A[2]),int(A[3]),A[4],float(A[5]),float(A[6]); OPS=[float(x) for x in A[7].split(',')]
H=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; PI=math.pi
def nodes(n):
    m=bpy.data.materials.new(n); m.use_nodes=True; return m,m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
def ramp(N,pts):
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(pts): e.new(.5)
    for x,(p,c) in zip(e,pts): x.position=p; x.color=(*c,1)
    return r
def veined(n,pts,freq,rough,trans,tcol,vein,bump,radial=False):
    """leaf-like skin: colour along u, fine veins across v, light passing through"""
    m,N,L,b=nodes(n); uv=N.new('ShaderNodeUVMap'); s=N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0],s.inputs[0])
    r=ramp(N,pts); L.new(s.outputs[0],r.inputs[0])
    no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=7; no.inputs['Detail'].default_value=5
    a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=freq; L.new(s.outputs[1],a.inputs[0]); k=N.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=1.6; L.new(no.outputs[0],k.inputs[0]); L.new(k.outputs[0],a.inputs[2])
    si=N.new('ShaderNodeMath'); si.operation='SINE'; L.new(a.outputs[0],si.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.55 if not radial else .93; mr.inputs[2].default_value=1; L.new(si.outputs[0],mr.inputs[0])
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; f=N.new('ShaderNodeMath'); f.operation='MULTIPLY'; f.inputs[1].default_value=vein[0]; L.new(mr.outputs[0],f.inputs[0]); L.new(f.outputs[0],mx.inputs[0]); L.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*vein[1],1)
    hs=N.new('ShaderNodeHueSaturation'); mr2=N.new('ShaderNodeMapRange'); mr2.inputs[3].default_value=.8; mr2.inputs[4].default_value=1.2; L.new(no.outputs[0],mr2.inputs[0]); L.new(mr2.outputs[0],hs.inputs['Value']); L.new(mx.outputs[2],hs.inputs['Color'])
    L.new(hs.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=.12
    bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.004; L.new(mr.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    t=N.new('ShaderNodeBsdfTranslucent'); mm=N.new('ShaderNodeMix'); mm.data_type='RGBA'; mm.blend_type='MULTIPLY'; mm.inputs[0].default_value=1; L.new(hs.outputs[0],mm.inputs[6]); mm.inputs[7].default_value=(*tcol,1); L.new(mm.outputs[2],t.inputs[0]); L.new(bu.outputs[0],t.inputs[1])
    ms=N.new('ShaderNodeMixShader'); ms.inputs[0].default_value=trans; L.new(b.outputs[0],ms.inputs[1]); L.new(t.outputs[0],ms.inputs[2]); L.new(ms.outputs[0],N['Material Output'].inputs[0]); return m
PETAL=veined('petal',[(0,(.93,.88,.58)),(.14,(.95,.9,.85)),(.5,(.94,.78,.82)),(.8,(.9,.46,.62)),(1,(.78,.16,.38))],47,.46,.5,(1,.9,.9),(.17,(.8,.3,.48)),.22)
LEAF=veined('leaf',[(0,(.2,.32,.1)),(.06,(.055,.15,.05)),(.7,(.035,.115,.045)),(.96,(.05,.13,.04)),(1,(.16,.17,.05))],21*2*PI,.38,.16,(.9,1.,.3),(.5,(.14,.25,.09)),.6,True)
def plain(n,c,r,tr=0):
    m,N,L,b=nodes(n); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Subsurface Weight'].default_value=tr; b.inputs['Subsurface Radius'].default_value=(.03,.03,.01); return m
STEM=plain('stem',(.13,.22,.06),.5); POD=plain('pod',(.55,.52,.1),.5,.3); SEED=plain('seed',(.3,.36,.07),.4); FIL=plain('fil',(.9,.76,.32),.5,.3); ANT=plain('ant',(.88,.5,.06),.6)
DROP,N,L,b=nodes('drop'); b.inputs['Transmission Weight'].default_value=1; b.inputs['IOR'].default_value=1.33; b.inputs['Roughness'].default_value=0; lp=N.new('ShaderNodeLightPath'); tb=N.new('ShaderNodeBsdfTransparent'); tb.inputs[0].default_value=(.93,.96,.95,1); mm=N.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Shadow Ray'],mm.inputs[0]); L.new(b.outputs[0],mm.inputs[1]); L.new(tb.outputs[0],mm.inputs[2]); L.new(mm.outputs[0],N['Material Output'].inputs[0])
def mesh(n,v,f,m,uv=None,smooth=True):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.materials.append(m)
    if uv:
        l=me.uv_layers.new()
        for p in me.polygons:
            for li,vi in zip(p.loop_indices,p.vertices): l.data[li].uv=uv[vi]
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); return o
rad=math.radians
def petal(L0,Wd,e0,e1,cup,seed,az,base,tip):
    R=random.Random(seed); nu,nv=30,15; v=[];uv=[]; x,z=0,0; p1,p2,p3=R.random()*9,R.random()*9,R.random()*9; tw=(R.random()-.5)*.22; bow=(R.random()-.5)*.16
    for i in range(nu+1):
        u=i/nu; e=e0+(e1-e0)*(u**1.15)+tip*max(0,u-.8)*5*max(0,u-.8)*5
        if i: x+=math.cos(e)*L0/nu; z+=math.sin(e)*L0/nu
        w=Wd*(math.sin(PI*min(1,u**1.28))**.72 if 0<u<1 else 0)+.035*(1-u)
        for j in range(nv+1):
            s=j/nv*2-1; c=cup*(1-.45*u); lift=w*c*s*s; wave=.012*math.sin(u*9+p1+s*2)*abs(s)+.006*math.sin(u*21+p2)*s*s
            mid=-.02*math.exp(-(s*7)**2)*(1-u)
            nx,nz=-math.sin(e),math.cos(e); d=lift+wave+mid; y=s*w*(1-.18*c*s*s)+bow*u*u*L0*.5
            yy=y*math.cos(tw*u)-d*math.sin(tw*u); dd=y*math.sin(tw*u)+d*math.cos(tw*u)
            v.append((base+x+nx*dd,yy,z+nz*dd)); uv.append((u,s))
    f=[(i*(nv+1)+j,(i+1)*(nv+1)+j,(i+1)*(nv+1)+j+1,i*(nv+1)+j+1) for i in range(nu) for j in range(nv)]
    M=Matrix.Rotation(az,4,'Z'); return [tuple(M@Vector(q)) for q in v],f,uv
FH=.62   # flower height above water
flower=[]
def bloom(o):
    for x in flower: me=x.data; bpy.data.objects.remove(x); bpy.data.meshes.remove(me)
    flower.clear(); V=[];F=[];UV=[]; g=0; R=random.Random(4)
    #        n  len  wid  closed(e0,e1)  open(e0,e1)   cup open/closed  base
    rows=[(6,.86,.25,(52,122),(-10,30),.5,.09),(8,1.0,.285,(56,121),(4,40),.56,.085),(8,.98,.28,(60,119),(16,50),.62,.085),(7,.88,.255,(66,116),(26,56),.7,.09),(6,.74,.21,(72,113),(38,64),.8,.1)]
    for r,(n,l,w,c,op,cup,base) in enumerate(rows):
        k=max(0,min(1,(o*1.75-r*.17))); k=k*k*(3-2*k)
        for i in range(n):
            j=lambda a:(R.random()-.5)*a
            e0=c[0]+(op[0]+j(12)-c[0])*k; e1=c[1]+(op[1]+j(16)-c[1])*k+j(3)
            v,f,uv=petal(l*(1+j(.09)),w*(1+j(.1)),rad(e0),rad(e1),1.05+(cup-1.05)*k,r*31+i,2*PI*(i/n)+r*.52+j(.16),base,-rad(10+R.random()*16)*k)
            b=len(V); V+=v; UV+=uv; F+=[tuple(q+b for q in x) for x in f]
    ob=mesh('petals',V,F,PETAL,UV); s=ob.modifiers.new('s','SOLIDIFY'); s.thickness=.0035; ss=ob.modifiers.new('u','SUBSURF'); ss.levels=ss.render_levels=1; ob.location.z=FH; flower.append(ob)
    # filaments
    V=[];F=[];VA=[];FA=[]; op=max(0,min(1,(o-.35)/.6))
    for i in range(210):
        az=i*2.39996; ln=.2+.09*R.random(); e=rad(82-(30+22*R.random())*op); r0=.085+.02*R.random(); d=Vector((math.cos(az),math.sin(az),0)); p=d*r0+Vector((0,0,.03)); pts=[]
        for q in range(6): pts.append(p.copy()); a=e+rad(9*q)*(.4+.8*op); p=p+(d*math.cos(a)+Vector((0,0,1))*math.sin(a))*ln/5
        def tube(pts,rr,V,F):
            b=len(V); sd=Vector((-d.y,d.x,0)); up=Vector((0,0,1)).cross(sd)
            for q,pp in enumerate(pts):
                for h in range(5): t=2*PI*h/5; V.append(tuple(pp+sd*math.cos(t)*rr[q]+(up*.6+Vector((0,0,.8)))*math.sin(t)*rr[q]))
            for q in range(len(pts)-1):
                for h in range(5): F.append((b+q*5+h,b+q*5+(h+1)%5,b+q*5+5+(h+1)%5,b+q*5+5+h))
        tube(pts,[.0032]*6,V,F); dr=(pts[-1]-pts[-2]).normalized(); tube([pts[-1]+dr*.055*t for t in (0,.2,.8,1)],[.003,.0085,.0075,.001],VA,FA)
    for a,b,m in((V,F,FIL),(VA,FA,ANT)): q=mesh('st',a,b,m); q.location.z=FH; q.scale=(.5+.5*op,)*3; flower.append(q)
def lathe(prof,m,n=48,loc=(0,0,0)):
    v=[(r*math.cos(2*PI*i/n),r*math.sin(2*PI*i/n),z) for r,z in prof for i in range(n)]; f=[(a*n+i,a*n+(i+1)%n,(a+1)*n+(i+1)%n,(a+1)*n+i) for a in range(len(prof)-1) for i in range(n)]; o=mesh('l',v,f,m); o.location=loc; return o
podo=lathe([(.05,-.02),(.07,.04),(.1,.12),(.132,.175),(.14,.192),(.132,.203),(.09,.206),(.0001,.204)],POD,loc=(0,0,FH))
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=.0125); sd=bpy.context.object; sd.data.materials.append(SEED); sd.location=(0,0,FH+.206); [setattr(p,'use_smooth',True) for p in sd.data.polygons]
for n,r in((6,.05),(12,.1)):
    for i in range(n): t=2*PI*i/n+r*9; o=sd.copy(); o.location=(r*math.cos(t),r*math.sin(t),FH+.206); sc.collection.objects.link(o)
pods=[]
def stem(p,q,r):
    p,q=Vector(p),Vector(q); bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=(q-p).length,location=(p+q)/2); o=bpy.context.object; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(q-p).to_track_quat('Z','Y'); o.data.materials.append(STEM); return o
stem((.03,.02,-.5),(0,0,FH+.01),.03)
bpy.context.view_layer.update(); podo.location.z=0; pe=bpy.data.objects.new('pe',None); pe.location=(0,0,FH); sc.collection.objects.link(pe); pods.append(pe); podo.parent=pe
for o in list(bpy.data.objects):
    if o.data and o.data==sd.data: o.location.z-=FH; o.parent=pe
leaves=[]
def pad(x,y,z,r,seed,tilt=(0,0),dip=.1,beads=True):
    R=random.Random(seed); nr,na=26,126; p=[R.random()*9 for _ in range(4)]; v=[(0,0,-dip*r)];uv=[(0,0)]
    def hgt(u,t): return r*(-dip*(1-u)**2.2+.035*u*u*math.sin(3*t+p[0])+.028*u**3*math.sin(7*t+p[1])+.012*u**4*math.sin(17*t+p[2])+.012*u*abs(math.sin(10.5*t)))
    for i in range(1,nr+1):
        u=i/nr
        for j in range(na): t=2*PI*j/na; rr=r*u*(1+.03*u*math.sin(5*t+p[3])); v.append((rr*math.cos(t),rr*math.sin(t),hgt(u,t))); uv.append((u,j/na))
    f=[(0,1+j,1+(j+1)%na) for j in range(na)]+[(1+(i-1)*na+j,1+i*na+j,1+i*na+(j+1)%na,1+(i-1)*na+(j+1)%na) for i in range(1,nr) for j in range(na)]
    o=mesh('pad',v,f,LEAF,uv); o.location=(x,y,z); o.rotation_euler=(rad(tilt[0]),rad(tilt[1]),R.random()*6)
    for p_ in o.data.polygons:      # close the seam of the angle coordinate
        us=[o.data.uv_layers[0].data[l].uv[1] for l in p_.loop_indices]
        if max(us)-min(us)>.5:
            for l in p_.loop_indices:
                if o.data.uv_layers[0].data[l].uv[1]<.5: o.data.uv_layers[0].data[l].uv[1]+=1
    if z>.1: stem((x+.05,y,-.5),(x,y,z-dip*r),.022)
    bpy.context.view_layer.update()
    if not beads: return o,hgt,r
    for _ in range(int(15*r)):
        u,t=R.random()**.6*.9,R.random()*2*PI; s=.007+.02*R.random()**2; q=o.matrix_world@Vector((r*u*math.cos(t),r*u*math.sin(t),hgt(u,t)+s*.5)); bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=s,location=q); d=bpy.context.object; d.scale=(1,1,.74); d.data.materials.append(DROP); d.data.polygons.foreach_set('use_smooth',[True]*len(d.data.polygons))
for a in [(-.95,.55,.24,.78,1,(7,-9)),(1.1,.75,.36,.86,2,(9,10)),(-1.0,-.95,.02,.55,3,(0,0),.03),(1.25,-.75,.02,.62,4,(0,0),.03),(-1.7,-2.0,.2,.7,31,(6,-6)),(-1.95,-.1,.02,.72,5,(0,0),.03),(.1,1.9,.5,.95,6,(12,0)),(-2.3,1.9,.42,1.0,7,(10,-8)),(2.4,1.7,.3,.9,8,(8,8)),(2.1,-.3,.02,.6,9,(0,0),.03),(-1.2,3.2,.5,1.1,10,(9,0)),(1.6,3.4,.55,1.1,11,(9,0)),(-3.6,3.6,.4,1.1,12,(9,-6)),(3.8,3.4,.4,1.1,13,(9,6))]: pad(*a[:5],tilt=a[5],dip=a[6] if len(a)>6 else .13)
hero,hh,hr=pad(.12,-1.5,.36,.8,21,tilt=(9,3),dip=.17,beads=False)
def bead(rad_,n=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=n//2,radius=1); d=bpy.context.object; d.data.materials.append(DROP); d.data.polygons.foreach_set('use_smooth',[True]*len(d.data.polygons)); d.parent=hero; d.scale=(rad_,rad_,rad_*.8); return d
RB=random.Random(12); mine=bead(.098,64); crew=[]
for i in range(13):
    a=2*PI*i/13+RB.random()*.2; crew.append((bead(.03+.017*RB.random()),a,RB.random(),.185+.075*(i%2)+.02*RB.random(),.9+.5*RB.random()))
def on_leaf(d,u,t,rr): d.location=(hr*u*math.cos(t),hr*u*math.sin(t),hh(u,t)+rr*.72)
def gather(k):
    on_leaf(mine,.012*math.sin(k*9)*(1-k),1,.098)
    for i,(d,a,l,end,turn) in enumerate(crew):
        q=max(0,min(1,(k*1.5-l*.5))); q=q*q*(3-2*q); u=.93+(end/hr-.93)*q; on_leaf(d,u,a+turn*(1-q),d.scale[0])
m,N,L,b=nodes('water'); b.inputs['Base Color'].default_value=(.006,.012,.012,1); b.inputs['Roughness'].default_value=.03; b.inputs['IOR'].default_value=1.33
no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; no.inputs['Detail'].default_value=3; bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.12; bu.inputs['Distance'].default_value=.05; L.new(no.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(m)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N=w.node_tree.nodes; L=w.node_tree.links; t=N.new('ShaderNodeTexEnvironment'); t.image=bpy.data.images.load(H+'hdr/'+HD+'.hdr'); mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,rad(ROT)); c=N.new('ShaderNodeTexCoord'); L.new(c.outputs['Generated'],mp.inputs[0]); L.new(mp.outputs[0],t.inputs[0]); L.new(t.outputs[0],N['Background'].inputs[0])
def cam_at(k):
    pass
su=bpy.data.lights.new('sun','SUN'); su.energy=4.2; su.angle=rad(1.5); su.color=(1,.72,.42); so=bpy.data.objects.new('sun',su); so.rotation_euler=Vector((-.62,-.75,-.42)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(so)
c=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',c); sc.collection.objects.link(cam); sc.camera=cam
R_=sc.render; R_.engine='CYCLES'; C=sc.cycles; C.samples=SPP; C.use_adaptive_sampling=True; C.adaptive_threshold=.03; C.use_denoising=True; C.max_bounces=8; C.transparent_max_bounces=6; C.caustics_reflective=C.caustics_refractive=False; C.sample_clamp_indirect=5; R_.threads_mode='FIXED'; R_.threads=7; R_.use_persistent_data=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=EXPO; R_.resolution_x,R_.resolution_y=W,HH; R_.image_settings.file_format='JPEG'; R_.image_settings.quality=95
def sm(a,b,x): x=max(0,min(1,(x-a)/(b-a))); return x*x*(3-2*x)
if len(A)>8: n=int(A[8]); JOBS=[(i,i/(n-1)) for i in list(range(0,n,4))+list(range(2,n,4))+list(range(1,n,2))]
else: JOBS=list(enumerate(OPS))
bpy.context.view_layer.update(); LC=hero.matrix_world@Vector((0,0,hh(0,0))); last=None
for i,s_ in JOBS:
    p=H+f'out/{OUT}_{i:03d}.jpg'
    if len(A)>8 and os.path.exists(p): continue
    o=.06+.94*sm(.5,.98,s_)
    if o!=last: bloom(o); last=o
    [setattr(x,'scale',(.5+.5*o,)*3) for x in pods]; gather(sm(.03,.36,s_))
    up=sm(.36,.66,s_); late=sm(.6,1,s_)
    c1=LC+Vector((.18-.1*sm(0,.4,s_),-1.62+.12*sm(0,.4,s_),.98)); t1=LC+Vector((0,.04,.04))
    F=Vector((0,0,FH+.3-.12*late)); a=rad(-97+9*late); el=rad(15+24*late); c2=F+Vector((math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el)))*(5.3+.75*late); t2=F
    cam.location=c1.lerp(c2,up)+Vector((0,0,.25*math.sin(PI*up))); tg=t1.lerp(t2,up); cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler(); c.lens=50+12*up; c.shift_x=-.19+.02*late; c.shift_y=-.0
    c.dof.use_dof=True; c.dof.focus_distance=((t1-c1).length-.05)*(1-up)+((t2-c2).length-.1)*up; c.dof.aperture_fstop=2.6+(-1.4)*up
    R_.filepath=p; bpy.ops.render.render(write_still=True)

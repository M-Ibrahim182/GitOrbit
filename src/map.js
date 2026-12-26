import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {format} from './core.js'
export const palette=['#62e1fd','#ffad6b','#b599ff','#69e7bc','#ff8385','#82aaff','#f6d477','#9fcfff','#da94fc','#f4b489','#84e5e6','#dddbee']
const $=id=>document.getElementById(id),tau=2*Math.PI
const vertex=`
varying vec3 pos,normalV;
void main(){
  pos=position;
  normalV=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment=`
varying vec3 pos,normalV;
uniform vec3 tint;
uniform float seed,time;
uniform bool sun,gas;
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 d=vec2(0.,1.);
 return mix(mix(mix(hash(i),hash(i+d.yxx),f.x),mix(hash(i+d.xyx),hash(i+d.yyx),f.x),f.y),
 mix(mix(hash(i+d.xxy),hash(i+d.yxy),f.x),mix(hash(i+d.xyy),hash(i+d.yyy),f.x),f.y),f.z);
}
float fbm(vec3 p){
 return .5*noise(p)+.27*noise(p*2.13)+.14*noise(p*4.76)+.07*noise(p*9.65)+.035*noise(p*19.5);
}
void main(){
 vec3 n=normalize(normalV);
 float rim=pow(1.-max(n.z,0.),2.35);
 vec3 p=normalize(pos);
 float a=fbm(p*3.+seed+time*.038);
 float b=fbm(p*7.+a*3.+seed);
 if(sun){
  float v=fbm(p*12.+b*6.+time*.09);
  vec3 c=mix(vec3(1.,.34,.04),vec3(1.,.97,.70),smoothstep(.27,.66,v));
  gl_FragColor=vec4(c+rim*vec3(.2,.34,.34),1.);
 }else{
  float bands=fbm(vec3(p.y*16.+a*3.+b,p.z*.9,seed));
  float v=gas?bands:smoothstep(.35,.64,b*.68+a*.32);
  float diffuse=max(0.,dot(n,normalize(vec3(-.72,.63,.52))));
  vec3 albedo=mix(tint*.30,tint*1.55+vec3(.15),v);
  vec3 c=albedo*(.13+diffuse*.97)+tint*rim*.96;
  gl_FragColor=vec4(c+vec3(.022,.025,.066),1.);
 }
}`
function texture(draw,size=256){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
 return new T.CanvasTexture(c)
}
const dustMap=()=>texture((c,s)=>{
 const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2)
 for(const [i,a] of [[0,1],[.18,.66],[.36,.21],[.6,.06],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,s,s)
})
export function createMap(open){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 const host=$('sky'),canvas=renderer.domElement
 host.append(canvas)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-12,12,10,-10,.1,180)
 const controls=new OrbitControls(camera,canvas)
 if(document.body.classList.contains('embedded'))controls.enableZoom=false
 controls.enablePan=false;controls.minZoom=.55;controls.maxZoom=5
 controls.minPolarAngle=.1;controls.maxPolarAngle=1.47
 const axis=new T.Group();scene.add(axis)
 const glow=dustMap(),sphere=new T.SphereGeometry(1,56,36)
 function halo(parent,size,color,opacity){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  sprite.scale.set(size,size,1);parent.add(sprite);return sprite
 }
 let rnd=7329
 function random(){rnd=(Math.imul(1664525,rnd)+1013904223)>>>0;return rnd/4294967296}
 function particles(parent,positions,size,color,opacity){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  parent.add(new T.Points(geo,new T.PointsMaterial({size,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
 }
 for(let j=0;j<3;j++){
  const xyz=[]
  for(let i=0;i<4200/(j+1);i++){
   const p=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize().multiplyScalar(46+random()*14)
   xyz.push(...p.toArray())
  }
  particles(scene,xyz,j===2?2:1,[0x8499e9,0xc9e1ff,0xffffff][j],[.5,.9,.8][j])
 }
 for(let i=0;i<42;i++){
  const h=halo(scene,13+random()*18,i%2?0x3d2477:0x123c72,.11)
  h.position.set(random()*38-19,-12+random()*9,-14+random()*12)
 }
 function planet(radius,color,id){
  const shader=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{
   seed:{value:id*7.75},sun:{value:id<0},time:{value:0},gas:{value:id%2===0},
   tint:{value:new T.Vector3(...color.match(/[0-9a-f]{2}/gi).map(s=>parseInt(s,16)/255))}
  }})
  const obj=new T.Mesh(sphere,shader);obj.scale.setScalar(radius);obj.rotation.z=id*.41
  return obj
 }
 const star=planet(1.14,'#ffbb55',-1)
 scene.add(star)
 halo(scene,11,0xff721d,.78);halo(scene,6,0xffc358,.9)
 const corona=[]
 for(let i=0;i<1200;i++){
  const v=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize().multiplyScalar(1.11+.44*random()**5)
  corona.push(...v.toArray())
 }
 particles(scene,corona,1.5,0xffb34f,.52)
 const orbits=[3.32,5.73,7.88,9.92]
 function circle(parent,r,color,opacity){
  const pts=Array.from({length:256},(_,i)=>new T.Vector3(r*Math.cos(i*tau/256),0,r*Math.sin(i*tau/256)))
  const ring=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}))
  parent.add(ring);return ring
 }
 const tracks=orbits.map(r=>circle(axis,r,0x9dade1,.29))
 const belt=[]
 for(let i=0;i<3100;i++){
  const a=random()*tau,r=6.72+(random()+random()-1)*.4
  belt.push(Math.cos(a)*r,(random()-.5)*.15,Math.sin(a)*r)
 }
 particles(axis,belt,1,0xb3bde3,.41)
 const asteroidBelt=axis.children.at(-1)
 const pointer=new T.Vector2(),ray=new T.Raycaster(),tip=$('tip')
 let objects=[],start,hovered,frame,time=0,last=0
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 function highlight(item){
  hovered=item
  for(const o of objects){
   o.aura.material.opacity=item===o.item ? .95 : .24
   o.label.style.color=item===o.item?palette[o.id]:''
  }
  wake()
 }
 function set(items){
  for(const o of objects){
   axis.remove(o.group);o.ball.material.dispose();o.aura.material.dispose()
   for(const ring of o.rings){ring.material.dispose();ring.geometry.dispose()}
  }
  $('labels').replaceChildren();tip.hidden=true;hovered=null
  const max=items[0]?.size||1
  objects=items.map((item,id)=>{
   const lane=id<2?0:id<5?1:id<9?2:3
   const radius=.235+.685*(item.size/max)**.34
   const angle=[.46,3.61,2.48,4.91,.15,3.28,1.14,5.67,1.99,4.13,2.84,6.15][id]
   const group=new T.Group(),ball=planet(radius,palette[id],id)
   group.add(ball);axis.add(group)
   const aura=halo(group,radius*4.6,palette[id],.24),rings=[]
   if(id===1||id===4){
    const frame=new T.Group();frame.rotation.set(.46,.22,-.3);group.add(frame)
    for(let i=0;i<17;i++)if(i!==11&&i!==12)rings.push(circle(frame,radius*(1.24+.036*i),palette[id],.24+random()*.4))
   }
   const label=document.createElement('button')
   label.textContent=item.name+(item.dir?'/':'')
   label.title=item.path+' · '+format(item.size)
   label.onclick=()=>open(item);label.onmouseenter=()=>highlight(item);label.onmouseleave=()=>highlight(null)
   $('labels').append(label)
   return {id,lane,angle,ball,group,radius,item,aura,label,rings}
  })
  asteroidBelt.visible=items.length>5
  tracks.forEach((t,i)=>t.visible=objects.some(o=>o.lane===i))
  reset()
 }
 function resize(){
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  const outer=orbits[objects.at(-1)?.lane??0]+1.35
  const half=Math.max(outer*h/w,outer*.86,5.1)
  camera.left=-half*w/h;camera.right=-camera.left
  camera.top=half*1.12;camera.bottom=-half*.88
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false);wake()
 }
 function reset(){
  time=0;camera.position.set(0,19,20);camera.zoom=1;controls.update();resize()
 }
 function wake(){if(!frame)frame=requestAnimationFrame(draw)}
 function draw(t){
  frame=0
  if(!paused&&!start&&t-last<32){wake();return}
  if(!paused&&!hovered&&!start)time+=Math.min(.06,(t-last)*.001)
  last=t
  const w=host.clientWidth,h=host.clientHeight,occupied=[]
  star.material.uniforms.time.value=time
  for(const o of objects){
   const r=orbits[o.lane],a=o.angle+time*.034/(1+.45*o.lane)
   o.group.position.set(r*Math.cos(a),0,r*Math.sin(a))
   o.ball.rotation.y=time*.085
   const p=o.group.position.clone().project(camera)
   const x=(p.x+1)*w/2,y=(1-p.y)*h/2+o.radius*h*camera.zoom/(camera.top-camera.bottom)+5
   const half=Math.min(72,o.label.textContent.length*3.7+7)
   const show=x>half&&x<w-half&&y<h-46&&y>8&&!(x<w*.6&&y<112)&&!occupied.some(b=>Math.abs(b.x-x)<b.half+half&&Math.abs(b.y-y)<21)
   o.label.hidden=!show
   if(show){occupied.push({x,y,half});o.label.style.left=x+'px';o.label.style.top=y+'px'}
  }
  renderer.render(scene,camera)
  if(!paused&&!hovered&&!document.hidden)wake()
 }
 function hit(e){
  const r=canvas.getBoundingClientRect()
  pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
  ray.setFromCamera(pointer,camera)
  const mesh=ray.intersectObjects(objects.map(o=>o.ball),false)[0]?.object
  return objects.find(o=>o.ball===mesh)
 }
 canvas.onpointerdown=e=>{start=[e.clientX,e.clientY];tip.hidden=true}
 canvas.onpointermove=e=>{
  if(start||e.pointerType==='touch')return
  const o=hit(e);highlight(o?.item);tip.hidden=!o
  canvas.style.cursor=o?'pointer':'grab'
  if(o){
   tip.textContent=o.item.name+' · '+format(o.item.size)
   tip.style.left=Math.min(host.clientWidth-218,e.offsetX+16)+'px'
   tip.style.top=Math.max(0,e.offsetY-45)+'px'
  }
 }
 canvas.onpointerup=e=>{
  const tap=start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<6
  start=null
  if(tap){const o=hit(e);if(o)open(o.item)}
 }
 canvas.onpointercancel=()=>{start=null}
 canvas.onpointerleave=()=>{highlight(null);tip.hidden=true}
 controls.addEventListener('change',wake)
 function motion(){
  $('motion').textContent=paused?'▶':'Ⅱ'
  $('motion').title=paused?'Resume motion':'Pause motion'
  $('motion').setAttribute('aria-label',$('motion').title);wake()
 }
 $('motion').onclick=()=>{paused=!paused;motion()}
 for(const id of ['plus','minus'])$(id).onclick=()=>{
  camera.zoom=T.MathUtils.clamp(camera.zoom*(id==='plus'?1.25:.8),.55,5);camera.updateProjectionMatrix();wake()
 }
 $('reset').onclick=reset
 new ResizeObserver(resize).observe(host)
 document.addEventListener('visibilitychange',wake)
 motion()
 return {set,highlight}
}

import {describe,updateReadings} from './details.js?v=2'
async function catalog(name){
 const response=await fetch(name+'.json')
 if(!response.ok)throw Error('Не удалось загрузить '+name)
 return response.json()
}
const [physical,observations]=await Promise.all([catalog('physical'),catalog('observations')])
import * as T from './three.module.min.js'
const $=id=>document.getElementById(id), V=T.Vector3, rad=Math.PI/180, AU=149597870.7
const scene=new T.Scene(), camera=new T.PerspectiveCamera(39,1,1e-10,1e6)
// Select sizes before decoding. Resizing an 8K image after loading still allocates its full buffer.
const compact=matchMedia('(pointer: coarse), (max-width: 800px)').matches||navigator.maxTouchPoints>1
const renderer=new T.WebGLRenderer({antialias:!compact,logarithmicDepthBuffer:true})
const canvas=renderer.domElement
document.body.prepend(canvas)
let width=0,height=0,immersive=false
const maxRatio=Math.min(devicePixelRatio,compact?1.5:2)
let pixelRatio=maxRatio,slowFrames=0,fastFrames=0
function adjustResolution(dt){
 // Avoid reallocating the drawing buffer in response to a single slow texture upload.
 slowFrames=dt>.038?slowFrames+1:0
 fastFrames=dt<.021?fastFrames+1:0
 let next=pixelRatio
 if(slowFrames>=24)next=Math.max(Math.min(.75,maxRatio),pixelRatio-.25)
 if(fastFrames>=240)next=Math.min(maxRatio,pixelRatio+.25)
 if(next===pixelRatio)return
 slowFrames=fastFrames=0
 pixelRatio=next
 renderer.setPixelRatio(next)
}
// Use the displayed canvas size for both projection and drawing, independent of GPU resolution.
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h||(w===width&&h===height))return
 const aspect=w/h
 if(width&&!overview&&zoom<target.radius/AU*30){
  const correction=Math.max(1,1.45/aspect)/Math.max(1,1.45/camera.aspect)
  zoom=Math.max(target.radius/AU*1.08,zoom*correction)
  dist=Math.max(target.radius/AU*1.08,dist*correction)
 }
 width=w;height=h
 renderer.setSize(width,height,false)
 camera.aspect=aspect
 camera.updateProjectionMatrix()
}
renderer.setPixelRatio(pixelRatio)
resize()
new ResizeObserver(resize).observe(canvas)
const loader=new T.TextureLoader()
function texture(file,ready){
 const tex=loader.load(file,ready)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=compact?2:8
 return tex
}
scene.background=texture(compact?'mobile/sky.jpg':'maps/8k_stars_milky_way.jpg')
scene.background.mapping=T.EquirectangularReflectionMapping
scene.backgroundIntensity=.72
scene.backgroundRotation.z=.55
const stars=[]
for(let i=0;i<(compact?6000:18000);i++)stars.push(...new V().randomDirection().multiplyScalar(5e5).toArray())
const sky=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:1.35,sizeAttenuation:false,transparent:true,opacity:.72}))
scene.add(sky,new T.AmbientLight(0xcedfff,.095))
const light=new T.DirectionalLight(0xfff7ed,3.8)
scene.add(light)
const names='Солнце Меркурий Венера Земля Марс Юпитер Сатурн Уран Нептун Плутон Луна'.split(' ')
const english='Sun Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune Pluto Moon'.split(' ')
const maps=english.map(name=>observations[name.toLowerCase()])
for(const [i,file] of [[0,'8k_sun'],[3,'8k_earth_daymap'],[8,'2k_neptune']])maps[i].map='maps/'+file+'.jpg'
function bodyTexture(media){
 if(!compact)return media.map
 const name=media.map.split('/').pop().replace(/^[28]k_/,'').replace(/\.png$/,'.jpg')
 return 'mobile/full-'+name
}
const previews='sun mercury venus_atmosphere earth_daymap mars jupiter saturn uranus neptune pluto moon'.split(' ').map(key=>'mobile/'+key+'.jpg')
const radii=[696340,2440,6052,6371,3390,69911,58232,25362,24622,1188,1737]
const periods=[25,58.65,-243,.99727,1.026,.41354,.444,-.718,.671,-6.387,27.322]
const sphere=new T.SphereGeometry(1,compact?96:192,compact?64:128)
const objects=[]
function create(name,media,radius,index){
 const file=previews[index]||(media?.map&&bodyTexture(media))
 const mat=new (index===0?T.MeshBasicMaterial:T.MeshPhongMaterial)({map:file?texture(file):null,...(index===0?{}:{specular:0x090909})})
 const mesh=new T.Mesh(sphere,mat), group=new T.Group()
 group.add(mesh);group.scale.setScalar(radius/AU)
 mesh.rotation.order='ZXY';mesh.rotation.z=([0,0,3,-23,25,3,-27,82,28,58,5][index]||0)*rad
 const label=document.createElement('button')
 label.textContent=name;$('labels').append(label)
 mesh.visible=!!file
 const obj={name,media,radius,index,mesh,group,label,base:mat.map}
 objects.push(obj);scene.add(group)
 label.onclick=()=>focus(obj)
 return obj
}
names.forEach((name,i)=>create(name,maps[i],radii[i],i))
const saturn=objects[6],earth=objects[3]
const ringGeo=new T.RingGeometry(1.14,2.38,512)
for(let i=0;i<ringGeo.attributes.position.count;i++)ringGeo.attributes.uv.setXY(i,i<513?0:1,.5)
const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({map:texture(compact?'mobile/rings.png':'maps/8k_saturn_ring_alpha.png'),transparent:true,side:T.DoubleSide,color:0xe6d5bd}))
ring.rotation.x=Math.PI/2;saturn.mesh.add(ring)
const clouds=new T.Mesh(sphere,new T.MeshPhongMaterial({alphaMap:texture('earth_clouds.jpg'),transparent:true,opacity:.85}))
clouds.scale.setScalar(1.006);earth.mesh.add(clouds)
const night=texture('earth_nightmap.jpg')
earth.mesh.material.onBeforeCompile=s=>{
 s.uniforms.night={value:night}
 s.fragmentShader='uniform sampler2D night;\n'+s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=texture2D(night,vMapUv).rgb*(1.-smoothstep(-.2,.15,dot(normal,directionalLights[0].direction)));\n#include <opaque_fragment>')
}
function glow(obj,color,size){
 const el=document.createElement('canvas');el.width=el.height=512
 const ctx=el.getContext('2d'),g=ctx.createRadialGradient(256,256,0,256,256,256)
 g.addColorStop(0,color);g.addColorStop(1/size,color+'88');g.addColorStop(1,'transparent')
 ctx.fillStyle=g;ctx.fillRect(0,0,512,512)
 const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(el),blending:T.AdditiveBlending,depthWrite:false}))
 sprite.scale.setScalar(size*2);obj.group.add(sprite)
}
glow(objects[0],'#ff8b29',3);glow(earth,'#439dff',1.045)
const terms=[[-.00012452,.06064060,-.35635438,38.35125],[.00025899,-.13434469,.87320147,38.35125],[.00058331,-.97731848,.17689245,7.67025],[-.00041348,.68346318,-.10162547,7.67025]]
function elements(o,d){
 if(o.el){
  const [a,e,i,w,n,m,epoch,rate]=o.el
  return [a,e,i,w,n,m+(d-epoch)*rate]
 }
 const row=planets[o.index-1],t=d/36525,u=Math.max(-50,Math.min(10,t))
 const [a,e,i,L,p,n]=row.slice(0,6).map((v,j)=>v+row[j+6]*u)
 const [b,c,s,f]=terms[o.index-5]||[0,0,0,0]
 return [a,e,i,p-n,n,L-p+b*u*u+c*Math.cos(f*u*rad)+s*Math.sin(f*u*rad)+(t-u)*row[9]]
}
function position([a,e,i,w,n,m],E){
 const M=m*rad
 if(E===undefined){
  if(e<1){
   const q=M-2*Math.PI*Math.round(M/(2*Math.PI))
   E=e>.8?Math.sign(q)*Math.PI:q
   for(let j=0;j<20;j++){
    const correction=(E-e*Math.sin(E)-q)/(1-e*Math.cos(E))
    E-=correction
    if(Math.abs(correction)<1e-12)break
   }
  }else if(e>1){
   E=Math.abs(M)<1?Math.sign(M)*Math.cbrt(6*Math.abs(M)):Math.asinh(M/e)
   for(let j=0;j<30;j++)E-=(e*Math.sinh(E)-E-M)/(e*Math.cosh(E)-1)
  }else E=2*Math.sinh(Math.asinh(1.5*M)/3)
 }
 const x=e===1?a*(1-E*E):a*((e<1?Math.cos(E):Math.cosh(E))-e)
 const y=e===1?2*a*E:Math.abs(a)*Math.sqrt(Math.abs(1-e*e))*(e<1?Math.sin(E):Math.sinh(E))
 // Rotate from the orbital plane without constructing three temporary quaternions.
 const u=x*Math.cos(w*rad)-y*Math.sin(w*rad),v=x*Math.sin(w*rad)+y*Math.cos(w*rad)
 const z=v*Math.cos(i*rad)
 return new V(u*Math.cos(n*rad)-z*Math.sin(n*rad),v*Math.sin(i*rad),-u*Math.sin(n*rad)-z*Math.cos(n*rad))
}
function satellite(o,[parent,name,epoch,a,e,w,m,i,n,P]){
 o.parent=objects[english.indexOf(parent)]
 const [y,mo,day]=epoch.split('-').map(Number)
 o.el=[a/AU,+e,+i,+w,+n,+m,(Date.UTC(y,mo-1,1)-Date.UTC(2000,0,1,12))/86400000+day-1,360/Math.abs(P)]
}
satellite(objects[10],moons[0])
objects[9].el=[39.5886294,.25183788,17.14771,113.709,110.29238,38.6836635,6043.5,.9856076686/39.5886294**1.5]
const localNames={Moon:'Луна',Titan:'Титан',Rhea:'Рея',Dione:'Диона',Tethys:'Тефия',Iapetus:'Япет',Mimas:'Мимас',Enceladus:'Энцелад',Hyperion:'Гиперион',Phoebe:'Феба',Pan:'Пан',Atlas:'Атлас',Prometheus:'Прометей',Pandora:'Пандора',Janus:'Янус',Epimetheus:'Эпиметей',Phobos:'Фобос',Deimos:'Деймос',Io:'Ио',Europa:'Европа',Ganymede:'Ганимед',Callisto:'Каллисто',Titania:'Титания',Ariel:'Ариэль',Umbriel:'Умбриэль',Oberon:'Оберон',Miranda:'Миранда',Triton:'Тритон',Nereid:'Нереида',Charon:'Харон',Styx:'Стикс',Nix:'Никта',Kerberos:'Кербер',Hydra:'Гидра'}
function visitMoon(row){
 const name=row[1]
 if(name==='Moon')return focus(objects[10])
 const o=custom(localNames[name]||name,physical[name]?.[0]/2||20,observations[name.toLowerCase()])
 if(name==='Titan')o.mesh.material.color.set(0xffe6c6)
 o.key=name
 satellite(o,row)
 focus(o)
}
let family=[],familyRange=0
function setupFamily(o){
 $('family').replaceChildren()
 $('moonLabels').replaceChildren()
 family=[];familyRange=0
 if(overview)return
 function control(text,action){
  const button=document.createElement('button')
  button.textContent=text;button.onclick=action;$('family').append(button)
  return button
 }
 if(o.parent){
  control('← '+o.parent.name,()=>focus(o.parent))
  return
 }
 const rows=moons.filter(row=>row[0]===english[o.index])
 rows.sort((a,b)=>(physical[b[1]]?.[0]||0)-(physical[a[1]]?.[0]||0))
 if(!rows.length)return
 const major=rows.filter(row=>physical[row[1]]?.[0]>=350).slice(0,7)
 if(!major.length)major.push(...rows.slice(0,2))
 const extent=Math.max(...major.map(row=>+row[3]*(1+Number(row[4]))))/AU
 familyRange=Math.max(30*o.radius/AU,extent*12)
 const overviewButton=control('◎  Спутники · '+rows.length,()=>{
  zoom=extent*5.2*Math.max(1,1.3/camera.aspect)
  familyRange=Math.max(familyRange,zoom*1.1)
  pitch=1.13
 })
 overviewButton.title='Показать орбиты крупных спутников'
 const list=document.createElement('select')
 list.setAttribute('aria-label','Перейти к спутнику')
 list.add(new Option('Все спутники',''))
 $('family').append(list)
 family=rows.map((row,j)=>{
  const name=localNames[row[1]]||row[1]
  list.add(new Option(name,String(j)))
  const button=document.createElement('button')
  button.title=name;button.setAttribute('aria-label',name)
  const label=document.createElement('span')
  label.textContent=name;button.append(label)
  button.onclick=()=>visitMoon(row)
  $('moonLabels').append(button)
  const moon={button,label,major:major.includes(row),radius:(physical[row[1]]?.[0]/2||20)/AU}
  satellite(moon,row)
  return moon
 })
 list.onchange=()=>{if(list.value!=='')visitMoon(rows[Number(list.value)])}
 for(const row of rows.slice(0,4))control(localNames[row[1]]||row[1],()=>visitMoon(row))
}
const screen=new V(),eye=new V(),ray=new V()
function renderFamily(close){
 const show=close&&family.length>0
 if($('moonLabels').hidden===show)$('moonLabels').hidden=!show
 if(!show)return
 const center=target.group.position
 eye.subVectors(camera.position,center)
 const taken=[]
 const top=immersive?12:document.querySelector('header').getBoundingClientRect().bottom+12
 const bottom=immersive?height-12:document.querySelector('footer').getBoundingClientRect().top-12
 const card=(immersive?$('full'):$('description')).getBoundingClientRect()
 for(const moon of family){
  const p=moonPoint(moon,position(elements(moon,d)))
  const {button,label,radius}=moon
  const projected=screen.copy(p).add(center).project(camera)
  const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2
  ray.subVectors(p,eye)
  const t=-eye.dot(ray)/ray.lengthSq()
  const behind=t>0&&t<1&&ray.multiplyScalar(t).add(eye).lengthSq()<(target.radius/AU)**2
  const hidden=behind||projected.z< -1||projected.z>1||x<6||x>width-6||y<top||y>bottom||(x>card.left-8&&x<card.right+8&&y>card.top-8&&y<card.bottom+8)
  if(button.hidden!==hidden)button.hidden=hidden
  if(hidden)continue
  const showName=!(immersive&&y<card.bottom+12&&x>card.left-110)&&taken.length<10&&x<width-110&&!taken.some(([u,v])=>Math.abs(u-x)<100&&Math.abs(v-y)<23)
  if(label.hidden===showName)label.hidden=!showName
  if(showName)taken.push([x,y])
  const pixels=radius*height/(Math.tan(camera.fov*rad/2)*p.distanceTo(eye))
  button.style.cssText='left:'+x+'px;top:'+y+'px;--dia:'+Math.max(5,pixels)+'px'
 }
}

const today=()=>Date.now()/86400000-10957.5
let d=today(),target,dist=1,zoom=1,yaw=0,pitch=.3,overview=false,comparison,stopAt,playing=true,dir=1,orbit=true,lastOrbit=Infinity
const travel=new V(),aim=new V(),lines=new T.Group()
scene.add(lines)
// The inner moons use the displayed equator as an approximation of the local Laplace plane.
const poleAxis=new V(0,0,1)
function moonPoint(o,p){
 if(o.parent&&o.parent!==earth&&o.el[0]*AU<70*o.parent.radius)p.applyAxisAngle(poleAxis,o.parent.mesh.rotation.z)
 return p
}
function drawOrbit(o,time,color,opacity){
 const el=elements(o,time),pts=[]
 if(comparison && comparison.gain!==1){
  // Compare radius at identical true longitude in each orbital plane.
  const ref=elements(o,comparison.a)
  function radius([a,e,i,w,n],angle){return a*(1-e*e)/(1+e*Math.cos(angle-(w+n)*rad))}
  for(let j=0;j<=512;j++){
   const angle=j*Math.PI/256,base=radius(ref,angle)
   const r=base+comparison.gain*(radius(el,angle)-base)
   pts.push(new V(r*Math.cos(angle),0,-r*Math.sin(angle)))
  }
 }else
 for(let j=0;j<=512;j++)pts.push(moonPoint(o,position(el,el[1]<1?j*Math.PI/256:(j-256)/80)))
 const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color,transparent:true,opacity}))
 line.userData.body=o;lines.add(line)
}
function rebuild(){
 for(const l of [...lines.children]){lines.remove(l);l.geometry.dispose();l.material.dispose()}
 if(comparison){
  for(const o of comparison.list)for(let k=0;k<=4;k++)drawOrbit(o,comparison.a+(comparison.b-comparison.a)*k/4,k===0?0xffbe61:k===4?0x58dbff:0x9ba5c1,k===0||k===4?1:.32)
 }else for(const o of objects.slice(1))drawOrbit(o,d,o===target?0xffbd72:0x99b3ce,o===target?.85:.45)
 for(const moon of family)if(moon.major)drawOrbit(moon,d,0xaccfe8,.26)
 lastOrbit=d
}
function updatePositions(){
 for(const o of objects.slice(1)){
  o.group.position.copy(moonPoint(o,position(elements(o,d))))
  if(o.parent)o.group.position.add(o.parent.group.position)
  o.mesh.rotation.y=(d%(periods[o.index]||1))*2*Math.PI/(periods[o.index]||1)
 }
}
function mobilePanel(id){
 document.body.dataset.panel=id
 for(const button of $('mobileBar').children)button.setAttribute('aria-expanded',String(button.id===id))
}
for(const button of $('mobileBar').children){
 button.onclick=()=>mobilePanel(document.body.dataset.panel===button.id?'':button.id)
}
$('fold').onclick=()=>{
 const folded=document.querySelector('main').classList.toggle('folded')
 $('fold').setAttribute('aria-expanded',String(!folded))
}
let readingsAt=-Infinity
function info(){
 readingsAt=-Infinity
 const o=target,i=o.index
 $('kind').textContent=overview?'Гелиоцентрический вид':i===0?'Звезда':o.parent?'Спутник · '+o.parent.name:i===9?'Карликовая планета':i>10?o.type:['','','','Каменистая планета','','Газовый гигант','Газовый гигант','Ледяной гигант','Ледяной гигант'][i]||'Каменистая планета'
 document.querySelector('h1').textContent=overview?'':o.name
 if(!overview){
  describe(o,o.key||english[i]||o.name,physical,i?elements(o,d):null)
  const panel=$('observation')
  panel.replaceChildren()
  if(!o.mesh.visible){
   if(o.media?.photo){
    const link=document.createElement('a'),image=new Image()
    link.href=image.src=o.media.photo;link.target='_blank';link.rel='noopener'
    image.alt=o.name;link.append(image);panel.append(link)
   }
   const caption=document.createElement('p')
   caption.textContent=o.media?.photo?'Снимок наблюдения · '+o.name:'Для этого тела в каталоге нет снимка или карты'
   panel.append(caption)
  }
 }
 document.querySelectorAll('nav button[data-index]').forEach((b,j)=>b.classList.toggle('on',j===i&&!overview))
}
function focus(o,wide=false){
 if(document.body.dataset.panel==='controls'||wide)mobilePanel('')
 $('about').querySelector('span').textContent=o.name
 comparison=null;overview=wide;target=o
 inBelt=false;beltButton.classList.remove('on');tip.hidden=true;renderer.domElement.style.cursor=''
 updatePositions()
 travel.copy(aim).sub(o.group.position)
 const v=o.group.position
 yaw=o.index?Math.atan2(-v.x,-v.z)+.68:0;pitch=wide?.85:o===saturn?(Math.sin(yaw)>0?.23:.62):.28
 zoom=wide?139:o.radius/AU*(o===saturn?6.6:5.25)*Math.max(1,1.45/camera.aspect)
 for(const x of objects)if(x!==o&&x.high){x.high.dispose();x.high=null;x.mesh.material.map=x.base}
 if(!wide&&o.index<11&&!o.high){
  // Keep the preview on screen until the full texture is actually decoded.
  const next=texture(bodyTexture(o.media),()=>{if(o.high===next)o.mesh.material.map=next})
  o.high=next
 }
 setupFamily(o);info();rebuild()
}
for(const o of objects){
 const b=document.createElement('button')
 b.dataset.index=o.index
 b.innerHTML='<i style="background-image:url('+previews[o.index]+')"></i>'+o.name
 b.onclick=()=>focus(o);document.querySelector('nav').append(b)
}
const pointers=new Map()
const beltButton=document.createElement('button')
beltButton.innerHTML='<i style="background:radial-gradient(ellipse,transparent 30%,#c3996c 36%,transparent 42%,#ead4ad 49%,transparent 57%);transform:rotate(-25deg) scaleY(.65);box-shadow:none"></i>Пояс'
beltButton.title='Главный пояс астероидов'
document.querySelector('nav').insertBefore(beltButton,document.querySelector('nav').children[5])
let beltRows,beltData,points,belt,beltRequest,beltFailed=false,lastBeltUpdate=-Infinity
async function loadBelt(){
 beltRows=await catalog('belt')
 beltData=beltRows.map(row=>{
  const [,a,e,,, ,m,epoch]=row
  const l=row.slice(1,7)
  // Basis vectors for eccentric anomaly in each asteroid's own orbital plane.
  const x=position(l,0).multiplyScalar(1/(1-e))
  const y=position(l,Math.PI/2).addScaledVector(x,e)
  return {x,y,e,m:m*rad,epoch,rate:rad*.9856076686/a**1.5}
 })
 points=new T.Float32BufferAttribute(new Float32Array(3*beltRows.length),3)
 belt=new T.Points(new T.BufferGeometry().setAttribute('position',points),new T.PointsMaterial({color:0xffd5a1,sizeAttenuation:false,transparent:true,opacity:.76}))
 belt.frustumCulled=false
 scene.add(belt)
}
let inBelt=false,lastBelt=Infinity,press
const pick=new V()
const tip=document.createElement('span')
tip.style.cssText='position:fixed;pointer-events:none;background:#101624ee;padding:7px 10px;border-radius:8px;color:#ffda99'
document.body.append(tip);tip.hidden=true
function updateBelt(close,now){
 const show=!comparison&&!close&&(inBelt||dist>1&&dist<180&&zoom>1)
 if(!belt){
  if(show)beltRequest??=loadBelt().catch(()=>{beltFailed=true})
  return
 }
 belt.visible=show
 if(!belt.visible)return
 belt.material.size=inBelt?2.3:1.15
 belt.material.opacity=inBelt?.78:Math.min(.48,8/dist)
 if(Math.abs(d-lastBelt)<.002||(playing&&now-lastBeltUpdate<32))return
 lastBeltUpdate=now
 lastBelt=d
 for(let j=0;j<beltData.length;j++){
  const {x,y,e,m,epoch,rate}=beltData[j],M=(m+(d-epoch)*rate)%(2*Math.PI)
  let E=M
  for(let k=0;k<5;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E))
  pick.copy(x).multiplyScalar(Math.cos(E)-e).addScaledVector(y,Math.sin(E))
  points.setXYZ(j,pick.x,pick.y,pick.z)
 }
 points.needsUpdate=true
}
function nearest(e){
 if(!belt?.visible)return -1
 let best=81,index=-1
 for(let j=0;j<points.count;j++){
  pick.fromBufferAttribute(points,j).project(camera)
  if(pick.z>1||pick.z< -1)continue
  const dx=(pick.x+1)*width/2-e.clientX,dy=(1-pick.y)*height/2-e.clientY
  const r=dx*dx+dy*dy
  if(r<best){best=r;index=j}
 }
 return index
}
function showBelt(){
 if(beltFailed){beltRequest=null;beltFailed=false}
 focus(objects[0],true);inBelt=true
 pitch=1.16;zoom=16*Math.max(1,1/camera.aspect)
 beltButton.classList.add('on')
}
beltButton.onclick=showBelt
canvas.addEventListener('pointerdown',e=>{press=[e.clientX,e.clientY];tip.hidden=true})
canvas.addEventListener('pointermove',e=>{
 tip.hidden=true
 if(immersive||!inBelt||experimentView||e.buttons)return
 const j=nearest(e)
 canvas.style.cursor=j>=0?'pointer':'grab'
 if(j<0)return
 tip.textContent=beltRows[j][0]
 tip.style.left=Math.min(e.clientX+13,width-165)+'px';tip.style.top=e.clientY+15+'px'
 tip.hidden=false
})
canvas.addEventListener('pointerleave',()=>tip.hidden=true)
canvas.addEventListener('click',e=>{
 if(immersive||!inBelt||experimentView||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5)return
 const j=nearest(e)
 if(j>=0)selectMinor(beltRows[j])
})

focus(saturn);travel.set(0,0,0);aim.copy(target.group.position);dist=zoom

function scale(f){if(experimentView)return experimentView.scale(f);zoom=Math.max(target.radius/AU*1.08,Math.min(1e5,zoom*f))}
canvas.onwheel=e=>scale(Math.exp(e.deltaY*.002))
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.onpointermove=e=>{
 const prev=pointers.get(e.pointerId)
 if(!prev)return
 const gap=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 const before=pointers.size===2?gap():0
 pointers.set(e.pointerId,e)
 if(before)scale(before/Math.max(1,gap()))
 else{yaw-=(e.x-prev.x)*.006;pitch=Math.max(-1.56,Math.min(1.56,pitch+(e.y-prev.y)*.006))}
}
$('plus').onclick=()=>scale(.6);$('minus').onclick=()=>scale(1.65)
$('center').onclick=()=>focus(target)
$('overview').onclick=()=>focus(objects[0],true)
function setImmersive(active){
 immersive=active
 document.body.classList.toggle('immersive',active)
 tip.hidden=true
 const button=$('full')
 button.title=active?'Вернуться к обычному виду':'Полный экран'
 button.setAttribute('aria-label',button.title)
 button.setAttribute('aria-pressed',String(active))
}
$('full').onclick=()=>{
 setImmersive(!immersive)
 if(!immersive&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 else if(immersive&&document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{})
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)setImmersive(false)})
document.addEventListener('keydown',e=>{if(immersive&&e.key==='Escape')$('full').click()})
$('help').onclick=()=>$('info').showModal()
$('paths').onclick=()=>{orbit=!orbit;$('paths').classList.toggle('on',orbit)}
function play(state){playing=state;$('play').textContent=state?'Ⅱ':'▶'}
function direction(sign){
 dir=sign;play(true);$('back').classList.toggle('on',sign<0);$('forward').classList.toggle('on',sign>0)
}
$('play').onclick=()=>play(!playing)
$('back').onclick=()=>{stopAt=null;direction(-1)}
$('forward').onclick=()=>{stopAt=null;direction(1)}
window.onkeydown=e=>{if(e.code==='Space'&&!document.querySelector('dialog[open]')&&!['INPUT','SELECT'].includes(document.activeElement.tagName)&&document.activeElement!==$('full')&&!$('mobileBar').contains(document.activeElement)){e.preventDefault();experimentView?experimentView.toggle():$('play').click()}}
function reset(t){d=t;stopAt=null;if(comparison)focus(objects[0],true)}
$('now').onclick=()=>{reset(today());$('speed').selectedIndex=0;direction(1)}
let anchor
$('slider').oninput=e=>{anchor??=d;play(false);reset(anchor+(+e.target.value))}
$('slider').onchange=e=>{anchor=null;e.target.value=0}
$('date').onclick=()=>{$('year').value=Math.floor(2000+d/365.25);$('jump').showModal()}
function time(y){return y>=-270000&&y<=275000?Date.parse((y<0?'-':'+')+String(Math.abs(y)).padStart(6,'0')+'-01-01T00:00:00Z')/86400000-10957.5:(y-2000)*365.25}
$('go').onclick=()=>{const t=time($('year').valueAsNumber);if(Number.isFinite(t)){reset(t);play(false);$('jump').close()}}
$('which').add(new Option('Все планеты',0))
names.slice(1,9).forEach((n,j)=>$('which').add(new Option(n,j+1)))
$('compare').onclick=()=>{$('which').selectedIndex=target.index<=8?target.index:0;$('panel').showModal()}
function interval(run){
 const a=time($('start').valueAsNumber),b=time($('end').valueAsNumber),i=+$('which').value
 if(!Number.isFinite(a+b)||a===b)return
 $('panel').close();reset(a)
 focus(objects[0],true)
 const list=i?[objects[i]]:objects.slice(1,9)
 zoom=elements(list.at(-1),a)[0]*4.8*Math.max(1,1/camera.aspect);pitch=1.42
 if(!orbit)$('paths').click()
 if(run){stopAt=b;direction(Math.sign(b-a));$('speed').selectedIndex=Math.max(2,Math.min(7,Math.ceil(Math.log10(Math.abs(b-a)/3652.5))+4))}
 else{play(false);comparison={a,b,list,gain:+$('gain').value};rebuild()}
}
$('show').onclick=()=>interval(false);$('run').onclick=()=>interval(true)
function selectMinor([name,a,e,i,w,n,m,epoch,k,properties]){
   const designation=k===0?name.split(' ')[0]:k===2?name.split('/')[0].replace(/\s*\(.*/, ''):name
   if(designation==='134340')return focus(objects[9])
   const label=k===2?name.split('/')[1]:name.split(' ').at(-1)
   const key=label?.toLowerCase()
   const r=({ceres:470,eris:1163,makemake:715,haumea:780})[key]
   const o=custom(name,physical[label]?.[0]/2||properties?.[0]/2||r||(({apophis:.17,vesta:263,pallas:256,juno:117})[key]||5),observations[designation.toLowerCase()])
   o.properties=properties;o.key=label;o.designation=designation;o.comet=k===2
   o.el=[a,e,i,w,n,m,epoch,.9856076686/Math.abs(a)**1.5/(e===1?Math.SQRT2:1)]
   o.type=k===2?'Комета':r?'Карликовая планета':'Астероид'
   focus(o)
}
let pending,extra
function result(name,action){
 const b=document.createElement('button');b.textContent=name
 b.onclick=()=>{$('results').replaceChildren();$('search').value='';action()}
 $('results').append(b)
}
// The local meshes contain a vertex count, eight floats per vertex (XYZ, normal, UV), then triangle indices.
async function attachShape(o){
 const response=await fetch(o.media.mesh)
 if(!response.ok)throw Error('Не удалось загрузить модель '+o.name)
 const bytes=await response.arrayBuffer()
 if(o!==extra)return
 const count=new Uint32Array(bytes,0,1)[0]
 const data=new T.InterleavedBuffer(new Float32Array(bytes,4,count*8),8)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geometry.setAttribute('normal',new T.InterleavedBufferAttribute(data,3,3))
 geometry.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,6))
 geometry.setIndex(new T.BufferAttribute(new Uint32Array(bytes,4+count*32),1))
 geometry.center()
 geometry.computeBoundingSphere()
 geometry.scale(...Array(3).fill(1/geometry.boundingSphere.radius))
 o.mesh.geometry=geometry
 o.mesh.material.color.multiplyScalar(o.media.exposure)
 o.base.flipY=false
 o.base.needsUpdate=true
}
function custom(name,r,media){
 if(extra){if(extra.mesh.geometry!==sphere)extra.mesh.geometry.dispose();scene.remove(extra.group);extra.label.remove();extra.mesh.material.dispose();extra.base?.dispose();extra.high?.dispose();objects.pop()}
 extra=create(name,media,r,11)
 if(media?.mesh)attachShape(extra).catch(error=>console.error(error))
 return extra
}
$('search').oninput=()=>{
 clearTimeout(pending);$('results').replaceChildren()
 const raw=$('search').value.trim().toLowerCase()
 const q=({'титан':'titan','европа':'europa','ио':'io','ганимед':'ganymede','фобос':'phobos','деймос':'deimos','тритон':'triton','энцелад':'enceladus'})[raw]||raw
 if(!q)return
 if('пояс астероидов'.includes(q))result('Главный пояс астероидов',showBelt)
 names.forEach((n,i)=>{if((n+' '+english[i]).toLowerCase().includes(q))result(n,()=>focus(objects[i]))})
 for(const row of moons.slice(1).filter(x=>x[1].toLowerCase().includes(q)||localNames[x[1]]?.toLowerCase().includes(raw)).slice(0,20))result((localNames[row[1]]||row[1])+' · '+names[english.indexOf(row[0])],()=>visitMoon(row))
 pending=setTimeout(async()=>{
  const term=({'веста':'vesta','паллада':'pallas','юнона':'juno','церера':'ceres','эрида':'eris','макемаке':'makemake','хаумеа':'haumea','галлея':'1p/halley','апофис':'apophis','бенну':'bennu','рюгу':'ryugu','итокава':'itokawa','эрос':'eros','чурюмова-герасименко':'67p/','аррокот':'arrokoth','комета галлея':'1p/halley'})[q]||q
  const exact=({'eris':'136199','makemake':'136472','haumea':'136108','pallas':'2','juno':'3','eros':'433','vesta':'4','ceres':'1','bennu':'101955','ryugu':'162173','itokawa':'25143','apophis':'99942','halley':'1p/halley','arrokoth':'486958'})[term]
  const rows=await(await fetch('/search?'+encodeURIComponent(exact||term))).json()
  if($('search').value.trim().toLowerCase()!==raw)return
  for(const row of rows)result(row[0],()=>selectMinor(row))
  if(!$('results').children.length)$('results').textContent='Нет совпадений'
 },250)
}
canvas.addEventListener('pointerdown',()=>{$('results').replaceChildren();$('search').value=''})
const dates=[undefined,'short'].map(era=>new Intl.DateTimeFormat('ru',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC',era}))
let last=performance.now(),lastMinute,lastFamily=-Infinity
function frame(now){
 const idle=!playing&&!experimentView&&!pointers.size&&travel.lengthSq()===0&&Math.abs(dist-zoom)<zoom*1e-4
 if(idle&&now-last<90){requestAnimationFrame(frame);return}
 const dt=Math.min(.5,(now-last)/1000);last=now
 if(!idle)adjustResolution(dt)
 if(experimentView){experimentView.draw(renderer,dt,yaw,pitch,width,height,immersive);requestAnimationFrame(frame);return}
 if(playing){if(comparison)focus(objects[0],true);d+=dt*dir*Number($('speed').value)}
 if(stopAt!=null&&(d-stopAt)*dir>=0){d=stopAt;stopAt=null;play(false)}
 const minute=Math.floor(d*1440)
 if(minute!==lastMinute){
  lastMinute=minute
  const date=new Date((d+10957.5)*86400000)
  $('date').textContent=isNaN(date)?Math.floor(d/365.25+2000)+' г.':dates[Number(date.getUTCFullYear()<1)].format(date)+' UTC'
 }
 const outside=t=>t< -1826250||t>365615
 let hint=(comparison?'Δr ×'+comparison.gain+'  ·  '+Math.round(2000+comparison.a/365.25)+' → '+Math.round(2000+comparison.b/365.25)+' г.  ·  '+comparison.list.map(o=>o.name+' Δe '+(elements(o,comparison.b)[1]-elements(o,comparison.a)[1]).toFixed(6)).join('  ·  '):'')+((outside(d)||comparison&&outside(comparison.b))?'  Условное движение за пределами модели JPL. Прошлое не восстановлено.':'')
 updatePositions()
 if(!comparison&&orbit&&Math.abs(lastOrbit-d)>3652)rebuild()

 travel.multiplyScalar(Math.exp(-dt*17))
 if(travel.length()<zoom*.001)travel.set(0,0,0)
 aim.copy(target.group.position).add(travel)
 dist+=(1-Math.exp(-dt*13))*(zoom-dist)
 const close=!overview&&dist<Math.max(familyRange,target.radius/AU*30)
 lines.visible=orbit
 if(close&&target.index&&now-readingsAt>150&&$('facts').getClientRects().length){
  updateReadings(target,elements(target,d));readingsAt=now
 }
 updateBelt(close,now)
 if(inBelt)hint=beltFailed?'Не удалось загрузить пояс. Нажмите «Пояс» ещё раз.':belt?'Главный пояс · 11 118 тел из каталога JPL · Нажмите на точку для подлёта. '+hint:'Загрузка пояса…'
 if($('hint').textContent!==hint)$('hint').textContent=hint
 if(!close&&document.body.dataset.panel==='about')mobilePanel('')
 if($('about').hidden===close)$('about').hidden=!close
 if($('description').hidden===close)$('description').hidden=!close
 const hidePhoto=!close||target.mesh.visible
 if($('observation').hidden!==hidePhoto)$('observation').hidden=hidePhoto
 const distance=immersive&&close&&compact&&!family.length?Math.max(target.radius/AU*1.08,dist*.62):dist
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(aim)
 camera.lookAt(aim)
 camera.setViewOffset(width,height,!immersive&&close&&width>800?-width*.105:0,immersive?0:height*.055,width,height)
 camera.updateMatrixWorld()
 sky.position.copy(camera.position)
 light.position.copy(target.group.position).normalize().negate()
 if(!target.index)light.position.set(1,1,1)
 if(!close||pointers.size||now-lastFamily>=32){
  renderFamily(close)
  lastFamily=now
 }
 for(const o of objects)if(o.parent)o.group.visible=!(close&&target===o.parent)
 const taken=[]
 for(const o of objects){
  if(close||immersive){if(!o.label.hidden)o.label.hidden=true;continue}
  const pos=o.group.position.clone().project(camera)
  const x=(pos.x+1)*width/2,y=(1-pos.y)*height/2
  const visible=!close&&pos.z<1&&pos.z> -1&&x>0&&x<width-45&&y>95&&y<height-172&&!taken.some(([u,v])=>Math.abs(x-u)<73&&Math.abs(y-v)<23)&&(!comparison||comparison.list.includes(o)||!o.index)
  if(o.label.hidden===visible)o.label.hidden=!visible
  if(visible){taken.push([x,y]);o.label.style.left=x+'px';o.label.style.top=y+'px'}
 }
 for(const l of lines.children){
  const o=l.userData.body
  if(o.parent)l.position.copy(o.parent.group.position)
  l.visible=o.major?close:!close && (!o.parent || dist<.1)
 }
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
import {simulate} from './run.js'
import {playback} from './view.js?v=3'
import {pair,GM} from './gravity.js'
let experimentView
$('experiments').onclick=()=>$('experiment').showModal()
function coordinates(o,t){
 return position(elements(o,t)).multiplyScalar(AU)
}
function state(o){
 const p=coordinates(o,0)
 const v=coordinates(o,.001).sub(coordinates(o,-.001)).divideScalar(172.8)
 return {p,v,mu:GM[o.index]}
}
function begin(bodies,breakup){
 const ra=breakup?950:6170,rb=breakup?550:3390
 const origin=breakup?{p:new V(2.7*AU,0,0),v:new V(0,0,-Math.sqrt(GM[0]/(2.7*AU)))}:state(earth)
 const radial=origin.p.clone().normalize(),axis=new V(-radial.z,0,radial.x).normalize()
 const separation=axis.clone().multiplyScalar(breakup?55000:80000).addScaledVector(radial,breakup?0:12000)
 const [a,b]=pair(origin,breakup?2000:GM[3]+GM[10]-GM[4],breakup?500:GM[4],separation,axis.multiplyScalar(breakup?-12:-5))
 const run=simulate(bodies,a,b,ra,rb,breakup)
 $('status').textContent='Гипотеза · '+(bodies.length+2)+' тел'+(breakup?' → 43 тела':'')
 const old=[yaw,pitch]
 yaw=Math.atan2(-radial.x,-radial.z)+.28;pitch=.25
 experimentView=playback(run,ra,rb,scene)
 $('title').textContent=breakup?'Фаэтон':'Тейя'

 $('assumptions').textContent=breakup?'Фаэтон и ударное тело на расстоянии 2,7 а. е. от Солнца. Радиусы 950 и 550 км, отношение масс 4 к 1. Начальная скорость сближения 12 км/с. Условное дробление при контакте. На разрушение и разлёт отведено 40% энергии удара.':'Крупное тело — протоземля, меньшее — Тейя. Начальная скорость 5 км/с, поперечное смещение 12 000 км. Масса Тейи равна массе Марса. Расчёт до касания, без готовой Луны.'
 $('assumptions').textContent+=' Цвета различают тела в расчёте. Реальных снимков этих тел нет.'
 $('experiment').close()
 document.body.classList.add('experiment')
 $('lab').hidden=$('transport').hidden=false
 $('leave').onclick=()=>{
  experimentView.dispose();experimentView=null
  ;[yaw,pitch]=old
  $('lab').hidden=$('transport').hidden=true
  document.body.classList.remove('experiment')
 }
}
for(const button of document.querySelectorAll('[data-mode]'))button.onclick=()=>{
 const breakup=button.dataset.mode==='phaethon'
 const bodies=[{p:new V(),v:new V(),mu:GM[0]}]
 for(const o of objects.slice(1,10)){
  if(o!==earth)bodies.push(state(o))
  else if(breakup){
   const moon=state(objects[10])
   bodies.push(...pair(state(earth),GM[3],GM[10],moon.p,moon.v))
  }
 }
 begin(bodies,breakup)
}

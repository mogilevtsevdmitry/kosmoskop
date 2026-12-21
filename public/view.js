import * as T from './three.module.min.js'
const $=id=>document.getElementById(id)
export function playback({frames,contact,duration},ra,rb,sky){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.1,1e7)
 scene.background=sky.background;scene.backgroundIntensity=.6
 const light=new T.DirectionalLight(0xffeed9,4)
 scene.add(light,new T.AmbientLight(0xffe6de,.22))
 const debris=duration>contact
 const geometry=new T.SphereGeometry(1,128,96),stone=new T.IcosahedronGeometry(1,2)
 const materials=[0xeaa56c,0x88afcf].map(color=>new T.MeshStandardMaterial({color,roughness:.92}))
 const tracks=[]
 const firstFragment=frames.findIndex(frame=>frame.t>contact)
 if(debris){
  const samples=frames.filter(frame=>frame.t>contact)
  for(const sample of samples){
   const center=sample.parts.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(sample.parts.length)
   sample.relative=sample.parts.map(p=>p.clone().sub(center))
  }
  for(let i=0;i<samples[0].parts.length;i++){
   const line=new T.Line(new T.BufferGeometry().setFromPoints(samples.map(s=>s.relative[i])),new T.LineBasicMaterial({color:0xffc686,opacity:.32,transparent:true}))
   tracks.push(line);scene.add(line)
  }
 }
 const models=Array.from({length:2+(debris?frames.at(-1).parts.length:0)},(_,i)=>{
  const mesh=new T.Mesh(i<2?geometry:stone,materials[i%2])
  mesh.scale.setScalar(i===0?ra:i===1?rb:Math.cbrt((ra**3+rb**3)/frames.at(-1).parts.length))
  mesh.rotation.set(i*.42,i*.86,i*.18)
  scene.add(mesh);return mesh
 })
 let t=0,sign=1,playing=true,zoom=1
 function play(state){playing=state;$('resume').textContent=state?'Ⅱ Пауза':'▶ Пуск'}
 function seek(value){t=value>=duration-.001?duration:Math.max(0,value)}
 $('scrub').max=duration
 $('scrub').oninput=e=>{play(false);seek(+e.target.value)}
 $('rewind').onclick=()=>{sign=-1;play(true)}
 $('ahead').onclick=()=>{sign=1;play(true)}
 $('resume').onclick=()=>{if(!playing&&((sign>0&&t===duration)||(sign<0&&!t)))sign*=-1;play(!playing)}
 $('again').onclick=()=>{t=0;sign=1;play(true)}
 play(true)
 return {
  toggle:()=>$('resume').click(),
  scale:f=>zoom=Math.max(.4,Math.min(10,zoom*f)),
  dispose(){for(const line of tracks){line.geometry.dispose();line.material.dispose()}geometry.dispose();stone.dispose();materials.forEach(m=>m.dispose())},
  draw(renderer,dt,yaw,pitch){
   if(playing){
    seek(t+sign*dt*duration/28*Number($('rate').value))
    if(t===duration||t===0)play(false)
   }
   $('scrub').value=t
   let i=Math.min(frames.length-1,Math.floor(t/10))
   while(i>0&&frames[i].t>t)i--
   while(i+1<frames.length&&frames[i+1].t<=t)i++
   const a=frames[i],b=frames[i+1]||a
   const f=a.parts.length===b.parts.length?(t-a.t)/(b.t-a.t||1):0
   const points=a.parts.map((p,j)=>p.clone().lerp(b.parts[j],f))
   const center=points.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(points.length)
   const split=points.length>2
   const count=i+1-firstFragment
   for(const line of tracks){
    line.visible=split
    line.geometry.setDrawRange(Math.max(0,count-200),Math.max(0,Math.min(count,200)))
   }
   models.forEach((m,j)=>{
    m.visible=(j>=2)===split
    if(m.visible)m.position.copy(points[split?j-2:j]).sub(center)
   })
   const span=Math.max(...points.map(p=>p.distanceTo(center)))+ra
   const aspect=innerWidth/innerHeight
   camera.aspect=aspect
   camera.position.setFromSphericalCoords(span*4*zoom*Math.max(1,1.3/aspect),Math.PI/2-pitch,yaw)
   camera.lookAt(0,0,0)
   camera.setViewOffset(innerWidth,innerHeight,innerWidth>850?-innerWidth*.1:0,innerWidth>850?innerHeight*.04:0,innerWidth,innerHeight)
   light.position.copy(center).normalize().negate()
   renderer.render(scene,camera)
   $('phase').textContent=split?'Разлёт обломков':t===contact?'Первый контакт':'Сближение'
   $('elapsed').textContent=(t/3600).toFixed(2)+' ч от начала'
   $('stats').textContent=split?points.length+' обломка · размах ≈ '+Math.round(2*(span-ra)).toLocaleString('ru')+' км':'Между поверхностями   '+Math.max(0,Math.round(points[0].distanceTo(points[1])-ra-rb)).toLocaleString('ru')+' км\nОтносительная скорость   '+(a.speed+(b.speed-a.speed)*f).toFixed(2)+' км/с'
  }
 }
}

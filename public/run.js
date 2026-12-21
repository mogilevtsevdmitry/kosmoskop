import {step,contactStep,debris} from './gravity.js'

// Solve once, then use the same inertial samples for both playback directions.
export function simulate(background,a,b,ra,rb,breakup,dt=2){
 const bodies=[...background,a,b],frames=[]
 let t=0
 function save(parts){
  frames.push({t,parts:parts.map(x=>x.p.clone()),speed:a.v.distanceTo(b.v)})
 }
 save([a,b])
 while(t<86400){
  const hit=contactStep(bodies,a,b,ra+rb,dt)
  t+=hit??dt
  if(hit!==null||t%10===0)save([a,b])
  if(hit!==null)break
 }
 if(a.p.distanceTo(b.p)>ra+rb+.001)throw Error('Тела не встретились за сутки')
 const contact=t
 if(breakup){
  const parts=debris(a,b,ra,rb)
  const system=[...background,...parts]
  for(let i=0;i<900;i++){
   for(let j=0;j<10/dt;j++)step(system,dt)
   t+=10
   save(parts)
  }
 }
 return {frames,contact,duration:t}
}

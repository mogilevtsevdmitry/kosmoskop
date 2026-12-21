// km, seconds, GM in km³/s². Positions and velocities are inertial.
export function step(bodies,dt){
 for(const b of bodies)b.p.addScaledVector(b.v,dt/2)
 for(let i=0;i<bodies.length;i++){
  const a=bodies[i]
  for(let j=0;j<i;j++){
   const b=bodies[j],x=b.p.x-a.p.x,y=b.p.y-a.p.y,z=b.p.z-a.p.z
   const r2=x*x+y*y+z*z
   const h=dt/(r2*Math.sqrt(r2)),u=h*b.mu,v=h*a.mu
   a.v.x+=u*x;a.v.y+=u*y;a.v.z+=u*z
   b.v.x-=v*x;b.v.y-=v*y;b.v.z-=v*z
  }
 }
 for(const b of bodies)b.p.addScaledVector(b.v,dt/2)
}

// JPL DE440, https://ssd.jpl.nasa.gov/astro_par.html
export const GM=[132712440041.27942,22031.868551,324858.592,398600.435507,42828.375816,126712764.1,37940584.8418,5794556.4,6836527.10058,975.5,4902.800118]

// Set relative initial conditions while retaining the specified centre of mass.
export function pair(origin,mu1,mu2,separation,velocity){
 const total=mu1+mu2
 return [mu1,mu2].map((mu,i)=>{
  const fraction=(i?mu1:-mu2)/total
  return {mu,p:origin.p.clone().addScaledVector(separation,fraction),v:origin.v.clone().addScaledVector(velocity,fraction)}
 })
}

// Locate first contact within a step using the same gravitational integrator.
export function contactStep(bodies,a,b,radius,dt){
 const distance=()=>a.p.distanceTo(b.p)
 step(bodies,dt)
 if(distance()>radius)return null
 step(bodies,-dt)
 let lo=0,hi=dt
 for(let j=0;j<30;j++){
  const t=(lo+hi)/2
  step(bodies,t)
  if(distance()>radius)lo=t
  else hi=t
  step(bodies,-t)
 }
 step(bodies,hi)
 return hi
}

// Idealized central disruption. Antipodal equal masses cancel recoil.
// Only the specified share of impact energy above binding energy drives expansion.
export function debris(a,b,ra,rb,count=32){
 const mu=a.mu+b.mu
 const center=a.p.clone().lerp(b.p,b.mu/mu)
 const drift=a.v.clone().lerp(b.v,b.mu/mu)
 const kinetic=.5*a.mu*b.mu/mu*a.v.distanceToSquared(b.v)
 const binding=.6*(a.mu*a.mu/ra+b.mu*b.mu/rb)+a.mu*b.mu/(ra+rb)
 const available=.4*kinetic-binding
 if(available<=0)throw Error('Для разрушения недостаточно энергии')
 const parts=[]
 const radius=2*(ra+rb)
 for(let i=0;i<count/2;i++){
  const y=(i+.5)*2/count,r=Math.sqrt(1-y*y),phi=i*Math.PI*(3-Math.sqrt(5))
  const axis=center.clone().set(r*Math.cos(phi),y,r*Math.sin(phi))
  for(const sign of [-1,1])parts.push({mu:mu/count,p:center.clone().addScaledVector(axis,radius*sign),v:axis.clone().multiplyScalar(sign)})
 }
 let potential=0
 for(let i=0;i<count;i++)for(let j=0;j<i;j++)potential-=parts[i].mu*parts[j].mu/parts[i].p.distanceTo(parts[j].p)
 const speed=Math.sqrt(2*(available-potential)/mu)
 for(const fragment of parts)fragment.v.multiplyScalar(speed).add(drift)
 return parts
}

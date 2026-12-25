// Server and computer matches use the same fixed-step rules. Clients send only inputs.
export type Move={axis:number,fire:boolean,jump:boolean}
export const rest=():Move=>({axis:0,fire:false,jump:false})
function fighter(id:number){return {x:0,y:0,vy:0,hp:6,cool:0,id}}
export function duel(a:number,b:number){
  return {players:[fighter(a),fighter(b)],shots:[] as {x:number,z:number,side:number}[],time:-3,winner:-1}
}
export type Match=ReturnType<typeof duel>
export function simulate(m:Match,inputs:Move[],dt:number){
  if(m.winner!==-1)return
  m.time+=dt
  if(m.time<0)return
  m.players.forEach((p,i)=>{
    const cmd=inputs[i]
    p.x=Math.max(-6,Math.min(6,p.x+(i?-1:1)*cmd.axis*6*dt))
    if(cmd.jump&&p.y<=0)p.vy=7.4
    p.vy-=19*dt;p.y=Math.max(0,p.y+p.vy*dt)
    p.cool-=dt
    if(cmd.fire&&p.cool<=0){
      p.cool=.35;m.shots.push({x:p.x,z:i?-7:7,side:i})
    }
  })
  m.shots=m.shots.filter(s=>{
    s.z+=(s.side?1:-1)*18*dt
    if((s.side?s.z:-s.z)<7)return true
    const rival=m.players[1-s.side]
    if(Math.abs(rival.x-s.x)<.85&&rival.y<.72)rival.hp=Math.max(0,rival.hp-1)
    return false
  })
  const [a,b]=m.players
  if(a.hp===0||b.hp===0||m.time>=60)m.winner=a.hp===b.hp?2:a.hp>b.hp?0:1
}
export function cpu(m:Match):Move{
  const [user,bot]=m.players
  const offset=bot.x-user.x+1.25*Math.sin(m.time*3)
  return {axis:Math.abs(offset)>.26?Math.sign(offset):0,fire:Math.sin(4*m.time)>-.42,jump:m.shots.some(s=>!s.side&&s.z<-2&&Math.abs(s.x-bot.x)<1.1)&&Math.cos(2*m.time)>.35}
}

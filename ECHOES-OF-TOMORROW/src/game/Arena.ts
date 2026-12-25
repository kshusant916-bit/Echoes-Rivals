import * as T from 'three'
import {rig} from './Runner.ts'
import type {Match} from './Duel.ts'
const light=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false})
const cyan=light(0x64ffed),red=light(0xff4636),gold=light(0xffd173)
const dark=new T.MeshStandardMaterial({color:0x455369,metalness:.36})
const ball=new T.SphereGeometry(.21,12,8),disk=new T.TorusGeometry(.47,.056,6,24)
const hull=new T.IcosahedronGeometry(.52,1)
export class Arena{
  root=new T.Group()
  rival=rig()
  drones=Array.from({length:7},()=>{
    const ship=new T.Group()
    const shell=new T.Mesh(hull,dark);shell.scale.set(1.55,.6,1)
    const eye=new T.Mesh(ball,red);eye.position.z=.41
    ship.add(shell,eye)
    for(const s of [-1,1]){
      const wing=new T.Mesh(disk,red);wing.position.x=s*.84;wing.rotation.x=1.28;ship.add(wing)
    }
    this.root.add(ship)
    return {ship,hp:0,wait:0}
  })
  bolts=Array.from({length:52},()=>{
    const mesh=new T.Mesh(ball,cyan)
    this.root.add(mesh)
    return {mesh,v:new T.Vector3(),enemy:false,ttl:0}
  })
  wave=0;health=6;clock=0;cool=0;flash=0;down=0
  constructor(scene:T.Scene){
    this.root.add(this.rival.root);scene.add(this.root)
    this.hide()
  }
  hide(){this.root.visible=false}
  start(battle:boolean){
    this.root.visible=true;this.rival.root.visible=!battle
    this.wave=0;this.health=6;this.clock=this.cool=this.flash=this.down=0
    for(const d of this.drones)d.ship.visible=false
    for(const b of this.bolts){b.mesh.visible=false;b.ttl=0}
    if(battle)this.next()
  }
  next(){
    this.wave++;this.health=Math.min(6,this.health+1)
    this.drones.forEach((d,i)=>{
      d.ship.visible=i<this.wave+2;d.hp=this.wave>3?3:2
      d.wait=2+i*.46
      d.ship.position.set((i-(this.wave+1)/2)*2.1,1.69,-5-i%2*4)
    })
  }
  shot(from:T.Vector3,to:T.Vector3,enemy:boolean,copy=false){
    const b=this.bolts.find(b=>b.ttl<=0)
    if(!b)return
    b.enemy=enemy;b.mesh.position.copy(from)
    if(!enemy)b.mesh.position.y+=1.18
    b.v.subVectors(to,b.mesh.position).normalize().multiplyScalar(enemy?6+this.wave:32)
    b.ttl=5;b.mesh.visible=true;b.mesh.material=enemy?red:copy?gold:cyan
  }
  update(dt:number,p:T.Vector3,fire:boolean,echoes:T.Vector3[],notify:(s:string)=>void){
    this.clock+=dt;this.cool-=dt;this.flash-=dt
    const active=this.drones.filter(d=>d.ship.visible)
    if(!active.length){
      if(this.wave===5)return 'won'
      this.next();notify('WAVE '+this.wave+'   /   +1 SHIELD')
      return
    }
    for(const [i,d] of this.drones.entries()){
      if(!d.ship.visible)continue
      const at=d.ship.position
      at.x=(i-(this.wave+1)/2)*2.1+Math.sin(this.clock*1.3+i)*1.25
      at.y=1.86+.31*Math.sin(this.clock*2+i)
      d.ship.lookAt(p.x,1,p.z)
      if((d.wait-=dt)<=0){
        this.shot(at,new T.Vector3(p.x,.85,p.z),true)
        d.wait=3.6-.24*this.wave+i*.053
      }
    }
    if(this.cool<=0&&(fire||echoes.length)){
      this.cool=.28
      const sources=fire?[p,...echoes]:echoes
      for(const source of sources){
        const target=active.reduce((a,b)=>a.ship.position.distanceToSquared(source)<b.ship.position.distanceToSquared(source)?a:b)
        this.shot(source,target.ship.position,false,source!==p)
      }
    }
    for(const b of this.bolts){
      if(b.ttl<=0)continue
      const q=b.mesh.position
      q.addScaledVector(b.v,dt);b.ttl-=dt
      if(b.enemy){
        if(Math.hypot(q.x-p.x,q.z-p.z)<.64&&q.y>p.y-.08&&q.y<p.y+1.88){
          b.ttl=0
          if(this.flash<=0){this.flash=.72;this.health--;notify('SHIELD HIT')}
        }
      }else for(const d of active){
        if(d.ship.visible&&q.distanceToSquared(d.ship.position)<.96){
          b.ttl=0
          if(--d.hp<=0){d.ship.visible=false;this.down++}
          break
        }
      }
      b.mesh.visible=b.ttl>0
    }
    if(this.health<=0)return 'lost'
  }
  draw(m:Match,side:number,player:Pick<ReturnType<typeof rig>,'root'|'pose'|'aim'>){
    const sign=side?-1:1
    this.rival.choose(m.players[1-side].id)
    for(const [i,model] of [player,this.rival].entries()){
      const p=m.players[i?1-side:side]
      const x=p.x*sign
      const motion=Math.min(1,Math.abs(x-model.root.position.x)*8)
      model.root.position.set(x,p.y,i?-7:7)
      model.root.rotation.y=i?0:Math.PI
      model.pose(m.time*14,m.time,motion,.5,Math.min(1,p.y*3))
      model.aim(Math.min(1,Math.max(0,p.cool*9)))
    }
    this.bolts.forEach(({mesh},i)=>{
      const b=m.shots[i];mesh.visible=!!b
      if(!b)return
      mesh.material=b.side===side?cyan:red;mesh.position.set(sign*b.x,.7,sign*b.z)
    })
  }
}

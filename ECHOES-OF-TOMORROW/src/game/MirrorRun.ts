import * as T from 'three'
import {goals} from './Trials.ts'
import type { EchoSystem } from './EchoSystem'
import type { createPlayer } from './player'

type Runner = Awaited<ReturnType<typeof createPlayer>>
const cyan=0x43eaff, gold=0xffad48
const $=(id:string)=>document.getElementById(id)!
const print=(id:string,value:string)=>{if($(id).textContent!==value)$(id).textContent=value}
const xAt=(side:number,lane:number)=>side*4+lane*2.3
const zAt=(i:number)=>-12*i
const bestKey='echoes.mirror.best.v1'
function best(level=1){try{return Number(localStorage.getItem(level===1?bestKey:bestKey+level))||0}catch{return 0}}

export class MirrorRun {
  private burst=new T.Group()
  private root=new T.Group()
  private gates:T.Group[]=[]
  private ribbons:T.Mesh[]=[]
  private course:number[][]=[]
  private tape:number[]=[]
  private wave=0
  private side=-1
  private lane=0
  private time=0
  private next=0
  private score=0
  private streak=0
  private longest=0
  private captures=0
  private pairs=0
  private flash=0
  private camera:T.PerspectiveCamera
  private echo:EchoSystem
  private runner:Runner
  private ping:()=>void
  private done:()=>void
  level=1
  won=false
  private beat(){return [1.55,1.22,.95][this.wave]*[1.17,1,.9,.8,.72][this.level]}
  constructor(scene:T.Scene,camera:T.PerspectiveCamera,runner:Runner,echo:EchoSystem,ping:()=>void,done:()=>void){
    this.camera=camera;this.echo=echo;this.runner=runner;this.ping=ping;this.done=done
    this.root.visible=false
    scene.add(this.root)
    const cube=new T.BoxGeometry()
    const material=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false})
    this.root.add(this.burst)
    const sparks=material(0xffffff)
    for(let i=0;i<20;i++){
      const shard=new T.Mesh(cube,sparks)
      shard.rotation.z=i*Math.PI/10
      shard.scale.set(.04,.38,.035)
      this.burst.add(shard)
    }
    this.burst.visible=false
    const block=(color:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const mesh=new T.Mesh(cube,material(color))
      mesh.scale.set(w,h,d);mesh.position.set(x,y,z);this.root.add(mesh);return mesh
    }
    for(const s of [-1,1]){
      const color=s===-1?cyan:gold
      block(s===-1?0x102139:0x271c34,s*4,-.13,-30,7,.26,112)
      for(const edge of [-3.5,-1.15,1.15,3.5]){
        block(Math.abs(edge)>2?color:s===-1?0x24617a:0x7b493a,s*4+edge,.018,-30,.045,.035,112)
      }
      const ribbon=block(color,0,.05,0,.15,.025,4)
      this.ribbons.push(ribbon)
      for(let i=0;i<6;i++){
        const group=new T.Group()
        const torus=new T.Mesh(new T.TorusGeometry(1.12,.058,7,36),material(color))
        torus.position.y=1.14
        const disk=new T.Mesh(new T.CircleGeometry(1.08,36),new T.MeshBasicMaterial({color,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide}))
        disk.position.y=1.14
        const diamond=new T.Mesh(new T.OctahedronGeometry(.34),material(color))
        diamond.position.y=1.17
        const mark=new T.Mesh(cube,material(color))
        mark.scale.set(2.22,.045,.35)
        group.add(torus,disk,diamond,mark)
        this.root.add(group);this.gates.push(group)
      }
    }
    // Skyline, illuminated fins and transverse road lines in a single draw.
    const city=new T.InstancedMesh(cube,material(0xffffff),900)
    const matrix=new T.Matrix4()
    let n=0
    const put=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{
      city.setMatrixAt(n,matrix.makeScale(w,h,d).setPosition(x,y,z));city.setColorAt(n++,new T.Color(c))
    }
    for(let i=0;i<48;i++){
      const z=22-i*3
      put(0,.008,z,15,.01,.038,0x453557)
      for(const s of [-1,1]){
        const color=s<0?cyan:gold
        const height=3.2+Math.sin(i*91+s)*.5
        put(s*8.1,height/2-2,z,.18,height,.18,0x473761)
        put(s*8.1,height-2,z,.22,.75,.22,color)
      }
    }
    city.count=n;this.root.add(city)
    print('run-best','BEST  '+best().toLocaleString('en-US'))
  }
  hide(){this.root.visible=false}
  start(same=false){
    if(!same||!this.course.length){
      this.course=Array.from({length:3},(_,w)=>{
        let lane=0
        return Array.from({length:6},(_,i)=>{
          const choices=[-1,0,1].filter(v=>v!==lane&&(w>0||Math.abs(v-lane)===1))
          lane=i===0&&w===0?-1:choices[Math.floor(Math.random()*choices.length)]
          return lane
        })
      })
    }
    this.wave=this.captures=this.score=this.pairs=this.streak=this.longest=0
    this.root.visible=true
    this.begin(-1)
  }
  private begin(side:number){
    this.side=side;this.lane=this.next=this.flash=0
    this.time=-1.5
    this.runner.resetAt(new T.Vector3(side*4,0,12))
    if(side===-1){this.tape=[];this.echo.reset()}
    this.gates.forEach((gate,i)=>{
      const right=i>=6, index=i%6
      gate.visible=!right||side===1
      gate.scale.setScalar(1)
      gate.position.set(xAt(right?1:-1,right?-(this.tape[index]||0):side===1?this.tape[index]:this.course[this.wave][index]),0,zAt(index))
    })
    this.ribbons.forEach(r=>r.visible=false)
    $('race').classList.toggle('mirror',side===1)
    print('stage','WAVE 0'+(this.wave+1)+' / 03')
    print('task',side<0?'Collect cyan rings':'Match your Echo on gold')
    print('feedback','')
    this.ping()
    this.view(12)
    this.hud()
  }
  steer(dir:number){
    if(this.time>=0&&this.next<6)this.lane=T.MathUtils.clamp(this.lane+dir,-1,1)
  }
  private view(z:number){
    const cam=this.camera
    const zoom=Math.max(1,1.48/cam.aspect)
    cam.position.set(0,6.3*zoom,z+10*zoom)
    cam.lookAt(0,1,z-4)
  }
  private hud(){
    print('score',String(this.score).padStart(5,'0'))
    print('sync',this.captures+' CYAN\n'+this.pairs+' GOLD\nGOAL '+goals[this.level]+' EACH')
    print('combo',this.streak>1?'×'+this.streak+' STREAK':'')
    const ready=this.time<0
    print('count',ready?(this.side<0?'RECORD':'MIRROR')+'  ·  '+Math.ceil(-this.time*2):'')
    const target=this.side<0?this.course[this.wave][this.next]:-this.tape[this.next]
    print('direction',ready?(this.side<0?'Left track':'Right track'):this.next>=6?'':target===this.lane?'HOLD':target<this.lane?'←'.repeat(this.lane-target):'→'.repeat(target-this.lane))
    $('progress').style.transform='scaleX('+Math.max(0,Math.min(1,this.time/(6*this.beat())))+')'
  }
  update(dt:number){
    const old=this.time
    this.time+=dt
    if(this.time<0){this.hud();return}
    const player=this.runner.root
    if(old<0){
      if(this.side<0)this.echo.startRecording(player.position,Math.PI)
      else this.echo.spawnEcho()
    }
    const delta=this.time-Math.max(0,old)
    const z=12-this.time*12/this.beat()
    const x=xAt(this.side,this.lane)
    player.position.x=T.MathUtils.damp(player.position.x,x,18,delta)
    player.position.z=z
    player.position.y=.022
    player.rotation.y=Math.PI-(x-player.position.x)*.14
    this.runner.stride(this.time)
    this.echo.update(player.position,player.rotation.y,delta)
    this.view(z)
    this.ribbons.forEach((mesh,i)=>{
      const point=i===0?this.echo.playbackPosition:player.position
      mesh.visible=!!point
      if(point)mesh.position.set(point.x,.048,point.z+2)
      if(i===1)(mesh.material as T.MeshBasicMaterial).color.setHex(this.side<0?cyan:gold)
    })
    this.flash-=dt
    if(this.burst.visible){
      const f=(.56-this.flash)/.44
      this.burst.visible=f<1
      this.burst.children.forEach((o,i)=>{
        const a=i*Math.PI/10,r=1.1+f*(1.4+i%3*.5)
        o.position.set(-r*Math.sin(a),r*Math.cos(a),-f*6)
        o.scale.y=.45*Math.max(0,1-f)
      })
    }
    if(this.flash<=0)print('feedback','')
    for(const [i,g] of this.gates.entries()){
      g.children[2].rotation.y=this.time*3
      if(i%6<this.next)g.visible=false
    }
    if(this.next<6&&this.time>=(this.next+1)*this.beat()){
      const lane=Math.round((player.position.x-this.side*4)/2.3)
      const success=this.side<0?lane===this.course[this.wave][this.next]:lane===-this.tape[this.next]
      if(this.side<0)this.tape.push(lane)
      if(success){
        this.burst.position.set(player.position.x,1.1,z)
        this.burst.visible=true
        const spark=this.burst.children[0] as T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>
        spark.material.color.setHex(this.side<0?cyan:gold)
        this.streak++
        if(this.side===1)this.pairs++
        else this.captures++
        this.longest=Math.max(this.longest,this.streak)
        const points=(this.side<0?100:250)+25*Math.min(8,this.streak-1)
        this.score+=points
        print('feedback',(this.side<0?'CAPTURE':'SYNC')+'  +'+points)
        this.ping()
      }else{
        this.streak=0
        print('feedback','MISSED')
      }
      this.flash=.56
      this.next++
    }
    this.hud()
    if(this.time<6*this.beat()+.58)return
    if(this.side<0){
      this.echo.stopRecording(player.position,player.rotation.y)
      this.begin(1)
    }else if(++this.wave<3)this.begin(-1)
    else{
      const prior=best(this.level)
      const won=Math.min(this.pairs,this.captures)>=goals[this.level]
      this.won=won
      const record=won?Math.max(prior,this.score):prior
      try{localStorage.setItem(this.level===1?bestKey:bestKey+this.level,String(record))}catch{}
      print('run-best','BEST  '+record.toLocaleString('en-US'))
      print('result',this.pairs+this.captures===36?'PERFECT SYNC':Math.min(this.pairs,this.captures)>=goals[this.level]?'CITY RESTORED':'SIGNAL LOST')
      print('total',this.score.toLocaleString('en-US'))
      print('stats',this.captures+' cyan  ·  '+this.pairs+' gold  ·  Streak '+this.longest+'  ·  '+(record>prior?'New best!':'Best '+prior))
      this.done()
    }
  }
}

import * as T from 'three'
export type Mode='rush'|'ghost'|'mirror'
export const titles={rush:'Skyline Rush',ghost:'Ghost Protocol',mirror:'Mirror Run'}
export const tracks={
  rush:['First Flight','Switchback','Glass Alley','Overdrive','Skyline Final'],
  ghost:['Silent Entry','Blind Spot','Double Exposure','Night Patrol','Blackout'],
  mirror:['First Reflection','Crossfade','Split Signal','Velocity','Perfect Mirror']
}
export const goals=[10,12,14,16,18]
export const descriptions={
  rush:'Sprint through the bright hoops in order. Jump the orange beams or lose three seconds. Reach the last hoop before time runs out.',
  ghost:'Collect all the data crystals in any order, then reach the extraction ring. Avoid the moving red scans. Three detections end the run.',
  mirror:'Tap A or D to change lanes. Record your path through cyan rings. Mirror it through gold rings on the other side.'
}
export function read(k:string){try{return Number(localStorage.getItem('horizon.'+k))||0}catch{return 0}}
export function save(k:string,v:number){try{localStorage.setItem('horizon.'+k,String(v))}catch{}}
const paths=[
  [[0,7],[-4,-3],[4,-14],[0,-26]],
  [[5,7],[-5,-2],[5,-11],[-5,-20],[0,-32]],
  [[-6,8],[0,-2],[6,-11],[-6,-18],[5,-27],[0,-39]],
  [[0,8],[6,0],[-6,-9],[0,-18],[-6,-27],[6,-36],[0,-47]],
  [[-5,9],[6,1],[-6,-7],[5,-15],[-6,-23],[6,-31],[-5,-40],[0,-51]]
]
const vaults=[
  [[-4,6],[4,-7]],
  [[5,7],[-5,-5],[3,-15]],
  [[-5,5],[5,1],[-4,-13],[5,-22]],
  [[6,6],[-5,-1],[5,-11],[-6,-20],[3,-29]],
  [[-6,7],[5,2],[-4,-8],[6,-17],[-6,-27],[5,-36]]
]
const hurdles=[[-9], [2,-15], [3,-15,-32], [4,-13,-23,-41], [5,-3,-19,-27,-45]]
const times=[20,19,18,18,19]
const tones=[0x4bfcdc,0xfbbd51,0x96acff,0xfd79c4,0xf8ed8a]
export class Trials{
  root=new T.Group()
  mode:'rush'|'ghost'='rush'
  level=0
  elapsed=0
  hits=0
  collected=0
  penalty=0
  private immune=0
  private targets:T.Group[]=[]
  private beams:T.Mesh[]=[]
  private scans:T.Group[]=[]
  private finish=new T.Group()
  private color=new T.MeshBasicMaterial({toneMapped:false})
  private inactive=new T.MeshBasicMaterial({color:0x476688})
  private releases:(()=>void)[]=[]
  private lit=new T.MeshBasicMaterial({color:0xff572b,toneMapped:false})
  private off=new T.MeshBasicMaterial({color:0x3e344a})
  private passed=new Set<number>()
  constructor(scene:T.Scene){
    const root=this.root
    scene.add(root);root.visible=false
    const block=new T.BoxGeometry()
    function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material){
      const o=new T.Mesh(block,mat)
      o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o
    }
    const tile=new T.MeshStandardMaterial({color:0x384762,roughness:.44})
    box(0,-.2,-17,18,.4,86,tile)
    const edge=new T.MeshBasicMaterial({color:0x2d5060})
    for(let z=24;z>-60;z-=3)box(0,.005,z,18,.01,.04,edge)
    for(const s of [-1,1]){
      for(const x of [3,6])box(x*s,.007,-17,.025,.01,86,edge)
      box(s*8.5,.012,-17,.08,.016,86,this.color)
      box(s*8.9,.36,-17,.22,.72,86,tile)
      box(s*8.9,.75,-17,.22,.06,86,this.color)
      for(let i=0;i<9;i++){
        box(s*9,2,-i*10+22,.15,4,.15,tile)
        box(s*9,4,-i*10+22,.18,.6,.18,this.color)
      }
    }
    // Inlaid guide lights, grouped in a single instanced draw.
    const guides=new T.InstancedMesh(block,this.color,84)
    let count=0
    for(let z=22;z>-60;z-=4)for(const s of [-1,1]){
      guides.setMatrixAt(count++,new T.Matrix4().makeRotationY(-s*.6).scale(new T.Vector3(.09,.012,.6)).setPosition(s*7.8,.024,z))
      guides.setMatrixAt(count++,new T.Matrix4().makeScale(.045,.012,.68).setPosition(s*3,.02,z))
    }
    root.add(guides)
    const ring=new T.TorusGeometry(1.45,.078,8,40)
    for(let i=0;i<8;i++){
      const t=new T.Group()
      const hoop=new T.Mesh(ring,this.color)
      const shard=new T.Mesh(new T.OctahedronGeometry(.54),this.color)
      shard.scale.y=1.65
      t.add(hoop,shard);root.add(t);this.targets.push(t)
    }
    this.finish.add(new T.Mesh(ring,this.color))
    root.add(this.finish)
    for(let i=0;i<5;i++){
      this.beams.push(box(0,.44,0,18,.12,.15,this.lit))
      const scan=new T.Group()
      const mat=new T.MeshBasicMaterial({color:0xff2441,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide})
      const cone=new T.Mesh(new T.ConeGeometry(2.35,5,26,1,true),mat)
      cone.position.y=2.5
      const disc=new T.Mesh(new T.CircleGeometry(2.35,40),mat)
      disc.rotation.x=-Math.PI/2;disc.position.y=.03
      const border=new T.Mesh(new T.TorusGeometry(2.35,.05,5,36),this.lit)
      border.rotation.x=Math.PI/2;border.position.y=.07
      const drone=new T.Mesh(new T.OctahedronGeometry(.58),tile)
      drone.scale.set(1.6,.57,1);drone.position.y=5
      const eye=new T.Mesh(new T.SphereGeometry(.19,8,6),this.lit)
      eye.position.y=4.7
      scan.add(cone,disc,border,drone,eye);root.add(scan);this.scans.push(scan)
    }
  }
  hide(){
    this.root.visible=false
    this.releases.forEach(release=>release());this.releases=[]
  }
  start(mode:'rush'|'ghost',level:number,collider:(...args:[number,number,number,number,number,number])=>()=>void){
    this.hide()
    this.root.visible=true;this.mode=mode;this.level=level
    this.elapsed=this.hits=this.collected=this.penalty=this.immune=0
    this.passed.clear()
    const rush=mode==='rush'
    this.color.color.setHex(tones[level])
    const route=(rush?paths:vaults)[level]
    this.targets.forEach((t,i)=>{
      t.visible=i<route.length
      if(!t.visible)return
      t.position.set(route[i][0],rush?1.48:1.24,route[i][1])
      t.children[0].visible=rush;t.children[1].visible=!rush
      ;(t.children[0] as T.Mesh).material=i===0?this.color:this.inactive
    })
    this.finish.position.set(0,1.48,route[route.length-1][1]-8)
    this.finish.visible=!rush
    ;(this.finish.children[0] as T.Mesh).material=this.inactive
    this.beams.forEach((b,i)=>{
      b.visible=rush&&i<hurdles[level].length;b.position.z=hurdles[level][i]??0;b.material=this.lit
    })
    this.scans.forEach((s,i)=>{
      s.visible=!rush&&i<=level
      s.position.z=3-i*9.5
    })
    for(const side of [-1,1])this.releases.push(collider(side*9,2,-17,.25,2,43),collider(0,2,-17+side*43,9,2,.2))
  }
  arena(collider:Parameters<Trials['start']>[2]){
    this.start('rush',0,collider)
    for(const item of [...this.targets,...this.beams])item.visible=false
    this.releases.push(collider(0,2,-1,9,2,.25))
  }
  get remaining(){return times[this.level]-this.elapsed-this.penalty}
  get count(){return (this.mode==='rush'?paths:vaults)[this.level].length}
  get score(){return Math.round(this.elapsed*100)/100}
  target(p:T.Vector3){
    if(this.mode==='rush')return this.targets[Math.min(this.collected,this.count-1)].position
    let result=this.finish.position,dist=Infinity
    for(const t of this.targets)if(t.visible&&p.distanceToSquared(t.position)<dist){result=t.position;dist=p.distanceToSquared(t.position)}
    return result
  }
  update(p:T.Vector3,dt:number,notice:(s:string)=>void):'won'|'lost'|undefined{
    this.elapsed+=dt
    const close=(t:T.Group,r:number)=>Math.hypot(t.position.x-p.x,t.position.z-p.z)<r
    if(this.mode==='rush'){
      this.targets.forEach((t,i)=>{
        if(this.level>=2&&i%2===0&&t.visible)t.position.x=paths[this.level][i][0]+Math.sin(this.elapsed*(.7+.19*this.level)+i)*1.6
      })
      this.beams.forEach((b,i)=>{
        if(!b.visible||this.passed.has(i)||p.z>b.position.z)return
        this.passed.add(i);b.material=this.off
        if(p.y<.52){this.penalty+=3;notice('Beam hit  ·  +3 seconds')}
        else notice('Clean jump')
      })
      if(this.remaining<=0)return 'lost'
      const t=this.targets[this.collected]
      if(close(t,1.62)){
        t.visible=false;this.collected++
        if(this.collected===this.count)return 'won'
        ;(this.targets[this.collected].children[0] as T.Mesh).material=this.color
        notice('Checkpoint  '+this.collected+' / '+this.count)
      }
    }else{
      this.immune-=dt
      this.scans.forEach((s,i)=>{
        if(!s.visible)return
        s.position.x=6.4*Math.sin(this.elapsed*(.82+this.level*.12)+i*2)
        if(this.level>=2)s.position.z=3-i*9.5+2.4*Math.cos(this.elapsed*1.3+i)
        if(this.immune<=0&&close(s,2.35)){
          this.hits++;this.immune=1.55;notice('Detected  ·  '+(3-this.hits)+' shields left')
        }
      })
      if(this.hits>=3)return 'lost'
      this.targets.forEach(t=>{
        if(!t.visible)return
        t.rotation.y+=dt*2
        if(close(t,1.28)){
          t.visible=false;this.collected++
          notice(this.collected===this.count?'Extraction open':'Data secured')
        }
      })
      if(this.collected===this.count){
        ;(this.finish.children[0] as T.Mesh).material=this.color
        if(close(this.finish,1.65))return 'won'
      }
    }
  }
}

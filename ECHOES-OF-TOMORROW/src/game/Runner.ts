import {portrait} from './Portrait.ts'
import * as T from 'three'

// Profiles are cross sections measured in metres from each joint.
type Section=[number,number,number,number?]
const geometry=new Map<string,T.BufferGeometry>()
function cut(rings:Section[]){
  const key=JSON.stringify(rings)
  if(geometry.has(key))return geometry.get(key)!
  const g=new T.BufferGeometry(),v:number[]=[],ix:number[]=[]
  const n=32,uv:number[]=[]
  rings.forEach(([y,x,z,offset=0],i)=>{
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n
      const fold=1+.023*Math.sin(a*3+y*48)+.016*Math.sin(a*7-y*32)
      v.push(x*fold*Math.sin(a),y,z*fold*Math.cos(a)+offset)
      uv.push(Math.sin(a)*x*7,y*7)
      const k=i*n+j,l=i*n+(j+1)%n
      if(i)ix.push(k-n,l-n,k,l-n,l,k)
    }
  })
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals()
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.set(key,g)
  return g
}
const sphere=new T.SphereGeometry(1,14,10),box=new T.BoxGeometry()
const cloth=(color:number)=>new T.MeshStandardMaterial({color,roughness:.77})
const charcoal=cloth(0x202536),pants=cloth(0x39445a),skin=cloth(0xbd7752),laces=cloth(0xd2d4d5)
const webbing=cloth(0x111827),metal=new T.MeshStandardMaterial({color:0x8695aa,metalness:.49,roughness:.39})
const jacket=cloth(0x28758b),trim=new T.MeshBasicMaterial({color:0x8ceeff})
const colors=[0x24839a,0xf05830,0x23a87c,0x9c61dc,0xe79c25]
// Woven cloth and fine ripstop checks. Shared, mipmapped and generated offline.
const pixels=new Uint8Array(128*128*4)
for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const v=218+((x+y)%4<2?15:-15)+(x%32===0||y%32===0?21:0)
  pixels.set([v,v,v,255],(y*128+x)*4)
}
const weave=new T.DataTexture(pixels,128,128)
weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.generateMipmaps=true
weave.minFilter=T.LinearMipMapLinearFilter;weave.magFilter=T.LinearFilter;weave.needsUpdate=true
for(const fabric of [jacket,pants,charcoal]){fabric.map=weave;fabric.bumpMap=weave;fabric.bumpScale=.00034}
export function dress(n:number){
  jacket.color.setHex(colors[n]??colors[0])
  trim.color.setHex([0x92efff,0xffd292,0x9bffbc,0xebc3ff,0xffee92][n]??0x92efff)
}
export function rig(ghost=false){
  const glass=new T.MeshBasicMaterial({color:0x48dfff,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending})
  const root=new T.Group()
  function joint(parent:T.Object3D,x:number,y:number,z=0){
    const group=new T.Group();group.position.set(x,y,z);parent.add(group);return group
  }
  function piece(parent:T.Object3D,mat:T.Material,geo:T.BufferGeometry,x=0,y=0,z=0,w=1,h=1,d=1){
    const obj=new T.Mesh(geo,ghost?glass:mat)
    obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);return obj
  }
  const complexion=ghost?skin:skin.clone()
  const pelvis=joint(root,0,.949),body=joint(pelvis,0,.032)
  piece(pelvis,pants,cut([[-.116,.08,.067],[-.08,.162,.11],[-.005,.17,.13],[.082,.143,.1]]))
  piece(body,jacket,cut([[-.055,.163,.13],[.01,.181,.137],[.104,.157,.116],[.22,.176,.13],[.31,.205,.145,.012],[.4,.218,.14,.008],[.45,.246,.109],[.49,.185,.088],[.53,.068,.056]]))
  piece(body,charcoal,cut([[-.061,.167,.136],[-.025,.175,.14]]))
  piece(body,complexion,cut([[.455,.075,.074],[.57,.06,.061,.017],[.63,.065,.055,.03]]))
  const head=joint(body,0,.554,.025)
  const faces:T.Group[]=[]
  const blinks:ReturnType<typeof portrait>[]=[]
  const collar=ghost?charcoal:cloth(0xe15524)
  let current=-1
  function choose(id:number){
    if(ghost||id===current)return
    current=id
    complexion.color.setHex([0xba7553,0x8d5138,0xd79a72][id])
    if(!faces[id]){
      const h=joint(head,0,0)
      faces[id]=h;blinks[id]=portrait(h,id)
    }
    faces.forEach((h,i)=>h.visible=i===id)
    collar.color.setHex([0xd94616,0x994ad6,0xecd5a2][id])
    body.scale.set([1,.91,.94][id],[1,1.045,.976][id],1)
  }
  const core=new T.MeshBasicMaterial({color:0x69f5ff,toneMapped:false})
  if(ghost){
    piece(head,skin,sphere,0,.12,-.008,.087,.125,.109)
  }else{
    // Raised collar, two-piece zipper and load-bearing shoulder straps
    piece(body,charcoal,cut([[.463,.148,.121],[.507,.116,.107],[.536,.107,.09],[.535,.078,.074]]))
    piece(body,metal,box,0,.32,.155,.009,.18,.008)
    piece(body,webbing,box,0,.107,.135,.012,.23,.015).rotation.x=.1
    piece(body,metal,box,0,.395,.164,.018,.043,.009)
    for(const s of [-1,1]){
      piece(body,webbing,box,.141*s,.375,.112,.044,.238,.026).rotation.z=-s*.21
      piece(body,metal,box,.131*s,.329,.13,.05,.022,.02)
      piece(body,charcoal,sphere,.18*s,.448,.015,.084,.054,.118)
    }
    piece(body,webbing,sphere,0,.235,-.145,.142,.161,.059)
    piece(body,metal,new T.TorusGeometry(.084,.012,7,32),0,.235,-.192)
    piece(body,core,new T.TorusGeometry(.066,.009,7,36),0,.235,-.203)
    piece(body,core,sphere,0,.235,-.203,.022,.022,.007)

    piece(body,trim,box,-.109,.33,.136,.07,.014,.017).rotation.y=-.28
    piece(body,trim,box,-.109,.307,.136,.038,.008,.017).rotation.y=-.28
    piece(body,charcoal,sphere,0,.476,.014,.11,.036,.083)
    for(const s of [-1,1]){
      piece(body,charcoal,box,s*.11,.11,.096,.086,.013,.026).rotation.z=s*.77
    }
    // Folded hood, seams and a reflective chevron across the back.
    piece(body,charcoal,sphere,0,.423,-.106,.158,.086,.092)
    piece(body,jacket,sphere,0,.442,-.095,.155,.074,.094)
    for(const s of [-1,1]){
      piece(body,trim,box,s*.059,.28,-.137,.126,.018,.012).rotation.z=s*.34
      piece(body,charcoal,box,s*.096,.127,-.11,.025,.38,.039).rotation.z=-s*.12
    }
    piece(body,charcoal,box,0,.072,-.131,.22,.113,.046)
    piece(body,trim,box,.054,.073,-.157,.055,.012,.009)
  }
  const limbs=[-1,1].map(s=>{
    const hip=joint(pelvis,s*.09,0)
    piece(hip,pants,cut([[-.46,.062,.065],[-.4,.069,.078],[-.28,.079,.089],[-.12,.095,.107],[0,.091,.1],[.04,.066,.073]]))
    const knee=joint(hip,0,-.435)
    piece(knee,pants,cut([[-.425,.041,.052],[-.34,.053,.057],[-.17,.07,.077,-.015],[-.065,.071,.075],[.01,.067,.072]]))
    const foot=joint(knee,0,-.425)
    piece(foot,charcoal,cut([[-.054,.062,.137,.054],[-.024,.067,.142,.055],[.009,.063,.123,.04],[.055,.055,.068],[.085,.051,.063]]))
    piece(foot,laces,cut([[-.077,0,0],[-.076,.062,.138,.054],[-.048,.067,.145,.054]]))
    const arm=joint(body,s*.222,.421)
    piece(arm,jacket,cut([[-.324,.057,.06],[-.18,.063,.073],[-.06,.079,.084],[.012,.079,.08],[.055,.05,.063],[.073,0,0]]))
    piece(arm,trim,cut([[-.155,.071,.079],[-.134,.073,.08]]))
    const elbow=joint(arm,0,-.306)
    piece(elbow,charcoal,cut([[-.268,.038,.041],[-.17,.047,.052],[-.068,.059,.062],[.017,.056,.058]]))
    piece(elbow,charcoal,sphere,0,-.313,.014,.037,.057,.044)
    if(!ghost)for(let f=0;f<4;f++){
      piece(elbow,complexion,sphere,-s*.006,-.365+.004*Math.abs(f-2),.045-.021*f,.015,.035,.011).rotation.z=-s*.34
    }
    piece(elbow,complexion,sphere,-s*.028,-.305,.047,.017,.043,.018)
    if(!ghost){
      piece(hip,charcoal,box,s*.081,-.21,-.012,.039,.174,.135)
      piece(hip,webbing,box,s*.091,-.157,-.012,.039,.055,.142)
      piece(hip,metal,box,s*.112,-.155,-.01,.006,.02,.031)
      piece(knee,charcoal,sphere,0,-.018,.048,.065,.094,.036)
      piece(foot,trim,box,0,-.029,-.084,.078,.013,.009)
      piece(elbow,webbing,cut([[-.275,.043,.046],[-.22,.047,.054]]))
      piece(elbow,trim,cut([[-.243,.047,.055],[-.234,.048,.056]]))
      piece(elbow,charcoal,sphere,0,-.307,.009,.043,.053,.048)
      piece(arm,charcoal,sphere,s*.044,-.051,0,.042,.086,.083)
      piece(arm,trim,box,s*.085,-.05,0,.008,.019,.062)
    }
    return {s,hip,knee,foot,arm,elbow}
  })
  // The scarf follows the torso, with more lift as the runner gains speed.
  const scarf=joint(body,.103,.475,-.14)
  if(!ghost){
    const rust=collar
    piece(body,rust,cut([[.489,.13,.124],[.511,.129,.126],[.53,.118,.11],[.548,.098,.092],[.552,.069,.071]]))
    piece(scarf,rust,cut([[-.37,.041,.006,-.084],[-.3,.046,.009,-.092],[-.18,.045,.012,-.08],[-.11,.04,.016,-.053],[0,.032,.03]]))
    piece(scarf,laces,box,0,-.321,-.09,.088,.013,.019)
  }
  // A two-link leg places each stance foot on the ground, then lifts the heel on recovery.
  function pose(phase:number,t:number,motion:number,run:number,air:number,landing=0,turn=0){
    blinks[current]?.(t)
    scarf.rotation.set(.16+.69*run+.4*air+.1*motion*Math.sin(t*12),.18*Math.cos(t*5),.18+.11*Math.sin(t*3)+turn*.32)
    const sin=Math.sin(phase),bounce=.5-.5*Math.cos(2*phase)
    const hipY=.932-motion*(.055+.04*run)+motion*bounce*(.05+.066*run)-landing*.115
    pelvis.position.set(.02*sin*motion+.021*Math.sin(t*1.1)*(1-motion),hipY,0)
    pelvis.rotation.y=sin*motion*.11
    body.rotation.set(.045+motion*(.09+.17*run)+air*.09+landing*.24+.012*Math.sin(t*2.2),-sin*.25*motion,-turn*.135+.032*sin*motion)
    body.position.y=.032+.004*Math.sin(t*2.2)
    head.rotation.set(-body.rotation.x*.68,-body.rotation.y*.61+turn*.24+.14*Math.sin(t*.99)*(1-motion),-body.rotation.z*.5)
    for(const {s,hip,knee,foot,arm,elbow} of limbs){
      const f=(phase/(2*Math.PI)+(s>0?.5:0))%1
      const stance=.51-run*.23
      const swing=Math.max(0,(f-stance)/(1-stance))
      const rise=Math.sin(Math.PI*swing)
      const z=motion*(.325+.081*run)*(f<stance?1-2*f/stance:-Math.cos(Math.PI*swing))
      const h=hipY-.079-motion*rise*(.14+.22*run)
      const bend=Math.acos(T.MathUtils.clamp(Math.hypot(z,h)/.86,.02,1))
      hip.rotation.x=T.MathUtils.lerp(-Math.atan2(z,h)-bend,s<0?-1.15:.23,air)
      knee.rotation.x=T.MathUtils.lerp(2*bend,s<0?1.14:1.4,air)
      foot.rotation.x=-hip.rotation.x-knee.rotation.x+rise*(.45+run*.46)*motion+air*.24
      arm.rotation.z=s*(.105+.023*Math.sin(t*2.2)+.054*motion+air*.46)
      arm.rotation.x=.15+s*.1*(1-motion)-s*Math.cos(phase+.38*run)*motion*(.48+.31*run)+run*.23+air*s*.66
      elbow.rotation.x=-.24-motion*(.35+.77*run)-air*.42
    }
  }
  function aim(strength:number){
    const arm=limbs[1]
    arm.arm.rotation.x=T.MathUtils.lerp(arm.arm.rotation.x,-1.22,strength)
    arm.elbow.rotation.x=T.MathUtils.lerp(arm.elbow.rotation.x,-.38,strength)
  }
  choose(0)
  pose(0,0,0,0,0)
  return {root,pose,choose,aim,materials:[glass,core],signal:(record:boolean,replay:boolean)=>core.color.setHex(record?0xff4927:replay?0x5aff81:0x69f5ff)}
}


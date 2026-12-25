import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Shape a continuous surface from jaw to crown with local relief for facial landmarks.
const rows=[
  [0,.013,.087,.054],[.009,.033,.098,.012],[.021,.049,.098,-.02],
  [.037,.062,.101,-.055],[.055,.069,.101,-.079],[.077,.074,.099,-.094],
  [.092,.077,.097,-.102],[.106,.078,.096,-.107],[.123,.078,.102,-.11],
  [.145,.079,.099,-.11],[.17,.078,.091,-.104],[.196,.069,.075,-.09],
  [.218,.049,.047,-.071],[.231,0,-.01,-.01]
]
function face(tone:number){
  const v:number[]=[],ix:number[]=[],colors:number[]=[]
  const col=new T.Color()
  for(let i=0;i<=104;i++){
    const k=Math.min(12,Math.floor(i/8)),t=i/8-k
    const [y,w,front,back]=rows[k].map((a,j)=>T.MathUtils.lerp(a,rows[k+1][j],t))
    for(let j=0;j<96;j++){
      const a=j*Math.PI/48,x=w*Math.sin(a),c=Math.cos(a),u=Math.abs(x)
      const bump=(cx:number,cy:number,sx:number,sy:number)=>Math.exp(-(((cx-u)/sx)**2+((cy-y)/sy)**2))
      const brow=bump(.031,.118,.026,.009),eye=bump(.032,.099,.021,.012),cheek=bump(.045,.079,.022,.017)
      const nose=bump(0,.087,.009,.029),tip=bump(0,.071,.011,.009)
      const z=(front+back)/2+(front-back)/2*(c>0?Math.pow(c,.61):c)+Math.max(0,c)*(
        .005*brow-.006*eye+.005*cheek+.016*nose+.012*tip+.009*bump(.011,.066,.006,.005)+.003*bump(0,.042,.022,.009)+.004*bump(0,.014,.017,.008))
      v.push(x,y,z)
      const beard=T.MathUtils.smoothstep(.037+.037*(u/.075)**2-y,0,.022)
      col.setHex(tone).multiplyScalar(.98-.21*eye-.04*cheek-.04*brow-(tone===0xba7553?.37:.09)*beard-.09*bump(0,.06,.015,.004)+.012*Math.sin(i*71+j*13))
      colors.push(col.r,col.g,col.b)
      const m=i*96+j,n=i*96+(j+1)%96
      if(i)ix.push(m-96,n-96,m,n-96,n,m)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(ix);g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.64}))
}
export function portrait(head:T.Group,id:number){
  const tone=[0xba7553,0x8d5138,0xd79a72][id]
  head.add(face(tone))
  const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:.68})
  const dark=mat(0x231713),skin=mat(tone),lip=mat(0x884437),iris=mat(0x371d12),white=mat(0xe2c9ae)
  const dot=new T.MeshBasicMaterial({color:0xfff4e0})
  const ball=new T.SphereGeometry(1,16,12)
  const eyes:T.Group[]=[]
  function part(p:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const o=new T.Mesh(ball,m);o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
  }
  for(const s of [-1,1]){
    part(head,skin,s*.076,.088,-.002,.012,.03,.017).rotation.z=-s*.15
    part(head,lip,s*.084,.088,.004,.005,.018,.01)
    const eye=new T.Group();eye.position.set(.032*s,.099,.0865)
    eye.rotation.y=s*.27;head.add(eye);eyes.push(eye)
    part(eye,white,0,0,0,.015,.0052,.005)
    part(eye,iris,0,0,.004,.005,.005,.0017)
    part(eye,dark,0,0,.005,.0029,.003,.001)
    part(eye,dot,-.0016,.0016,.006,.001,.001,.0005)
    part(eye,dark,0,.0038,.001,.016,.0014,.003).rotation.z=s*.08
    const brow=part(head,dark,.032*s,.116,.098,.022,.0036,.0035)
    brow.rotation.order='YXZ';brow.rotation.y=s*.31;brow.rotation.z=s*.14
    part(head,lip,.009*s,.064,.109,.0036,.0017,.002)
    part(head,lip,.008*s,.045,.103,.011,.0027,.0026).rotation.z=-s*.15
  }
  part(head,lip,0,.039,.103,.015,.003,.003)
  part(head,dark,0,.042,.105,.019,.001,.0015)
  // Tapered, swept locks share a single draw call.
  const locks:T.BufferGeometry[]=[]
  for(let i=0;i<105;i++){
    const a=i*2.39996,r=Math.sqrt((i+.35)/105),x=.077*r*Math.cos(a),z=.104*r*Math.sin(a)-.011
    const y=.215-.062*r*r+Math.min(0,z)*.65
    const path=new T.CatmullRomCurve3([new T.Vector3(x,y-.019,z),new T.Vector3(x+.009,y+.023,z+.012),new T.Vector3(x-.019,y+.031+.01*Math.sin(i*3),z+.016),new T.Vector3(x-.038,y+.005,z-.009)])
    const g=new T.TubeGeometry(path,9,.014,6,false)
    const p=g.getAttribute('position')
    for(let j=0;j<p.count;j++){
      const t=Math.floor(j/7)/9
      const pt=path.getPointAt(t)
      const q=new T.Vector3().fromBufferAttribute(p,j).lerp(pt,t**4)
      p.setXYZ(j,q.x,q.y,q.z)
    }
    locks.push(g)
  }
  const hair=mat([0x221a19,0x1e1518,0x753723][id]);hair.roughness=.52
  const cut=new T.Mesh(mergeGeometries(locks),hair)
  if(id===1){
    cut.scale.set(1.02,.69,.91);cut.position.y=.068
    part(head,hair,0,.235,-.096,.065,.071,.064)
    part(head,mat(0xf4af5c),0,.209,-.077,.064,.016,.049)
    for(let i=0;i<8;i++)part(head,hair,.056*Math.sin(i*2.4),.239+.038*Math.cos(i*2.4),-.099,.028,.033,.05)
  }
  if(id===2){
    cut.rotation.z=.17;cut.position.x=.031
    for(const s of [-1,1])part(head,hair,s*.074,.099,-.04,.025,.11,.077)
    part(head,hair,0,.073,-.093,.084,.143,.042)
  }
  head.add(cut)
  part(head,hair,0,.132,-.061,.08,.105,.062)
  part(head,hair,0,.182,-.007,.082,.061,.104)
  for(const s of [-1,1]){
    part(head,hair,s*.07,.143,-.017,.013,.043,.064)
    part(head,mat(0x16232e),s*.087,.084,0,.01,.017,.012)
    part(head,new T.MeshBasicMaterial({color:0x83efff}),s*.095,.084,.003,.003,.008,.004)
  }
  return (time:number)=>{
    const blink=Math.max(.06,Math.min(1,Math.abs((time+.3)%3.73-1.86)*13))
    for(const e of eyes)e.scale.y=blink
  }
}

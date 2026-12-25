import * as T from 'three'
const points:[number,number,number,string][]=[
  [1,-2.5,8,'The last bus left with its lights on.'],
  [1,3.6,-20,'We left a beacon at the crossing.'],
  [2,-5.4,11,'The tower heard us through the storm.'],
  [2,4.3,-5,'One signal kept repeating our names.'],
  [3,5.7,-97,'Every light in this room is a voice.'],
  [3,-4,-134,'Someone saved a place for you.'],
]
const palette=['Polar','Ember','Jade','Orchid','Solar Gold']
export function makeMemories(scene:T.Scene,paint:(n:number)=>void){
  let mask=0,skin=0,gold=false
  try{mask=Number(localStorage.getItem('et.memories'))&63;gold=localStorage.getItem('horizon.gold')==='1';skin=Number(localStorage.getItem('et.coat'))||0}catch{}
  const count=()=>points.filter((_,i)=>mask&(1<<i)).length
  const limit=()=>Math.floor(count()/2)
  if(skin!==4||!gold)skin=Math.max(0,Math.min(skin,limit()));paint(skin)
  const group=new T.Group();scene.add(group)
  const crystal=new T.OctahedronGeometry(.33)
  const gems=points.map(([,x,z])=>{
    const g=new T.Group()
    const diamond=new T.Mesh(crystal,new T.MeshBasicMaterial({color:0xff9b40,toneMapped:false}))
    diamond.scale.y=1.75;g.add(diamond)
    g.add(new T.Mesh(new T.TorusGeometry(.64,.024,6,36),new T.MeshBasicMaterial({color:0xffdd99})))
    g.position.set(x,1,z);group.add(g);return g
  })
  let time=0
  return {
    award(){
      gold=true;skin=4;paint(skin)
      try{localStorage.setItem('horizon.gold','1');localStorage.setItem('et.coat','4')}catch{}
    },
    journal(){
      const el=document.getElementById('entries')!
      el.replaceChildren()
      points.forEach(([m,,,line],i)=>{
        const row=document.createElement('p')
        row.textContent='0'+m+'   /   '+((mask&(1<<i))?line:'Unrecovered')
        row.className=mask&(1<<i)?'found':''
        el.append(row)
      })
    },
    change(){
      if(!limit()&&!gold)return 'Find two amber crystals to unlock a suit.'
      skin=skin===4?0:skin===limit()&&gold?4:(skin+1)%(limit()+1);paint(skin)
      try{localStorage.setItem('et.coat',String(skin))}catch{}
      return 'Suit  /  '+palette[skin]
    },
    update(m:number,p:T.Vector3,playing:boolean,dt:number,notify:(s:string)=>void){
      group.visible=playing
      if(!playing)return
      time+=dt
      let distance=Infinity
      gems.forEach((gem,i)=>{
        gem.visible=points[i][0]===m&&!(mask&(1<<i))
        if(!gem.visible)return
        gem.rotation.y=time*1.7;gem.position.y=1+.15*Math.sin(time*3)
        const d=Math.hypot(p.x-gem.position.x,p.z-gem.position.z)
        if(d<1.4&&p.y<1.8){
          mask|=1<<i;gem.visible=false
          try{localStorage.setItem('et.memories',String(mask))}catch{}
          if(count()%2===0)this.changeToNewest()
          notify(points[i][3]+(count()%2===0?'  •  '+palette[skin]+' suit unlocked!':''))
        }else distance=Math.min(d,distance)
      })
      const label='◆  '+count()+' / 6     '+(distance===Infinity?'Sector clear':Math.ceil(distance)+' m')+'   ·   V  '+palette[skin]
      const el=document.getElementById('memories')!
      if(el.textContent!==label)el.textContent=label
    },
    changeToNewest(){skin=limit();paint(skin);try{localStorage.setItem('et.coat',String(skin))}catch{}}
  }
}

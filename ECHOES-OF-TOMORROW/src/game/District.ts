import {wetStreet} from './WetStreet'
import * as T from 'three'

let seed=412
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}

function texture(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  const el=document.createElement('canvas')
  el.width=w;el.height=h;draw(el.getContext('2d')!)
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// Bake road grit, expansion joints and reflected light into a repeating tile.
function asphalt(arcade=false){
  const map=texture(512,1024,c=>{
    c.fillStyle='#263144';c.fillRect(0,0,512,1024)
    function wash(x:number,y:number,w:number,h:number,col:string){
      c.save();c.translate(x,y);c.scale(w,h)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,col);g.addColorStop(1,'transparent')
      c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    wash(55,350,208,470,arcade?'#258aaf':'#59a0b5')
    wash(480,690,196,485,arcade?'#b57a42':'#dd8856')
    wash(251,530,52,605,'#75678a')
    for(let i=0;i<21000;i++){
      c.fillStyle=rand()>.5?'#040d192a':'#b5c4dd12'
      c.fillRect(rand()*512,rand()*1024,rand()*23,.4+rand()*1.3)
    }
    for(const x of [58,134,203,302,379,452]){
      const g=c.createLinearGradient(x-20,0,x+20,0)
      g.addColorStop(0,'transparent');g.addColorStop(.5,'#03081635');g.addColorStop(1,'transparent')
      c.fillStyle=g;c.fillRect(x-20,0,40,1024)
    }
    const data=c.getImageData(0,0,512,1024)
    for(let i=0;i<data.data.length;i+=4){
      const grain=(rand()-.5)*38
      for(let j=0;j<3;j++)data.data[i+j]+=grain
    }
    c.putImageData(data,0,0)
    for(const y of [1,511]){
      c.fillStyle='#0e182a99';c.fillRect(0,y,512,2)
      c.fillStyle='#ffffff27';c.fillRect(0,y+2,512,1)
    }
    if(!arcade){
      c.fillStyle='#d3deea88'
      for(const x of [12,496])c.fillRect(x,0,4,1024)
      for(const x of [126,382])for(let i=0;i<4;i++)c.fillRect(x,i*256,4,90)
      for(const y of [320,810]){
        c.fillStyle='#0b111c';c.fillRect(18,y,16,30)
        c.fillStyle='#49505a';for(let i=1;i<7;i++)c.fillRect(18,y+4*i,16,1)
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(1,arcade?7:7.5)
  return new T.MeshStandardMaterial({map,roughness:.36,metalness:.12,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.45})
}

const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1)
const wheel=new T.CylinderGeometry(1,1,1,16).rotateZ(Math.PI/2)
const paint=new T.MeshStandardMaterial({metalness:.16,roughness:.65})
const bulbs=new T.MeshBasicMaterial({toneMapped:false})
class Batch{
  data=new Map<T.BufferGeometry,Map<T.Material,{m:T.Matrix4,c:T.Color}[]>>()
  put(x:number,y:number,z:number,w:number,h:number,d:number,color:number,lit=false,geo:T.BufferGeometry=cube,angle=0){
    const mat=lit?bulbs:paint
    if(!this.data.has(geo))this.data.set(geo,new Map())
    const row=this.data.get(geo)!
    if(!row.has(mat))row.set(mat,[])
    const m=new T.Matrix4().makeRotationX(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    row.get(mat)!.push({m,c:new T.Color(color)})
  }
  finish(root:T.Object3D){
    this.data.forEach((row,geo)=>row.forEach((items,mat)=>{
      const mesh=new T.InstancedMesh(geo,mat,items.length)
      items.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
      root.add(mesh)
    }))
  }
}

function sign(root:T.Object3D,title:string,x:number,y:number,z:number,width:number,accent:string,rotation=0){
  const map=texture(512,96,c=>{
    c.fillStyle='#111e31';c.fillRect(0,0,512,96)
    c.fillStyle=accent;c.fillRect(0,0,512,5);c.fillRect(12,19,52,56)
    c.fillStyle='#101826';c.font='bold 31px sans-serif';c.fillText('07',20,58)
    c.fillStyle='#f3fafc';c.font='bold 39px sans-serif';c.fillText(title,84,62,410)
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*96/512),new T.MeshBasicMaterial({map,toneMapped:false}))
  mesh.position.set(x,y,z);mesh.rotation.y=rotation;root.add(mesh)
}

export function createDistrict(scene:T.Scene,city:T.Group,collide:(...args:[number,number,number,number,number,number])=>void){
  const shared=new T.Group(),arcade=new T.Group(),lab=new T.Group(),archive=new T.Group()
  scene.add(shared,arcade,lab,archive)
  const reflect=wetStreet(scene)
  const glow=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [a,b] of [[0,1],[.06,.8],[.21,.31],[.56,.09],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const pools=new Map<number,T.MeshBasicMaterial>()
  function pool(root:T.Object3D,x:number,y:number,z:number,w:number,d:number,color:number){
    if(!pools.has(color))pools.set(color,new T.MeshBasicMaterial({color,map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.52}))
    const plane=new T.Mesh(new T.PlaneGeometry(w,d),pools.get(color))
    plane.rotation.x=-Math.PI/2;plane.position.set(x,y,z);root.add(plane)
  }
  function halo(root:T.Object3D,x:number,y:number,z:number,col:number,size=2){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.74}))
    sprite.position.set(x,y,z);sprite.scale.setScalar(size);root.add(sprite)
  }
  const leaves=texture(256,256,c=>{
    for(let k=0;k<1700;k++){
      const a=rand()*6.28,r=Math.sqrt(rand())*115
      c.fillStyle=['#355643','#547353','#8aac65','#c2c67a','#506345'][k%5]
      c.beginPath();c.ellipse(128+r*Math.cos(a),128+r*Math.sin(a),3+rand()*6,2+rand()*2,rand()*3,0,6.29);c.fill()
    }
  })
  const foliage=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({map:leaves,side:T.DoubleSide,alphaTest:.46}),16*17*3)
  const branch=new T.Object3D()
  let leaf=0
  city.add(foliage)
  const streets=new Batch(),put=streets.put.bind(streets)
  const towers=new Batch(),add=towers.put.bind(towers)
  const steel=0x45546a,ink=0x131c28,ice=0x91eaff,amber=0xffbd75
  // A second ring of office towers behind the playable district.
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32,r=80+rand()*28,x=Math.sin(a)*r,z=Math.cos(a)*r-18,h=8+rand()*46
    add(x,h/2-4,z,7,h+8,7,0x273548)
    add(x,h+1,z,4,2,4,steel)
    add(x,h+3,z,.1,5,.1,steel)
    add(x,h+5.5,z,.21,.21,.21,0xff4937,true)
    for(let j=1;j<h/2;j++)if(rand()>.45)add(x,j*2,z+3.54,5.7,.33,.1,rand()>.5?0x9ebcd1:0xffcf90,true)
  }
  towers.finish(shared)
  // City avenue, crosswalks, traffic lights and parked vehicles.
  const tarmac=asphalt()
  tarmac.color.set(0xa1acbf);tarmac.emissiveIntensity=.21
  for(const child of city.children){
    if(child instanceof T.Mesh&&child.position.y===.012){child.material=tarmac;child.position.y=.017;child.updateMatrix()}
    if(child instanceof T.Mesh&&child.position.y===.014)child.material=tarmac
  }
  for(const z of [-7.7,7.7])for(let i=-8;i<=8;i++)put(i*.65,.064,z,.4,.009,1.95,0xadc6cb)
  for(const s of [-1,1]){
    put(s*5.96,2.55,6*s,.14,5.1,.14,steel)
    put(s*4.4,5,6*s,3.24,.12,.12,steel)
    put(s*3.2,4.45,6*s,.49,1.4,.39,ink)
    for(let i=0;i<3;i++)put(s*3.2,4.9-i*.43,6*s+.22,.164,.164,.08,i===0?0xff4428:0x141722,true,ball)
    halo(city,s*3.2,4.91,6*s+.38,0xff3322,2.8)
    for(let i=0;i<7;i++){
      const z=47-i*16,x=s*6.45,col=s<0?ice:amber
      put(x,2.9,z,.12,5.8,.12,steel)
      put(x,.52,z,.28,1.04,.28,ink)
      put(x-s*.8,5.75,z,1.78,.1,.1,steel)
      put(x-s*1.8,5.72,z,.9,.14,.43,ink)
      put(x-s*1.8,5.62,z,.8,.06,.38,col,true)
      halo(city,x-s*1.8,5.55,z,col,6.4)
      pool(city,x-s*1.8,.072,z,6.5,13,col)
    }
  }
  function car(x:number,z:number,body:number,dir:number){
    collide(x,.7,z,.96,.7,2.15)
    put(x,.12,z,2.08,.04,4.56,0x070c14)
    put(x,.55,z,1.95,.48,4.38,body)
    put(x,.78,z,1.87,.22,4.13,body)
    put(x,1.1,z-.13*dir,1.66,.51,1.94,0x152a3a)
    put(x,1.38,z-.14*dir,1.7,.105,1.99,body)
    for(const side of [-1,1]){
      put(x,1.1,z+side*1.16-.13*dir,1.66,.12,.76,0x314661,false,cube,side*.78)
      put(x,.47,z+side*2.195,1.78,.19,.04,ink)
      put(x,.55,z+side*2.228,.44,.135,.02,0xbbc8cf,true)
      put(x+side*.834,1.1,z-.14*dir,.06,.58,.1,ink)
      put(x+side*.94,1,z+.77*dir,.22,.12,.26,body)
      halo(city,x+side*.625,.7,z+2.25*dir,0x91deff,1.85)
      halo(city,x+side*.61,.7,z-2.25*dir,0xff2810,1.75)
      put(x+side*.625,.7,z+2.2*dir,.47,.115,.035,0xedffff,true)
      put(x+side*.61,.7,z-2.2*dir,.59,.095,.03,0xff3626,true)
      for(const f of [-1,1]){
        put(x+.91*side,.365,z+f*1.41,.344,.26,.344,0x090c10,false,wheel)
        put(x+1.05*side,.365,z+f*1.41,.21,.04,.21,0x8a99a7,false,wheel)
        put(x+.98*side,.79,z+.6*f,.025,.048,.22,0xbabdc0)
      }
    }
    pool(city,x,.075,z-dir*2.5,2.8,4,0xff3923)
  }
  car(-4.7,12,0xa6b9c5,1);car(4.72,-11,0xac4429,-1);car(-4.7,-18,0x397184,1)
  car(4.7,29,0x8595a0,1);car(4.65,-42,0xadb5c8,-1);car(-4.7,-56,0x206589,-1)
  for(const s of [-1,1]){
    for(const z of [-51,-37,-21,-10,10,24,37,52]){
      const x=s*7.35
      put(x,.32,z,1.3,.53,1.62,0x545963)
      put(x,.6,z,1.18,.08,1.5,0x191c20)
      put(x,1.95,z,.22,3.2,.22,0x57372c)
      for(let i=0;i<17;i++){
        const dx=rand()*2.25-1.12,dz=rand()*2.2-1.1
        branch.position.set(x+dx,3.42+rand()*1.8-.6*Math.abs(dx),z+dz)
        branch.scale.setScalar(1.35+rand()*.75)
        for(let j=0;j<3;j++){
          branch.rotation.set(rand()-.5,i+j*1.047,rand()-.5)
          branch.updateMatrix();foliage.setMatrixAt(leaf++,branch.matrix)
        }
      }
      collide(x,.55,z,.66,.55,.82)
    }
    for(const z of [-43,-30,-17,15,31,46]){
      const x=10.45*s
      put(x,2.32,z,3.6,4.64,10.2,0x334053)
      put(s*8.6,1.73,z,.1,2.86,9.92,0x192b3a)
      for(let j=-4;j<=4;j++){
        put(s*8.51,1.84,z+j,.05,2.32,.87,(j+z)%3?0x946442:0x354963,true)
        put(s*8.46,1.1,z+j,.07,.67,.8,ink)
      }
      put(s*8.16,3.21,z,1.35,.14,10.34,ink)
      put(s*7.5,3.14,z,.09,.07,10.3,s>0?amber:ice,true)
      sign(city,['NIGHT CAFE','EAST MARKET','METRO  →','REPAIR','BOOKS','CENTRAL'][[-43,-30,-17,15,31,46].indexOf(z)],s*8.51,3.94,z,6.4,s>0?'#ffad63':'#80efff',-s*Math.PI/2)
      pool(city,s*7.1,.18,z,5.6,12,s>0?0xff782c:0x12d3ff)
      for(const k of [-1,1])halo(city,s*7.42,3.1,z+3.95*k,s>0?0xff9137:0x28dcff,3.8)
      collide(x,2.3,z,1.82,2.3,5.1)
    }
  }
  for(const [x,z] of [[7.1,15],[-7.1,-15]]){
    put(x,2.83,z,1.88,.17,5.6,steel)
    put(x,2.72,z,1.63,.04,5.4,0xffdeab,true)
    for(const d of [-2.45,2.45])put(x,1.45,z+d,.11,2.9,.11,steel)
    put(x,.6,z,.63,.12,3.3,0xa16b47)
    for(const d of [-1.4,1.4])put(x,.36,z+d,.42,.56,.12,steel)
    sign(city,'BUS STOP',x,2.27,z+2.53,1.86,'#ffc256')
    collide(x,.45,z,.37,.45,1.7)
  }
  sign(city,'QUIET DISTRICT',0,7.14,-33.48,6.6,'#55deed')
  streets.finish(city)
  // Raised commuter railway visible in every outdoor district.
  const rail=new Batch(),train=new T.Group(),cars=new Batch()
  shared.add(train)
  for(const x of [-52,-32,-12,12,32,52])rail.put(x,3,-64,1.5,19,2.1,steel)
  rail.put(0,12,-64,142,1.2,4,steel)
  rail.put(0,12.5,-61.96,142,.09,.09,ice,true)
  for(let i=-2;i<=2;i++){
    const x=i*9.35
    cars.put(x,10.25,-64,9,2.75,2.8,0xb5c8d1)
    cars.put(x,9.5,-62.56,9,.36,.08,0xf05329,true)
    cars.put(x,11.76,-64,8,.32,2.3,steel)
    for(let k=-3;k<=3;k++)cars.put(x+k*1.14,10.63,-62.55,.94,.91,.08,k===-2?0x364363:0xffdcb3,true)
  }
  rail.finish(shared);cars.finish(train)
  const deck=new Batch()
  for(const s of [-1,1]){
    const surface=new T.Mesh(new T.PlaneGeometry(7,112),asphalt(true))
    surface.position.set(s*4,.004,-30);surface.rotation.x=-Math.PI/2;arcade.add(surface)
    deck.put(s*7.7,.35,-30,.35,.72,112,0x677283)
    deck.put(s*7.7,.9,-30,.13,.12,112,0xbbc8c8)
    for(let z=20;z>-85;z-=4){
      deck.put(s*7.7,.73,z,.1,.45,.12,steel)
      deck.put(s*7.51,.48,z,.05,.09,1,s<0?ice:amber,true)
      if(z%16===0){
        deck.put(s*8,3.6,z,.13,7.2,.13,steel)
        deck.put(s*7.35,7.17,z,1.46,.09,.16,steel)
        deck.put(s*6.72,7.11,z,.65,.07,.21,0xffffed,true)
        halo(arcade,s*6.72,7.03,z,s<0?ice:amber,2.6)
      }
    }
  }
  // Quays sit below the track. Reflect the pier lights in a dark tidal channel.
  const water=texture(512,512,c=>{
    c.fillStyle='#101e36';c.fillRect(0,0,512,512)
    for(let i=0;i<16000;i++){
      c.fillStyle=rand()>.4?'#37629333':'#060f2533'
      c.fillRect(rand()*512,rand()*512,rand()*32,rand()*2)
    }
    for(const x of [76,197,358,456]){
      for(let j=0;j<230;j++){
        c.fillStyle=x>260?'#f7984d66':'#67e6ff66'
        c.fillRect(x+(rand()-.5)*28,rand()*512,rand()*14,1)
      }
    }
  })
  water.wrapS=water.wrapT=T.RepeatWrapping;water.repeat.set(10,10)
  const bay=new T.Mesh(new T.PlaneGeometry(240,280),new T.MeshBasicMaterial({map:water}))
  bay.position.set(0,-5.6,-30);bay.rotation.x=-Math.PI/2;shared.add(bay)
  const harbor=new Batch()
  for(const s of [-1,1]){
    harbor.put(26*s,-4.8,-32,11,2.3,165,steel)
    for(let i=0;i<18;i++){
      const z=24-8*i,h=4+rand()*14,x=s*(25+rand()*3)
      harbor.put(x,h/2-3.7,z,7,h,7,0x253549)
      harbor.put(x,h-3.66,z,7.1,.22,7.1,0x526275)
      for(let j=1;j<h/1.7;j++)for(let k=-2;k<=2;k++){
        const lit=rand()<.56
        const color=lit?(rand()>.65?0xffc58a:0x82b6cf):0x1c263c
        harbor.put(x-s*3.52,j*1.65-3.7,z+1.22*k,.07,.58,.86,color,lit)
        harbor.put(x+1.22*k,j*1.65-3.7,z+3.52,.86,.58,.07,color,lit)
      }
      deck.put(s*7.37,-3,z,.64,5.8,1,steel)
      deck.put(s*20.55,-2,z,.15,3.3,.15,steel)
      deck.put(s*20.55,-.35,z,.45,.28,.45,s<0?ice:amber,true)
    }
  }
  for(let i=0;i<4;i++){
    const z=-12-i*18
    deck.put(0,9.15,z,17,.37,.46,steel)
    for(const s of [-1,1]){
      deck.put(s*8.09,4.5,z,.36,9,.48,steel)
      deck.put(s*4,8.94,z,6.6,.1,.28,s<0?ice:amber,true)
    }
  }
  deck.finish(arcade)
  const shore=new T.Group();shared.add(shore);harbor.finish(shore)
  const concrete=asphalt(true)
  concrete.color.set(0x777f90);concrete.emissiveIntensity=.23
  function floor(group:T.Group,width:number,depth:number,z:number){
    const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),concrete)
    mesh.position.set(0,.002,z);mesh.rotation.x=-Math.PI/2;group.add(mesh)
  }
  floor(lab,28,62,-3);floor(archive,28,82,-124)
  const logistics=new Batch(),server=new Batch()
  for(const s of [-1,1]){
    for(const z of [-5,-11,-21,23]){
      const x=s*10.9
      logistics.put(x,1.42,z,4,2.84,4.4,s<0?0xb15937:0x427299)
      for(let k=-6;k<=6;k++)logistics.put(x-s*2,1.44,z+k*.32,.19,2.72,.08,steel)
      for(const k of [-1,1])logistics.put(x+k*1.32,1.42,z+2.25,.11,2.8,.12,steel)
    }
    for(let i=0;i<11;i++){
      const z=-89-i*6.65,x=11.4*s
      server.put(x,2,z,1.8,4,4.25,ink)
      for(let j=0;j<11;j++){
        server.put(x-s*.95,.32+j*.32,z,.1,.25,4,steel)
        for(let k=0;k<4;k++)server.put(x-s*1.02,.32+j*.32,z+k-1.5,.035,.06,.21,rand()>.3?ice:amber,true)
      }
      server.put(x,6.9,z,1.1,.18,5.8,steel)
      server.put(x,6.81,z,.24,.08,5,0x87dfff,true)
      pool(archive,s*9,.04,z,4,6,ice)
    }
    for(const z of [-2,-15,-25]){
      logistics.put(s*7.45,3,z,.13,6,.13,steel)
      logistics.put(s*7.45,6,z,1.4,.41,.32,0xfff7d6,true)
      halo(lab,s*7.45,5.76,z,amber,4)
      pool(lab,s*6,.06,z,8,13,amber)
    }
  }
  logistics.finish(lab);server.finish(archive)
  sign(lab,'SIGNAL STATION',0,5,-31,8,'#ffac65')
  sign(archive,'MEMORY VAULT',0,6.2,-164,8,'#8f83ff')
  const flash=new T.SpotLight(0xffefd3,0,24,.46,.72,1.55)
  scene.add(flash,flash.target)
  const rainGeo=new T.BufferGeometry(),drops=[]
  for(let i=0;i<580;i++){
    const x=rand()*30-15,y=rand()*17,z=rand()*30-15
    drops.push(x,y,z,x+.021,y-.25,z)
  }
  rainGeo.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xc0dcff,opacity:.24,transparent:true,depthWrite:false}))
  scene.add(rain)
  let time=0,wet=true,light=false
  return {
    weather(){wet=!wet;return wet},
    light(){light=!light;return light},
    update(mode:number,dt:number,camera:T.Camera,p:T.Vector3,yaw:number,eco:boolean,playing:boolean,reflectOK:boolean){
      time+=dt;reflect(mode,time,reflectOK&&!eco && (wet||mode===3));water.offset.y=time*.028
      shore.visible=mode===4||mode===0;bay.visible=shore.visible;lab.visible=mode===2;archive.visible=mode===3;arcade.visible=mode===0;shared.visible=mode!==3
      train.position.y=4;train.position.x=(time*10+72)%144-72
      flash.intensity=light&&playing?175:0
      flash.position.set(p.x,1.62+p.y,p.z)
      flash.target.position.set(p.x+Math.sin(yaw)*8,.28,p.z+Math.cos(yaw)*8)
      rain.visible=wet&&mode!==3&&!eco
      if(rain.visible){
        rain.position.copy(camera.position);rain.position.y-=9
        const pos=rainGeo.getAttribute('position')
        for(let i=0;i<pos.count;i+=2){
          const y=(pos.getY(i)+17-dt*12)%17
          pos.setY(i,y);pos.setY(i+1,y-.25)
        }
        pos.needsUpdate=true
      }
    }
  }
}

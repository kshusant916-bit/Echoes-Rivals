import {MirrorRun} from './src/game/MirrorRun.ts'
import {EchoSystem} from './src/game/EchoSystem.ts'
import * as T from 'three'
import assert from 'node:assert/strict'
const panels={}
globalThis.document={getElementById:id=>panels[id]??={textContent:'',style:{},classList:{toggle(){}}}}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(),echo=new EchoSystem(scene)
const runner={root:new T.Group(),stride(){},resetAt(pos){this.root.position.copy(pos)}}
let ended=false
const race=new MirrorRun(scene,cam,runner,echo,()=>{},()=>ended=true)
function test(same,auto,dt){
  ended=false
  race.start(same)
  const route=JSON.stringify(race.course)
  for(let i=0;!ended&&i<10000;i++){
    if(auto)for(let arrow of panels.direction.textContent){
      if(arrow==='←')race.steer(-1)
      if(arrow==='→')race.steer(1)
    }
    race.update(dt)
  }
  assert(ended)
  if(auto) {assert.equal(race.pairs,18);assert.equal(race.longest,36)}
  else assert.equal(panels.result.textContent,'SIGNAL LOST')
  console.log(panels.result.textContent,panels.stats.textContent,race.score)
  return route
}
const first=test(false,true,1/60)
assert.equal(test(true,true,.04),first)
test(false,false,1/90)
for (let level=0;level<5;level++){
  race.level=level
  const route=test(false,true,1/60)
  assert.equal(test(true,true,.04),route)
  assert.equal(race.won,true)
  test(false,false,1/60)
  assert.equal(race.won,false)
}

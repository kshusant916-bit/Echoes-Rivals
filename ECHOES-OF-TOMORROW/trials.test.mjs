import {Trials} from './src/game/Trials.ts'
import * as T from 'three'
import assert from 'node:assert/strict'
const trials=new Trials(new T.Scene())
let active=0
function wall(){active++;return ()=>active--}
const pos=new T.Vector3(),dt=1/60
for(const mode of ['rush','ghost']) for(let i=0;i<5;i++){
  trials.start(mode,i,wall)
  assert.equal(active,4)
  if(mode==='rush'){
    assert.equal(trials.update(pos,35,()=>{}),'lost')
  }else{
    for(let f=0;f<3;f++){
      pos.set(6.4*Math.sin((trials.elapsed+2)*(.82+i*.12)),0,3+(i>=2?2.4*Math.cos((trials.elapsed+2)*1.3):0))
      const result=trials.update(pos,2,()=>{})
      if(f===2)assert.equal(result,'lost')
    }
  }
  trials.start(mode,i,wall);pos.set(0,0,16)
  let end
  for(let f=0;f<2400&&!end;f++){
    const target=trials.target(pos)
    const d=new T.Vector3(target.x-pos.x,0,target.z-pos.z)
    if(mode==='ghost'){
      for(const s of trials.scans)if(s.visible&&Math.abs(s.position.z-pos.z)<3&&Math.abs(s.position.x-pos.x)<2.85){
        d.x+=(pos.x>s.position.x?1:-1)*5
      }
    }
    pos.addScaledVector(d.normalize(),dt*7.8)
    pos.x=T.MathUtils.clamp(pos.x,-8,8)
    pos.y=trials.beams.some(b=>b.visible&&Math.abs(b.position.z-pos.z)<1.8)?1:0
    end=trials.update(pos,dt,()=>{})
  }
  console.log(mode,i+1,end,trials.score)
  assert.equal(end,'won')
}
trials.hide();assert.equal(active,0)

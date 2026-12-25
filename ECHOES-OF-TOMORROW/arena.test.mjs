import assert from 'node:assert/strict'
import {duel,simulate,rest,cpu} from './src/game/Duel.ts'
import {Arena} from './src/game/Arena.ts'
import {Scene,Vector3} from 'three'
const fire={...rest(),fire:true}
for(const i of [0,1,2]){
  const m=duel(0,1)
  for(let j=0;j<3400;j++)simulate(m,[i===0?fire:rest(),i===1?fire:rest()],.02)
  assert.equal(m.winner,i)
}
const match=duel(1,2)
for(let j=0;j<3400;j++)simulate(match,[rest(),cpu(match)],.02)
assert.equal(match.winner,1)
const a=new Arena(new Scene())
a.start(true)
let result
for(let j=0;!result&&j<4800;j++){
 const t=j/60
 result=a.update(1/60,new Vector3(4*Math.sin(t),0,11),true,[new Vector3(-4,0,9)],()=>{})
}
assert.equal(result,'won')
assert.equal(a.down,25)
console.log('PASS  Duel scoring, timeout, CPU, 5 waves with Echo')

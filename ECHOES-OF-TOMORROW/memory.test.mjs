import assert from 'node:assert/strict'
import * as T from 'three'
import {makeMemories} from './src/game/Memories.ts'
const saved=new Map()
globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
const el={textContent:''}
globalThis.document={getElementById:()=>el}
let skin=0,count=0
const scene=new T.Scene()
const memory=makeMemories(scene,n=>skin=n)
for(const [i,gem] of scene.children[0].children.entries()){
 const level=Math.floor(i/2)+1
 const point=new T.Vector3(gem.position.x,0,gem.position.z)
 memory.update(level,point,true,.02,()=>count++)
 memory.update(level,point,true,.02,()=>count++)
 assert.equal(count,i+1)
 assert.equal(skin,Math.floor(count/2))
}
assert.equal(memory.change(),'Suit  /  Polar')
memory.change()
makeMemories(new T.Scene(),n=>skin=n)
assert.equal(skin,1)
assert.equal(saved.get('et.memories'),'63')
console.log('PASS  Six memories, no duplicates, suit unlocks and persistence')

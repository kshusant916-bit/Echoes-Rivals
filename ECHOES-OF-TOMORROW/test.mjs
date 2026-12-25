import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { EchoSystem } from './src/game/EchoSystem.ts'
import { PuzzleSystem } from './src/game/PuzzleSystem.ts'
import { MissionSystem } from './src/game/MissionSystem.ts'
import { LostSignalSystem } from './src/game/LostSignalSystem.ts'
import { MemoryArchiveSystem } from './src/game/MemoryArchiveSystem.ts'

const scene = new Scene()
const stubCollider = () => () => {}
const at = (x,z) => new Vector3(x,0,z)
const dt = 1/60
function frames(n, step) {for(let i=0;i<n;i++)step()}
const echo = new EchoSystem(scene)
function hold(position) {
  echo.startRecording(position, Math.PI)
  frames(120,()=>echo.update(position,Math.PI,dt))
  echo.stopRecording(position,Math.PI)
}
const gate = new PuzzleSystem(scene,stubCollider,()=>{})
const exit = new MissionSystem(scene)
const b=at(2.25,-27.5)
gate.update(b,[],dt)
assert(!gate.isUnlocked)
hold(at(-2.25,-27.5))
assert(echo.spawnEcho())
frames(100,()=>{echo.update(b,Math.PI,dt);gate.update(b,echo.playbackPositions,dt)})
assert.equal(gate.gateStatus,'OPEN')
assert(exit.update(at(0,-47.2),gate.isUnlocked,dt))
gate.restartFromCheckpoint()
assert(gate.isUnlocked)
gate.restartFromCheckpoint(true)
assert(!gate.isUnlocked)
console.log('PASS  Gate, recording, playback, checkpoint and fresh start')
const lab=new LostSignalSystem(scene,stubCollider)
lab.setVisible(true)
frames(90,()=>lab.update(at(3.6,5),[],dt))
assert(!lab.relayActive[1])
frames(60,()=>lab.update(at(3.6,5),[at(-3.6,5)],dt))
assert(lab.relayActive[0]&&lab.relayActive[1])
for(let i=0;i<210&&!lab.relayStatuses[2].includes('PULSE -');i++)lab.update(at(0,0),[],dt)
lab.update(at(0,-3.5),[],dt)
frames(180,()=>lab.update(at(0,-3.5),[],dt))
assert(lab.isBridgeActive)
assert(lab.update(at(0,-28.6),[],dt))
lab.setVisible(false)
console.log('PASS  Signal relays, pulse, bridge and portal')
const archive=new MemoryArchiveSystem(scene,stubCollider,()=>{})
archive.setVisible(true)
archive.restart(true)
for(const [xs,z] of [[[-4,4],-101],[[-5,0,5],-124],[[-5,0,5],-145]]){
  echo.reset()
  xs.forEach(x=>hold(at(x,z)))
  echo.spawnEcho()
  frames(60,()=>{echo.update(b,Math.PI,dt);archive.update(b,echo.playbackPositions,dt)})
}
assert.equal(archive.checkpoint,2)
for(const x of [-5,-3,0,3,5])archive.update(at(x,-152),[],dt)
assert(archive.isCoreUnlocked)
assert(archive.update(at(0,-159),[],dt))
console.log('PASS  Multi-Echo chambers, timed sequence and AI core')

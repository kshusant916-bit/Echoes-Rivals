import * as THREE from 'three'
import type RAPIER from '@dimforge/rapier3d-compat'
import { loadRapier } from './rapier'

import {rig,dress} from './Runner'
export async function createPlayer(scene: THREE.Scene, world: RAPIER.World) {
  const RAPIER = await loadRapier()
  // Keep the original Rapier capsule for reliable ground detection and building collision.
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 1.2, 16).setLinearDamping(0).setAngularDamping(10).lockRotations().setCcdEnabled(true))
  world.createCollider(RAPIER.ColliderDesc.capsule(0.62, 0.36).setFriction(0.05), body)

  const {root,pose,signal,choose,aim}=rig()
  scene.add(root)
  let movement=0,air=0,landing=0,turn=0,run=0,wasGrounded=true
  let buffer=0,grace=0
  const soft=document.createElement('canvas');soft.width=soft.height=64
  const ctx=soft.getContext('2d')!,fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#fff');fade.addColorStop(.34,'#ffffffba');fade.addColorStop(1,'#ffffff00')
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64)
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.78,24),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(soft),color:0x00030a,transparent:true,opacity:.89,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  scene.add(shadow)
  const desiredVelocity = new THREE.Vector3()
  const blend = new THREE.Vector3()
  let walkTime = 0
  let animationTime = 0
  const respawnPosition = new THREE.Vector3(0, 0, 16)
  let respawnYaw = Math.PI
  const resetAt = (position: THREE.Vector3, yaw: number) => {
    body.setTranslation({ x: position.x, y: position.y + 1.005, z: position.z }, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    root.position.set(position.x, position.y + 0.025, position.z)
    shadow.position.set(position.x,.055,position.z)
    root.rotation.set(0, yaw, 0)
    desiredVelocity.set(0, 0, 0)
    blend.set(0, 0, 0)
    walkTime = 0
    animationTime = 0
    movement=air=landing=turn=run=buffer=grace=0;wasGrounded=true
    pose(0,0,0,0,0)
  }
  return {
    root,signal,choose,aim,pose,paint:dress,shadow,
    idle(t:number){pose(0,t,0,0,0)},
    stride(t:number){
      pose(t*12,t,1,1,0,0,(root.rotation.y-Math.PI)*2)
      shadow.position.set(root.position.x,.055,root.position.z)
    },
    reset() {
      resetAt(respawnPosition, respawnYaw)
    },
    setRespawnPoint(position: THREE.Vector3, yaw = Math.PI) {
      respawnPosition.copy(position)
      respawnYaw = yaw
    },
    resetAt(position: THREE.Vector3, yaw = Math.PI) {
      resetAt(position, yaw)
    },
    update(forward: number, strafe: number, yaw: number, delta: number, jump: boolean, sprint=false) {
      const length = Math.hypot(forward, strafe) || 1
      const fx = Math.sin(yaw), fz = Math.cos(yaw)
      const rx = -Math.cos(yaw), rz = Math.sin(yaw)
      desiredVelocity.set((fx * forward + rx * strafe) / length * (sprint?7.8:3.35), 0, (fz * forward + rz * strafe) / length * (sprint?7.8:3.35))
      const current = body.linvel()
      blend.set(current.x, 0, current.z).lerp(desiredVelocity, 1 - Math.exp(-(forward||strafe?10:16) * delta))
      const grounded = body.translation().y <= 1.02 && current.y <= 0.15
      if(jump)buffer=.13
      else buffer=Math.max(0,buffer-delta)
      grace=grounded ? .09 : Math.max(0,grace-delta)
      const leap=buffer>0&&grace>0
      if(leap)buffer=grace=0
      body.setLinvel({x:blend.x,y:leap?7.2:current.y,z:blend.z},true)

      const p = body.translation()
      root.position.set(p.x, p.y - 0.98, p.z)
      shadow.position.set(p.x,.055,p.z)
      shadow.material.opacity=.89/(1+Math.max(0,p.y-.98))
      animationTime+=delta
      const speed=Math.hypot(current.x,current.z)
      const damp=THREE.MathUtils.damp
      const aim=speed>.35?Math.atan2(current.x,current.z):root.rotation.y
      const diff=aim-root.rotation.y
      const angle=Math.atan2(Math.sin(diff),Math.cos(diff))
      root.rotation.y+=angle*(1-Math.exp(-13*delta))
      turn=damp(turn,THREE.MathUtils.clamp(angle,-1,1),9,delta)
      movement=damp(movement,Math.min(1,speed/2.2),14,delta)
      run=damp(run,THREE.MathUtils.smoothstep(speed,3.8,7.8),10,delta)
      if(grounded&&!wasGrounded)landing=1
      wasGrounded=grounded
      landing=damp(landing,0,10,delta)
      air=damp(air,grounded?0:1,14,delta)
      walkTime+=Math.min(speed*4.35,12.7+run*3.7)*delta
      pose(walkTime,animationTime,movement,run,air,landing,turn)
      if (p.y < -8) resetAt(respawnPosition, respawnYaw)
    },
  }
}

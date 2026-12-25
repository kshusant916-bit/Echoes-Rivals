import * as THREE from 'three'
export function createFollowCamera(camera: THREE.PerspectiveCamera, clearance:(o:THREE.Vector3,d:THREE.Vector3,n:number)=>number) {
  const desired = new THREE.Vector3()
  const lookAt = new THREE.Vector3()
  return { update(target: THREE.Vector3, yaw: number, pitch: number, delta: number) {
    const distance = 5.1
    desired.set(target.x - Math.sin(yaw) * Math.cos(pitch) * distance, target.y + 2.1 + Math.sin(pitch) * distance, target.z - Math.cos(yaw) * Math.cos(pitch) * distance)
    const smooth = 1 - Math.exp(-7 * delta)
    camera.position.lerp(desired, smooth)
    lookAt.set(target.x, target.y + 1.41, target.z)
    const offset=desired.subVectors(camera.position,lookAt)
    const len=offset.length()
    if(len>.01){
      offset.normalize()
      const free=clearance(lookAt,offset,len)
      if(free<len)camera.position.copy(lookAt).addScaledVector(offset,free)
    }
    camera.lookAt(lookAt)
  } }
}

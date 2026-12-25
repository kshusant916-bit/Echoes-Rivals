import { loadRapier } from './rapier'

export async function createPhysics() {
  const RAPIER = await loadRapier()
  await RAPIER.init()
  const world = new RAPIER.World({ x: 0, y: -20, z: 0 })
  const floor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.1, 0))
  world.createCollider(RAPIER.ColliderDesc.cuboid(75, 0.1, 75), floor)
  for (const [x, z, sx, sz] of [[0, -74.8, 75, 0.2], [0, 74.8, 75, 0.2], [-74.8, 0, 0.2, 75], [74.8, 0, 0.2, 75]]) {
    const wall = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, 3, z))
    world.createCollider(RAPIER.ColliderDesc.cuboid(sx, 3, sz), wall)
  }
  world.timestep = 1 / 60
  const city: import('@dimforge/rapier3d-compat').RigidBody[] = []
  return {
    world,
    clearance(origin:{x:number,y:number,z:number},direction:{x:number,y:number,z:number},distance:number){
      const ray=new RAPIER.Ray(origin,direction)
      const hit=world.castRay(ray,distance,true,RAPIER.QueryFilterFlags.ONLY_FIXED)
      return hit?Math.max(.3,hit.timeOfImpact-.24):distance
    },
    addCityCollider(x:number,y:number,z:number,hx:number,hy:number,hz:number){
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,y,z))
      world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz),body)
      city.push(body)
    },
    cityVisible(show:boolean){ for(const body of city) body.setEnabled(show) },
    addBoxCollider(x: number, y: number, z: number, hx: number, hy: number, hz: number) {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z))
      world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz), body)
      return () => world.removeRigidBody(body)
    },
    addGateCollider(x: number, y: number, z: number, hx: number, hy: number, hz: number) {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z))
      world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz), body)
      return () => world.removeRigidBody(body)
    },
    step(delta:number) { if(delta>0){ world.timestep=delta; world.step() } },
  }
}

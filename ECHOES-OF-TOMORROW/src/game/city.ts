import * as THREE from 'three'

const box = new THREE.BoxGeometry(1, 1, 1)
const facetedTower = new THREE.CylinderGeometry(0.5, 0.64, 1, 8, 1)
const spireGeometry = new THREE.ConeGeometry(0.5, 1, 6, 1)
const buildingMaterials = ['#172234', '#1b2335', '#20243a', '#182b38'].map((color) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.12 }),
)
const neonMaterials = [
  new THREE.MeshBasicMaterial({ color: '#42d9ff' }),
  new THREE.MeshBasicMaterial({ color: '#a45bff' }),
  new THREE.MeshBasicMaterial({ color: '#ff985c' }),
]
const glassMaterials = [
  new THREE.MeshBasicMaterial({ color: '#45cfff', transparent: true, opacity: 0.32, depthWrite: false }),
  new THREE.MeshBasicMaterial({ color: '#be70ff', transparent: true, opacity: 0.34, depthWrite: false }),
]

type Instance = { position: THREE.Vector3; scale: THREE.Vector3; rotationY: number }
function addInstance(list: Instance[], x: number, y: number, z: number, sx: number, sy: number, sz: number, rotationY = 0) {
  list.push({ position: new THREE.Vector3(x, y, z), scale: new THREE.Vector3(sx, sy, sz), rotationY })
}
function addBatched(parent: THREE.Group, material: THREE.Material, list: Instance[]) {
  if (!list.length) return
  const mesh = new THREE.InstancedMesh(box, material, list.length)
  const matrix = new THREE.Matrix4()
  const rotation = new THREE.Quaternion()
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    rotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), item.rotationY)
    matrix.compose(item.position, rotation, item.scale)
    mesh.setMatrixAt(i, matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
  parent.add(mesh)
}
function addGeometryBatch(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, list: Instance[]) {
  if (!list.length) return
  const mesh = new THREE.InstancedMesh(geometry, material, list.length)
  const matrix = new THREE.Matrix4()
  const rotation = new THREE.Quaternion()
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    rotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), item.rotationY)
    matrix.compose(item.position, rotation, item.scale)
    mesh.setMatrixAt(i, matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
  parent.add(mesh)
}
function slab(parent: THREE.Group, material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = new THREE.Mesh(box, material)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  mesh.updateMatrix()
  mesh.matrixAutoUpdate = false
  parent.add(mesh)
}

export function createCity(scene: THREE.Scene, addCollider: (x: number, y: number, z: number, hx: number, hy: number, hz: number) => void) {
  const city = new THREE.Group()
  scene.add(city)
  slab(city, new THREE.MeshStandardMaterial({ color: '#111923', roughness: 0.95, metalness: 0.05 }), 0, -0.35, 0, 150, 0.7, 150)
  const road = new THREE.MeshStandardMaterial({ color: '#18232f', roughness: 0.78, metalness: 0.2 })
  const sidewalk = new THREE.MeshStandardMaterial({ color: '#303846', roughness: 0.86, metalness: 0.08 })
  slab(city, road, 0, 0.012, 0, 12, 0.04, 150)
  slab(city, road, 0, 0.014, 0, 150, 0.04, 10)
  slab(city, sidewalk, -7.1, 0.05, 0, 1.7, 0.1, 150)
  slab(city, sidewalk, 7.1, 0.05, 0, 1.7, 0.1, 150)
  slab(city, sidewalk, 0, 0.05, -6.1, 150, 0.1, 1.4)
  slab(city, sidewalk, 0, 0.05, 6.1, 150, 0.1, 1.4)

  // Raised curb lips and a restrained pavement grid make the street read at player height.
  const curb = new THREE.MeshStandardMaterial({ color: '#586777', roughness: 0.7, metalness: 0.25 })
  for (const x of [-6.12, 6.12]) slab(city, curb, x, 0.105, 0, 0.12, 0.1, 150)
  for (const z of [-5.12, 5.12]) slab(city, curb, 0, 0.105, z, 150, 0.1, 0.12)

  // One mesh per material keeps the skyline varied with only a handful of draw calls.
  const buildingInstances = buildingMaterials.map(() => [] as Instance[])
  const towerInstances = buildingMaterials.map(() => [] as Instance[])
  const spireInstances = buildingMaterials.map(() => [] as Instance[])
  const neonInstances = neonMaterials.map(() => [] as Instance[])
  const holograms = glassMaterials.map(() => [] as Instance[])
  let seed = 2089
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
    if (gx === 0 || gz === 0) continue
    const centerX = gx * 20, centerZ = gz * 20
    const count = 1 + Math.floor(rand() * 2)
    for (let n = 0; n < count; n++) {
      const width = 7 + rand() * 5, depth = 7 + rand() * 5, height = 13 + rand() * 30
      const x = centerX + (rand() - 0.5) * 5, z = centerZ + (rand() - 0.5) * 5
      const material = Math.floor(rand() * buildingMaterials.length)
      if (rand() > 0.82) addInstance(towerInstances[material], x, height / 2, z, width, height, depth)
      else addInstance(buildingInstances[material], x, height / 2, z, width, height, depth)
      addCollider(x, height / 2, z, width / 2, height / 2, depth / 2)
      // Setbacks, roof crowns, and vertical ribs break up the simple tower silhouettes.
      if (rand() > 0.34) {
        const crownHeight = 2 + rand() * 3
        addInstance(buildingInstances[1], x + (rand() - 0.5) * 1.4, height + crownHeight / 2, z + (rand() - 0.5) * 1.4, width * (0.48 + rand() * 0.18), crownHeight, depth * (0.48 + rand() * 0.18), rand() * 0.2)
      }
      if (rand() > 0.5) addInstance(buildingInstances[material], x, height * 0.76, z, width * 1.08, 0.38, depth * 1.08)
      const ribCount = width > 9 ? 3 : 2
      for (let rib = 0; rib < ribCount; rib++) {
        const rx = x - width * 0.34 + rib * width * 0.34
        addInstance(buildingInstances[1], rx, height * 0.5, z + depth / 2 + 0.04, 0.16, height * 0.96, 0.12)
      }
      if (rand() > 0.45) {
        const antennaHeight = 3.5 + rand() * 7
        if (rand() > 0.58) addInstance(spireInstances[1], x, height + antennaHeight / 2, z, 1.6, antennaHeight, 1.6)
        else addInstance(buildingInstances[1], x, height + antennaHeight / 2, z, 0.12, antennaHeight, 0.12)
        addInstance(neonInstances[Math.floor(rand() * 2)], x, height + antennaHeight, z, 0.55, 0.14, 0.55)
      }
      if(Math.abs(gx)===1){
        const face=x-Math.sign(x)*(width/2+.08)
        for(let row=0;row<Math.floor(height/2);row++) for(let col=-2;col<=2;col++){
          if((row*13+col*7+gz*23)%5===0) continue
          addInstance(neonInstances[Math.abs(gz+row+col)%8===0?2:(gx===1?0:1)],face,1.7+row*1.92,z+col*depth/6,.09,.2,depth*.093)
        }
        addInstance(neonInstances[gx===1?1:0],face,height*.5,z+depth*.474,.11,height,.12)
      }
      const side = rand() > 0.5 ? -1 : 1
      addInstance(neonInstances[Math.floor(rand() * neonMaterials.length)], x + side * (width / 2 + 0.025), height * (0.42 + rand() * 0.24), z, 0.055, Math.min(height * 0.5, 10), depth * 0.72)
      if (rand() > 0.5) addInstance(neonInstances[Math.floor(rand() * neonMaterials.length)], x, height * 0.23, z + depth / 2 + 0.03, width * 0.58, 0.16, 0.06)
      // Sparse lit windows create detail while sharing the same three instanced meshes.
      if (rand() > 0.3) {
        const windowMaterial = rand() > 0.52 ? 0 : 1
        const rows = Math.floor(height / 4)
        for (let row = 1; row < rows; row++) {
          if (rand() > 0.56) continue
          for (const offset of [-width * 0.27, width * 0.27]) {
            addInstance(neonInstances[windowMaterial], x + offset, row * 3.3, z + depth / 2 + 0.035, width * 0.13, 0.12, 0.045)
          }
          if (rand() > 0.45) for (const offset of [-depth * 0.28, depth * 0.28]) {
            addInstance(neonInstances[windowMaterial], x + width / 2 + 0.035, row * 3.3, z + offset, 0.045, 0.12, depth * 0.13)
          }
        }
      }
      if (rand() > 0.62) addInstance(neonInstances[2], x, height + 2.5, z, 0.12, 5, 0.12)

      // Floating ad plates sit on the avenue-facing wall; glyph bars imply alien typography.
      if (rand() > 0.78) {
        const sideX = Math.abs(x) < Math.abs(z)
        const faceX = sideX ? Math.sign(x) * (width / 2 + 0.11) : 0
        const faceZ = sideX ? 0 : Math.sign(z) * (depth / 2 + 0.11)
        const adY = height * (0.48 + rand() * 0.24)
        const adColor = Math.floor(rand() * glassMaterials.length)
        addInstance(holograms[adColor], x + faceX, adY, z + faceZ, sideX ? 0.08 : 3.1, 2.5, sideX ? 3.1 : 0.08)
        for (let glyph = 0; glyph < 3; glyph++) {
          const offset = (glyph - 1) * 0.58
          addInstance(neonInstances[adColor], x + faceX + (sideX ? 0.06 : offset), adY + 0.62, z + faceZ + (sideX ? offset : 0.06), sideX ? 0.05 : 0.75, 0.08, sideX ? 0.75 : 0.05)
        }
      }
    }
  }
  buildingInstances.forEach((instances, i) => addBatched(city, buildingMaterials[i], instances))
  towerInstances.forEach((instances, i) => addGeometryBatch(city, facetedTower, buildingMaterials[i], instances))
  spireInstances.forEach((instances, i) => addGeometryBatch(city, spireGeometry, buildingMaterials[i], instances))
  neonInstances.forEach((instances, i) => addBatched(city, neonMaterials[i], instances))
  holograms.forEach((instances, i) => addBatched(city, glassMaterials[i], instances))

  const laneMat = new THREE.MeshBasicMaterial({ color: '#d88d53', transparent: true, opacity: 0.48 })
  const laneMarks: Instance[] = []
  for (let z = -68; z <= 68; z += 8) addInstance(laneMarks, 0, 0.045, z, 0.12, 0.018, 3.2)
  for (let x = -68; x <= 68; x += 8) addInstance(laneMarks, x, 0.047, 0, 3.2, 0.018, 0.12)
  addBatched(city, laneMat, laneMarks)
  const sidewalkDetails: Instance[] = []
  for (let z = -65; z <= 65; z += 5) {
    for (const x of [-7.55, 7.55]) addInstance(sidewalkDetails, x, 0.112, z, 0.045, 0.012, 1.1)
  }
  addBatched(city, new THREE.MeshBasicMaterial({ color: '#617084', transparent: true, opacity: 0.55 }), sidewalkDetails)
  const lights: Instance[] = []
  const fixtures: Instance[] = []
  const streetProps: Instance[] = []
  const fixtureNeon = neonMaterials.map(() => [] as Instance[])
  for (let z = -60; z <= 60; z += 20) for (const x of [-8.3, 8.3]) {
    const variant = Math.abs(z / 20) % 3
    addInstance(lights, x, 1.5, z, variant === 1 ? 0.1 : 0.14, 3, variant === 1 ? 0.1 : 0.14)
    if (variant === 0) {
      addInstance(fixtures, x + Math.sign(x) * 0.45, 2.95, z, 1.0, 0.1, 0.12)
      addInstance(fixtureNeon[0], x + Math.sign(x) * 0.78, 2.86, z, 0.36, 0.1, 0.24)
    } else if (variant === 1) {
      addInstance(fixtures, x, 2.95, z, 0.62, 0.12, 0.62)
      addInstance(fixtureNeon[1], x, 3.03, z, 0.24, 0.12, 0.24)
    } else {
      addInstance(fixtures, x, 2.8, z, 0.42, 0.18, 0.42)
      addInstance(fixtureNeon[2], x, 2.92, z, 0.28, 0.08, 0.28)
    }
    addInstance(streetProps, x - Math.sign(x) * 0.65, 0.42, z + 4, 0.42, 0.84, 0.38)
    addInstance(fixtureNeon[variant], x - Math.sign(x) * 0.65, 0.74, z + 4.2, 0.3, 0.06, 0.035)
  }
  addBatched(city, buildingMaterials[1], fixtures)
  addBatched(city, sidewalk, streetProps)
  addBatched(city, neonMaterials[0], lights)
  fixtureNeon.forEach((instances, i) => addBatched(city, neonMaterials[i], instances))
  return {
    group: city,
    update(time: number) {
      const pulse = 0.9 + Math.sin(time * 1.35) * 0.1
      neonMaterials[0].color.setRGB(0.08 * pulse, 0.62 * pulse, 0.82 * pulse)
    },
  }
}

import * as THREE from 'three'

const GATE_Z = -34
const PLATE_A = new THREE.Vector3(-2.25, 0, -27.5)
const PLATE_B = new THREE.Vector3(2.25, 0, -27.5)
const PLATE_RADIUS = 1.05

const box = new THREE.BoxGeometry(1, 1, 1)
const plateBaseMaterial = new THREE.MeshStandardMaterial({ color: '#17232e', roughness: 0.5, metalness: 0.55 })
const gateFrameMaterial = new THREE.MeshStandardMaterial({ color: '#273949', roughness: 0.42, metalness: 0.66 })
const gatePanelMaterial = new THREE.MeshStandardMaterial({ color: '#101d2b', roughness: 0.35, metalness: 0.7 })
const gateTrimMaterial = new THREE.MeshBasicMaterial({ color: '#4fe4ff' })
const unlockedTrimMaterial = new THREE.MeshBasicMaterial({ color: '#72ffd5' })

type PlateVisual = {
  group: THREE.Group
  ring: THREE.MeshStandardMaterial
  core: THREE.MeshStandardMaterial
}

function addBox(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const object = new THREE.Mesh(box, material)
  object.position.set(x, y, z)
  object.scale.set(sx, sy, sz)
  parent.add(object)
  return object
}

function makePlate(scene: THREE.Scene, name: string, position: THREE.Vector3): PlateVisual {
  const group = new THREE.Group()
  group.name = name
  group.position.copy(position)
  scene.add(group)
  const ring = new THREE.MeshStandardMaterial({ color: '#12313e', emissive: '#147293', emissiveIntensity: 1.35, metalness: 0.5, roughness: 0.38 })
  const core = new THREE.MeshStandardMaterial({ color: '#173542', emissive: '#0b5670', emissiveIntensity: 0.85, metalness: 0.35, roughness: 0.48 })
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.08, 0.16, 20), plateBaseMaterial)
  base.position.y = 0.08
  group.add(base)
  const inset = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.035, 20), core)
  inset.position.y = 0.174
  group.add(inset)
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.065, 6, 24), ring)
  ringMesh.rotation.x = Math.PI / 2
  ringMesh.position.y = 0.19
  group.add(ringMesh)
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + i * Math.PI / 2
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), gateFrameMaterial)
    bolt.position.set(Math.cos(angle) * 0.94, 0.18, Math.sin(angle) * 0.94)
    group.add(bolt)
  }
  return { group, ring, core }
}

/** Two-player-source pressure plates and a latched, sliding energy gate. */
export class PuzzleSystem {
  private readonly plateA: PlateVisual
  private readonly plateB: PlateVisual
  private readonly gateRoot = new THREE.Group()
  private readonly leftLeaf = new THREE.Group()
  private readonly rightLeaf = new THREE.Group()
  private membrane!: THREE.MeshBasicMaterial
  private releaseGateCollider?: () => void
  private unlocked = false
  private activeA = false
  private activeB = false
  private opening = 0
  private readonly onUnlock: () => void
  private readonly createGateCollider: (x: number, y: number, z: number, halfX: number, halfY: number, halfZ: number) => () => void

  constructor(
    scene: THREE.Scene,
    createGateCollider: (x: number, y: number, z: number, halfX: number, halfY: number, halfZ: number) => () => void,
    onUnlock: () => void,
  ) {
    this.onUnlock = onUnlock
    this.createGateCollider = createGateCollider
    this.plateA = makePlate(scene, 'Forgotten Gate Plate A', PLATE_A)
    this.plateB = makePlate(scene, 'Forgotten Gate Plate B', PLATE_B)
    this.createGate(scene)
    this.releaseGateCollider = createGateCollider(0, 3.2, GATE_Z, 5.15, 3.2, 0.42)
  }

  get isPlateAActive() { return this.activeA }
  get isPlateBActive() { return this.activeB }
  get isUnlocked() { return this.unlocked }
  setVisible(visible: boolean) {
    this.plateA.group.visible = visible
    this.plateB.group.visible = visible
    this.gateRoot.visible = visible
    if(!visible){this.releaseGateCollider?.(); this.releaseGateCollider=undefined}
    else this.restartFromCheckpoint()
  }
  get gateStatus() {
    if (!this.unlocked) return 'LOCKED'
    return this.opening < 1 ? 'OPENING' : 'OPEN'
  }

  restartFromCheckpoint(fresh=false) {
    if(fresh) this.unlocked=false
    if(this.unlocked){this.releaseGateCollider?.();this.releaseGateCollider=undefined}
    this.activeA = this.unlocked
    this.activeB = this.unlocked
    this.opening = this.unlocked ? 1 : 0
    this.leftLeaf.position.x = -2.58 - this.opening * 5.3
    this.rightLeaf.position.x = 2.58 + this.opening * 5.3
    this.membrane.opacity = 0.16 * (1 - this.opening)
    this.setPlateActive(this.plateA, this.activeA)
    this.setPlateActive(this.plateB, this.activeB)
    if (!this.unlocked && !this.releaseGateCollider) {
      this.releaseGateCollider = this.createGateCollider(0, 3.2, GATE_Z, 5.15, 3.2, 0.42)
    }
  }

  update(playerPosition: THREE.Vector3, echoPosition: THREE.Vector3 | readonly THREE.Vector3[] | undefined, delta: number) {
    if (!this.unlocked) {
      this.activeA = this.isOnPlate(playerPosition, PLATE_A) || (echoPosition !== undefined && this.echoOnPlate(echoPosition, PLATE_A))
      this.activeB = this.isOnPlate(playerPosition, PLATE_B) || (echoPosition !== undefined && this.echoOnPlate(echoPosition, PLATE_B))
      this.setPlateActive(this.plateA, this.activeA)
      this.setPlateActive(this.plateB, this.activeB)
      if (this.activeA && this.activeB) {
        this.unlocked = true
        this.onUnlock()
      }
    } else {
      this.activeA = true
      this.activeB = true
      this.setPlateActive(this.plateA, true)
      this.setPlateActive(this.plateB, true)
    }

    if (this.unlocked && this.opening < 1) {
      this.opening = Math.min(1, this.opening + delta / 1.45)
      this.leftLeaf.position.x = -2.58 - this.opening * 5.3
      this.rightLeaf.position.x = 2.58 + this.opening * 5.3
      this.membrane.opacity = 0.16 * (1 - this.opening)
      if (this.opening >= 1) {
        this.releaseGateCollider?.()
        this.releaseGateCollider = undefined
      }
    }
  }

  private echoOnPlate(echoes: THREE.Vector3 | readonly THREE.Vector3[] | undefined, plate: THREE.Vector3) {
    if (!echoes) return false
    return (Array.isArray(echoes) ? echoes : [echoes]).some((position) => this.isOnPlate(position, plate))
  }

  private isOnPlate(position: THREE.Vector3, plate: THREE.Vector3) {
    const dx = position.x - plate.x
    const dz = position.z - plate.z
    return dx * dx + dz * dz <= PLATE_RADIUS * PLATE_RADIUS && Math.abs(position.y) <= 0.65
  }

  private setPlateActive(plate: PlateVisual, active: boolean) {
    plate.ring.emissive.set(active ? '#58ffd0' : '#147293')
    plate.ring.color.set(active ? '#9effe0' : '#12313e')
    plate.ring.emissiveIntensity = active ? 3.3 : 1.35
    plate.core.emissive.set(active ? '#29ffc2' : '#0b5670')
    plate.core.color.set(active ? '#aaffea' : '#173542')
    plate.core.emissiveIntensity = active ? 2.8 : 0.85
  }

  private createGate(scene: THREE.Scene) {
    this.gateRoot.position.z = GATE_Z
    scene.add(this.gateRoot)

    for (const x of [-5.35, 5.35]) {
      addBox(this.gateRoot, gateFrameMaterial, x, 3.25, 0, 0.5, 6.5, 0.8)
      addBox(this.gateRoot, gateTrimMaterial, x, 3.25, 0.43, 0.12, 6.15, 0.08)
      addBox(this.gateRoot, gateFrameMaterial, x, 0.18, 0, 1.05, 0.36, 1.15)
    }
    addBox(this.gateRoot, gateFrameMaterial, 0, 6.35, 0, 11.1, 0.62, 0.82)
    addBox(this.gateRoot, gateTrimMaterial, 0, 6.0, 0.43, 10.4, 0.12, 0.08)
    addBox(this.gateRoot, gateFrameMaterial, 0, 6.85, 0, 4.8, 0.28, 0.48)
    for (const x of [-1.4, 1.4]) addBox(this.gateRoot, gateTrimMaterial, x, 6.84, 0.27, 0.8, 0.07, 0.07)

    this.leftLeaf.position.x = -2.58
    this.rightLeaf.position.x = 2.58
    this.gateRoot.add(this.leftLeaf, this.rightLeaf)
    for (const [leaf, direction] of [[this.leftLeaf, -1], [this.rightLeaf, 1]] as const) {
      addBox(leaf, gatePanelMaterial, 0, 3.2, 0, 5.18, 5.9, 0.44)
      addBox(leaf, gateFrameMaterial, direction * 2.45, 3.2, 0.25, 0.18, 5.75, 0.12)
      addBox(leaf, gateFrameMaterial, -direction * 2.45, 3.2, 0.25, 0.18, 5.75, 0.12)
      addBox(leaf, gateTrimMaterial, direction * 2.45, 3.2, 0.34, 0.07, 5.45, 0.04)
      for (let row = 0; row < 5; row++) {
        addBox(leaf, gateTrimMaterial, direction * (0.44 + row * 0.22), 1.65 + row * 0.76, 0.245, 0.11, 0.11, 0.05)
      }
    }

    const membrane = new THREE.MeshBasicMaterial({ color: '#35cfff', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    this.membrane = membrane
    const field = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 5.7), membrane)
    field.position.set(0, 3.18, 0.29)
    this.gateRoot.add(field)

    // Approach lanes and plate links are emissive floor markings, with no textures or shadows.
    for (const x of [-1.05, 1.05]) {
      for (let i = 0; i < 5; i++) addBox(this.gateRoot, gateTrimMaterial, x, 0.045, 1.6 + i * 0.85, 0.055, 0.025, 0.38)
    }
    const crossbar = addBox(this.gateRoot, gateTrimMaterial, 0, 0.045, 7.2, 7.2, 0.025, 0.055)
    crossbar.material = unlockedTrimMaterial
  }
}



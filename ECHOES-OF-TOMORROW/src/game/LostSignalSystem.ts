import * as THREE from 'three'

const RELAY_ECHO = new THREE.Vector3(-3.6, 0, 5)
const RELAY_PLAYER = new THREE.Vector3(3.6, 0, 5)
const RELAY_TIMED = new THREE.Vector3(0, 0, -3.5)
const CHECKPOINT_SPAWN = new THREE.Vector3(0, 0, -7)
const EXIT = new THREE.Vector3(0, 0, -28.6)
const HOLD_ECHO = 0.8
const HOLD_PLAYER = 0.55
const PULSE_PERIOD = 3.2
const PULSE_START = 1.25
const PULSE_LENGTH = 0.82

type Relay = {
  name: string
  kind: 'echo' | 'player' | 'timed'
  position: THREE.Vector3
  group: THREE.Group
  ring: THREE.MeshStandardMaterial
  core: THREE.MeshStandardMaterial
  active: boolean
  hold: number
}

const box = new THREE.BoxGeometry(1, 1, 1)
const plateBase = new THREE.MeshStandardMaterial({ color: '#111b2c', metalness: 0.62, roughness: 0.4 })
const labShell = new THREE.MeshStandardMaterial({ color: '#172235', metalness: 0.48, roughness: 0.68 })
const labTrim = new THREE.MeshStandardMaterial({ color: '#34445c', metalness: 0.66, roughness: 0.38 })
const labGlow = new THREE.MeshBasicMaterial({ color: '#44c9ff' })
const purpleGlow = new THREE.MeshBasicMaterial({ color: '#b36bff' })

function addBox(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = new THREE.Mesh(box, material)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  parent.add(mesh)
  return mesh
}

function makeRelay(parent: THREE.Group, name: string, kind: Relay['kind'], position: THREE.Vector3, baseColor: string, glowColor: string): Relay {
  const group = new THREE.Group()
  group.name = name
  group.position.copy(position)
  parent.add(group)
  const ring = new THREE.MeshStandardMaterial({ color: baseColor, emissive: glowColor, emissiveIntensity: 1.2, metalness: 0.55, roughness: 0.34 })
  const core = new THREE.MeshStandardMaterial({ color: '#172a3e', emissive: glowColor, emissiveIntensity: 0.8, metalness: 0.35, roughness: 0.42 })
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 0.22, 16), plateBase)
  base.position.y = 0.11
  group.add(base)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.07, 16), core)
  disc.position.y = 0.255
  group.add(disc)
  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.07, 6, 24), ring)
  outer.rotation.x = Math.PI / 2
  outer.position.y = 0.29
  group.add(outer)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.1, 8), labTrim)
  mast.position.set(0, 0.82, 0)
  group.add(mast)
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), ring)
  orb.position.y = 1.45
  group.add(orb)
  const bands = new THREE.Mesh(box, ring)
  bands.position.set(0, 1.05, 0)
  bands.scale.set(0.62, 0.08, 0.08)
  group.add(bands)
  return { name, kind, position, group, ring, core, active: false, hold: 0 }
}

/** Mission 2 facility, three-source relay puzzle, energy bridge, checkpoint, and exit. */
export class LostSignalSystem {
  private readonly root = new THREE.Group()
  private readonly relays: [Relay, Relay, Relay]
  private readonly bridgeTiles: THREE.Mesh[] = []
  private readonly bridgeRails: THREE.MeshStandardMaterial
  private readonly portalRing: THREE.MeshStandardMaterial
  private readonly portalField: THREE.MeshBasicMaterial
  private rotatingExitRing!: THREE.Mesh
  private readonly createCollider: (x: number, y: number, z: number, hx: number, hy: number, hz: number) => () => void
  private readonly colliderDefinitions: Array<[number, number, number, number, number, number]> = []
  private colliderReleases: Array<() => void> = []
  private collidersEnabled = false
  private elapsed = 0
  private bridgeProgress = 0
  private barrier?:()=>void
  private checkpoint = false
  private completed = false
  private thirdWasOccupied = false
  private readonly relayStatusValues = ['ECHO REQUIRED', 'PLAYER REQUIRED', 'LOCKED']

  constructor(
    scene: THREE.Scene,
    createCollider: (x: number, y: number, z: number, hx: number, hy: number, hz: number) => () => void,
  ) {
    this.createCollider = createCollider
    scene.add(this.root)
    this.root.name = 'Mission 2 - Signal Research Facility'
    this.bridgeRails = new THREE.MeshStandardMaterial({ color: '#18364a', emissive: '#12688a', emissiveIntensity: 0.8, metalness: 0.48, roughness: 0.34 })
    this.portalRing = new THREE.MeshStandardMaterial({ color: '#192b42', emissive: '#354c87', emissiveIntensity: 0.7, metalness: 0.5, roughness: 0.34 })
    this.portalField = new THREE.MeshBasicMaterial({ color: '#4b63ff', transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })

    this.createFacility()
    this.relays = [
      makeRelay(this.root, 'Relay 1 - Echo Anchor', 'echo', RELAY_ECHO, '#14384b', '#30c9ff'),
      makeRelay(this.root, 'Relay 2 - Operator Link', 'player', RELAY_PLAYER, '#302044', '#b36bff'),
      makeRelay(this.root, 'Relay 3 - Timing Sync', 'timed', RELAY_TIMED, '#493321', '#ffad5b'),
    ]
    this.createBridge()
    this.createExitPortal()
    this.root.visible = false
  }

  get isComplete() { return this.completed }
  get hasCheckpoint() { return this.checkpoint }
  get checkpointSpawn() { return CHECKPOINT_SPAWN }
  get isBridgeActive() { return this.bridgeProgress >= 1 }
  get bridgeStatus() { return this.isBridgeActive ? 'ACTIVE' : this.bridgeProgress > 0 ? 'POWERING' : 'OFFLINE' }
  get relayStatuses() { return [...this.relayStatusValues] as [string, string, string] }
  get relayActive() { return this.relays.map((relay) => relay.active) as [boolean, boolean, boolean] }
  setVisible(visible: boolean) {
    if(!visible){this.barrier?.();this.barrier=undefined}
    this.root.visible = visible
    if (visible === this.collidersEnabled) return
    this.collidersEnabled = visible
    if (visible) this.colliderReleases = this.colliderDefinitions.map((definition) => this.createCollider(...definition))
    else {
      for (const release of this.colliderReleases) release()
      this.colliderReleases = []
    }
  }

  update(playerPosition: THREE.Vector3, echoPosition: THREE.Vector3 | readonly THREE.Vector3[] | undefined, delta: number) {
    if(!this.barrier && this.bridgeProgress===0) this.barrier=this.createCollider(0,2,-8.25,14,2,.1)
    this.elapsed += delta
    const echoOn = this.echoOnRelay(echoPosition, this.relays[0].position)
    const playerOnB = this.isOnRelay(playerPosition, this.relays[1].position)
    const playerOnC = this.isOnRelay(playerPosition, this.relays[2].position)

    if (!this.relays[0].active) {
      this.relays[0].hold = echoOn && playerOnB ? this.relays[0].hold + delta : 0
      if (this.relays[0].hold >= HOLD_ECHO) this.activate(this.relays[0])
      this.relayStatusValues[0] = echoOn ? 'ECHO SYNCING' : 'ECHO REQUIRED'
    } else this.relayStatusValues[0] = 'ONLINE'

    if (!this.relays[1].active) {
      this.relays[1].hold = playerOnB && echoOn ? this.relays[1].hold + delta : 0
      if (this.relays[1].hold >= HOLD_PLAYER) this.activate(this.relays[1])
      this.relayStatusValues[1] = playerOnB ? (echoOn?'LINKING':'PLAY ECHO') : 'PLAYER REQUIRED'
    } else this.relayStatusValues[1] = 'ONLINE'

    const phase = this.elapsed % PULSE_PERIOD
    const timingWindow = phase >= PULSE_START && phase <= PULSE_START + PULSE_LENGTH
    if (!this.relays[2].active) {
      if (this.relays[0].active && this.relays[1].active) {
        if (playerOnC && !this.thirdWasOccupied && timingWindow) {
          this.activate(this.relays[2])
        }
        this.relayStatusValues[2] = this.relays[2].active
          ? 'ONLINE'
          : playerOnC ? 'STEP OFF, RETRY' : timingWindow ? 'PULSE - STEP ON' : 'WAIT FOR PULSE'
      } else this.relayStatusValues[2] = 'LOCKED'
    } else this.relayStatusValues[2] = 'ONLINE'
    this.thirdWasOccupied = playerOnC

    for (const relay of this.relays) this.updateRelayVisual(relay, phase, timingWindow)
    if (this.relays.every((relay) => relay.active)) {
      this.checkpoint = true
      this.bridgeProgress = Math.min(1, this.bridgeProgress + delta / 2.8)
    }
    this.updateBridge()
    if(this.isBridgeActive){this.barrier?.();this.barrier=undefined}
    this.updatePortal(delta)

    if (this.bridgeProgress < 1 || this.completed) return false
    const dx = playerPosition.x - EXIT.x
    const dz = playerPosition.z - EXIT.z
    if (dx * dx + dz * dz > 1.8 * 1.8 || Math.abs(playerPosition.y) > 1) return false
    this.completed = true
    return true
  }

  restart(fresh=false) {
    if(fresh)this.checkpoint=false
    this.completed = false
    this.elapsed = 0
    this.thirdWasOccupied = false
    if (this.checkpoint) {
      for (const relay of this.relays) {
        relay.active = true
        relay.hold = 0
      }
      this.relayStatusValues[0] = 'ONLINE'
      this.relayStatusValues[1] = 'ONLINE'
      this.relayStatusValues[2] = 'ONLINE'
      this.bridgeProgress = 1
    } else {
      for (const relay of this.relays) {
        relay.active = false
        relay.hold = 0
      }
      this.relayStatusValues[0] = 'ECHO REQUIRED'
      this.relayStatusValues[1] = 'PLAYER REQUIRED'
      this.relayStatusValues[2] = 'LOCKED'
      this.bridgeProgress = 0
    }
    this.updateBridge()
  }

  private echoOnRelay(echoes: THREE.Vector3 | readonly THREE.Vector3[] | undefined, relay: THREE.Vector3) {
    if (!echoes) return false
    return (Array.isArray(echoes) ? echoes : [echoes]).some((position) => this.isOnRelay(position, relay))
  }

  private isOnRelay(position: THREE.Vector3 | undefined, relay: THREE.Vector3) {
    if (!position || Math.abs(position.y) > 0.65) return false
    const dx = position.x - relay.x
    const dz = position.z - relay.z
    return dx * dx + dz * dz <= 0.9 * 0.9
  }

  private activate(relay: Relay) {
    relay.active = true
    relay.hold = 0
  }

  private createFacility() {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.42, 62), new THREE.MeshStandardMaterial({ color: '#0a1220', metalness: 0.38, roughness: 0.8 }))
    floor.position.set(0, -0.22, -3)
    this.root.add(floor)
    for(const side of [-1,1])for(const z of [-5,-11,-21,23])this.colliderDefinitions.push([side*10.9,1.42,z,2.04,1.42,2.2])
    for(const side of [-1,1]){
      this.colliderDefinitions.push([14*side,2,-3,.12,2,31],[0,2,-3+side*31,14,2,.12])
      this.colliderDefinitions.push([side*2.18,1,-17.8,.1,1,9.6])
      addBox(this.root,labGlow,side*13.9,.15,-3,.08,.15,62)
    }

    // Long aisle markings and concentric relay guides keep the puzzle readable from the camera.
    for (const x of [-6.3, 6.3]) addBox(this.root, labGlow, x, 0.025, -4, 0.045, 0.025, 47)
    for (let z = 20; z >= -26; z -= 2.4) {
      const dash = addBox(this.root, labTrim, 0, 0.03, z, 0.08, 0.025, 0.75)
      if (z < 0) dash.material = labGlow
    }

    const windowInstances: THREE.Matrix4[] = []
    const dummy = new THREE.Object3D()
    for (const side of [-1, 1]) {
      const x = side * 10.6
      addBox(this.root, labShell, x, 3.05, 10, 5.1, 6.1, 12)
      addBox(this.root, labTrim, x, 6.15, 10, 5.5, 0.24, 12.4)
      addBox(this.root, labGlow, x - side * 2.57, 3.05, 10, 0.08, 5.5, 0.12)
      this.colliderDefinitions.push([x, 3.05, 10, 2.55, 3.05, 6])
      for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
        dummy.position.set(x - side * 2.6, 1.45 + row * 1.12, 5.8 + col * 1.8)
        dummy.scale.set(0.055, 0.34, 0.62)
        dummy.updateMatrix()
        windowInstances.push(dummy.matrix.clone())
      }
      this.createAntenna(x, 13.4, side)
    }
    const windows = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#4ed8ff' }), windowInstances.length)
    for (let i = 0; i < windowInstances.length; i++) windows.setMatrixAt(i, windowInstances[i])
    windows.instanceMatrix.needsUpdate = true
    this.root.add(windows)

    // A low central signal dish makes the facility skyline distinct from the city blocks.
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 5.6, 8), labTrim)
    tower.position.set(-8, 2.8, 23)
    this.root.add(tower)
    const dish = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.42, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#152c42', emissive: '#6b47bc', emissiveIntensity: 1.05, metalness: 0.45, roughness: 0.38, side: THREE.DoubleSide }))
    dish.position.set(-8, 5.9, 23)
    dish.rotation.x = Math.PI
    this.root.add(dish)
    const signal = new THREE.PointLight('#396ee8', 6, 18, 2)
    signal.position.set(-8, 6, 23)
    this.root.add(signal)
    const relayWash = new THREE.PointLight('#24a9ce', 4, 18, 2)
    relayWash.position.set(0, 4, 0)
    this.root.add(relayWash)
  }

  private createAntenna(x: number, y: number, side: number) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.5, 7), labTrim)
    mast.position.set(x, y + 2.75, 10)
    this.root.add(mast)
    for (let i = 0; i < 3; i++) {
      const arm = addBox(this.root, i % 2 ? purpleGlow : labGlow, x, y + 1.1 + i * 1.6, 10, 2.4, 0.06, 0.07)
      arm.rotation.z = side * (i - 1) * 0.22
    }
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.3, 10, 1, true), labTrim)
    dish.position.set(x - side * 0.9, y + 4.5, 10)
    dish.rotation.z = side * Math.PI / 2
    this.root.add(dish)
  }

  private createBridge() {
    for (let i = 0; i < 12; i++) {
      const tile = addBox(this.root, this.bridgeRails, 0, 0.12, -9.3 - i * 1.55, 3.9, 0.12, 1.26)
      tile.scale.y = 0.01
      tile.position.y = 0.07
      this.bridgeTiles.push(tile)
    }
    for (const x of [-2.08, 2.08]) {
      addBox(this.root, this.bridgeRails, x, 0.46, -17.8, 0.11, 0.72, 19.5)
      for (let i = 0; i < 12; i++) addBox(this.root, this.bridgeRails, x, 0.84, -9.3 - i * 1.55, 0.08, 0.05, 0.48)
    }
  }

  private createExitPortal() {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.13, 8, 28), this.portalRing)
    this.rotatingExitRing = ring
    ring.position.set(EXIT.x, 2.35, EXIT.z)
    this.root.add(ring)
    const field = new THREE.Mesh(new THREE.CircleGeometry(1.52, 28), this.portalField)
    field.position.set(EXIT.x, 2.35, EXIT.z - 0.02)
    this.root.add(field)
    for (const side of [-1, 1]) {
      addBox(this.root, labTrim, EXIT.x + side * 2, 1.55, EXIT.z, 0.22, 3.1, 0.35)
      addBox(this.root, this.portalRing, EXIT.x + side * 2, 3.16, EXIT.z, 0.38, 0.16, 0.42)
    }
  }

  private updateRelayVisual(relay: Relay, phase: number, timingWindow: boolean) {
    const active = relay.active
    if (active) {
      relay.ring.color.set('#8dffe0')
      relay.ring.emissive.set('#36ffd1')
      relay.ring.emissiveIntensity = 2.7 + Math.sin(this.elapsed * 5) * 0.3
      relay.core.emissive.set('#2dffbd')
      relay.core.emissiveIntensity = 2.5
      return
    }
    if (relay.kind === 'timed') {
      const intensity = timingWindow ? 2.7 : 0.65 + (Math.sin(phase * Math.PI * 2 / PULSE_PERIOD) + 1) * 0.45
      relay.ring.emissiveIntensity = intensity
      relay.ring.color.set(timingWindow ? '#9efaff' : '#724b34')
      relay.ring.emissive.set(timingWindow ? '#52efff' : '#ff9a50')
      relay.core.emissiveIntensity = timingWindow ? 2.1 : 0.8
    } else {
      const progress = relay.hold / (relay.kind === 'echo' ? HOLD_ECHO : HOLD_PLAYER)
      relay.ring.emissiveIntensity = 0.75 + Math.min(1.65, progress * 1.65)
      relay.core.emissiveIntensity = 0.65 + Math.min(1.4, progress * 1.4)
    }
  }

  private updateBridge() {
    const segments = this.bridgeTiles.length
    for (let i = 0; i < segments; i++) {
      const reveal = THREE.MathUtils.clamp(this.bridgeProgress * segments - i, 0, 1)
      this.bridgeTiles[i].scale.y = Math.max(0.01, reveal * 0.12)
      this.bridgeTiles[i].position.y = 0.02 + this.bridgeTiles[i].scale.y * 0.5
      this.bridgeTiles[i].material = reveal > 0 ? this.bridgeRails : plateBase
    }
    this.bridgeRails.emissiveIntensity = this.bridgeProgress > 0 ? 1.25 + Math.sin(this.elapsed * 4) * 0.24 : 0.1
  }

  private updatePortal(delta: number) {
    if (!this.checkpoint) return
    this.portalRing.emissiveIntensity = 1.65 + Math.sin(this.elapsed * 3.3) * 0.36
    this.portalField.opacity = 0.13 + Math.sin(this.elapsed * 2.7) * 0.035
    this.rotatingExitRing.rotation.z += delta * 0.22
  }
}



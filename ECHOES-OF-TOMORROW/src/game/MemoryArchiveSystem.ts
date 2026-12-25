import * as THREE from 'three'

const ORIGIN_Z = -124
const CHAMBER_CENTERS = [-99, -124, -148] as const
const GATE_ZS = [-112, -136] as const
const PAD_RADIUS = 1.12
const box = new THREE.BoxGeometry(1, 1, 1)
const shellMat = new THREE.MeshStandardMaterial({ color: '#111d33', metalness: 0.52, roughness: 0.48 })
const floorMat = new THREE.MeshStandardMaterial({ color: '#101929', metalness: 0.48, roughness: 0.72 })
const trimMat = new THREE.MeshStandardMaterial({ color: '#233952', emissive: '#133f68', emissiveIntensity: 0.8, metalness: 0.62, roughness: 0.36 })
const blueMat = new THREE.MeshBasicMaterial({ color: '#27c9ff' })
const cyanMat = new THREE.MeshBasicMaterial({ color: '#57f1ff' })
const purpleMat = new THREE.MeshBasicMaterial({ color: '#a468ff' })
const hologramMat = new THREE.MeshBasicMaterial({ color: '#64dbff', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })

type Pad = { position: THREE.Vector3; ring: THREE.MeshStandardMaterial; core: THREE.MeshStandardMaterial; active: boolean; hold: number; group: THREE.Group }
type ArchiveCollider = [number, number, number, number, number, number]

function addBox(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = new THREE.Mesh(box, material)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  parent.add(mesh)
  return mesh
}
function makePad(parent: THREE.Object3D, name: string, x: number, z: number, color: THREE.ColorRepresentation): Pad {
  const group = new THREE.Group(); group.name = name; group.position.set(x, 0, z); parent.add(group)
  const ring = new THREE.MeshStandardMaterial({ color: '#153047', emissive: color, emissiveIntensity: 0.65, metalness: 0.45, roughness: 0.34 })
  const core = new THREE.MeshStandardMaterial({ color: '#17253a', emissive: color, emissiveIntensity: 0.35, metalness: 0.34, roughness: 0.45 })
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.18, 16), shellMat); base.position.y = 0.09; group.add(base)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.83, 0.83, 0.045, 16), core); disc.position.y = 0.2; group.add(disc)
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.075, 6, 24), ring); ringMesh.rotation.x = Math.PI / 2; ringMesh.position.y = 0.23; group.add(ringMesh)
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), ring); marker.position.y = 0.72; group.add(marker)
  return { position: new THREE.Vector3(x, 0, z), ring, core, active: false, hold: 0, group }
}

/** Three sequential, independently checkpointed archive chambers and the final memory core. */
export class MemoryArchiveSystem {
  private readonly root = new THREE.Group()
  private readonly gates: THREE.Group[] = []
  private readonly gateLeaves: Array<[THREE.Group, THREE.Group]> = []
  private readonly pads: [Pad[], Pad[], Pad[]]
  private readonly coreRoot = new THREE.Group()
  private readonly coreShell: THREE.Mesh
  private readonly coreHalo: THREE.Mesh
  private readonly coreLight: THREE.PointLight
  private readonly baseColliderDefs: ArchiveCollider[] = []
  private readonly createCollider: (...values: ArchiveCollider) => () => void
  private releases: Array<() => void> = []
  private gateReleases: Array<(() => void) | undefined> = [undefined, undefined]
  private collidersEnabled = false
  private progress = 0
  private elapsed = 0
  private sequenceStep = 0
  private sequenceTimer = 0
  private sequenceEdge = false
  private completed = false
  private readonly onCheckpoint: (progress: number) => void

  constructor(scene: THREE.Scene, createCollider: (...values: ArchiveCollider) => () => void, onCheckpoint: (progress: number) => void) {
    this.createCollider = createCollider
    this.onCheckpoint = onCheckpoint
    this.root.name = 'Mission 3 - The Last Memory Archive'
    scene.add(this.root)
    try { this.progress = Math.max(0, Math.min(3, Number(localStorage.getItem('echoes-of-tomorrow-mission-3-checkpoint')) || 0)) } catch { this.progress = 0 }
    this.createArchitecture()
    this.pads = [
      [makePad(this.root, 'Archive Memory Switch A', -4, -101, blueMat.color), makePad(this.root, 'Archive Memory Switch B', 4, -101, cyanMat.color)],
      [-5, 0, 5].map((x, i) => makePad(this.root, `Archive Sync Platform ${i + 1}`, x, -124, i === 1 ? cyanMat.color : blueMat.color)),
      [-5, 0, 5].map((x, i) => makePad(this.root, `Archive Sequence Anchor ${i + 1}`, x, -145, i === 1 ? purpleMat.color : cyanMat.color)),
    ]
    this.coreRoot.position.set(0, 3, -159)
    this.root.add(this.coreRoot)
    const coreMaterial = new THREE.MeshStandardMaterial({ color: '#3a2d61', emissive: '#8a58ff', emissiveIntensity: 2.4, metalness: 0.48, roughness: 0.2 })
    this.coreShell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), coreMaterial)
    this.coreRoot.add(this.coreShell)
    this.coreHalo = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.075, 8, 56), new THREE.MeshBasicMaterial({ color: '#64eaff' }))
    this.coreHalo.rotation.x = Math.PI / 2.4; this.coreRoot.add(this.coreHalo)
    const coreHalo2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.045, 8, 48), new THREE.MeshBasicMaterial({ color: '#b77bff' }))
    coreHalo2.rotation.y = Math.PI / 2.3; this.coreRoot.add(coreHalo2)
    const coreInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), new THREE.MeshBasicMaterial({ color: '#d4ffff' }))
    this.coreRoot.add(coreInner)
    this.coreLight = new THREE.PointLight('#62cfff', 0, 22, 2); this.coreLight.position.y = 1; this.coreRoot.add(this.coreLight)
    this.createLighting()
    this.root.visible = false
  }

  get checkpoint() { return this.progress }
  get checkpointSpawn() { return this.progress === 0 ? new THREE.Vector3(0, 0, -91) : this.progress === 1 ? new THREE.Vector3(0, 0, -115) : this.progress === 2 ? new THREE.Vector3(0, 0, -139) : new THREE.Vector3(0, 0, -151) }
  get isCoreUnlocked() { return this.progress >= 3 }
  get isComplete() { return this.completed }
  get activeEchoesNeeded() { return this.progress < 2 ? this.pads[this.progress].length : 3 }
  get status() {
    if (this.progress === 0) return `${this.activeCount(this.pads[0])}/2 SWITCHES SYNCHRONIZED`
    if (this.progress === 1) return `${this.activeCount(this.pads[1])}/3 PLATFORMS SYNCHRONIZED`
    if (this.progress === 2) return this.sequenceTimer > 0 ? `SEQUENCE ${this.sequenceStep}/3 · ${Math.ceil(this.sequenceTimer)} SEC` : `${this.activeCount(this.pads[2])}/3 ANCHORS SYNCHRONIZED`
    return 'AI CORE UNLOCKED · APPROACH THE CORE'
  }
  get objective() {
    if (this.progress === 0) return 'CHAMBER 01 · Record an Echo standing on each switch, then press E to replay both together.'
    if (this.progress === 1) return 'CHAMBER 02 · Record one Echo on each platform. E synchronizes all three paths.'
    if (this.progress === 2) return this.sequenceStep || this.sequenceTimer > 0
      ? 'CHAMBER 03 · Touch the left ring to start, then cross the middle and right rings within 9 seconds.'
      : 'CHAMBER 03 · Record three Echoes holding the cyan anchors, then press E and move to the floor nodes.'
    return 'THE CORE · Approach the recovered memory and let the archive speak.'
  }
  setVisible(visible: boolean) {
    this.root.visible = visible
    if (visible === this.collidersEnabled) return
    this.collidersEnabled = visible
    if (!visible) {
      for(const gate of this.gateReleases) gate?.()
      for (const release of this.releases) release()
      this.releases = []
      this.gateReleases = [undefined, undefined]
      return
    }
    this.releases = this.baseColliderDefs.map((definition) => this.createCollider(...definition))
    for (let gate = this.progress; gate < 2; gate++) this.gateReleases[gate] = this.createCollider(0, 3.1, GATE_ZS[gate], 3.65, 3.1, 0.42)
  }
  restart(fresh=false) {
    if(fresh){
      this.progress=0
      try{localStorage.removeItem('echoes-of-tomorrow-mission-3-checkpoint')}catch{}
    }
    this.completed = false
    this.elapsed = 0
    this.sequenceStep = 0
    this.sequenceTimer = 0
    this.sequenceEdge = false
    for (let chamber = 0; chamber < 3; chamber++) for (const pad of this.pads[chamber]) {
      pad.active = chamber < this.progress
      pad.hold = 0
      this.setPadVisual(pad, pad.active)
    }
    for (let gate = 0; gate < 2; gate++) {
      const open = gate < this.progress
      this.gateLeaves[gate][0].position.x = open ? -4.2 : 0
      this.gateLeaves[gate][1].position.x = open ? 4.2 : 0
    }
    this.coreRoot.visible = this.isCoreUnlocked
    this.refreshColliders()
  }
  update(player: THREE.Vector3, echoValues: readonly THREE.Vector3[], delta: number) {
    this.elapsed += delta
    const progressBefore = this.progress
    if (this.progress < 2) {
      const pads = this.pads[this.progress]
      for (const pad of pads) {
        const occupied = echoValues.some((position) => this.isOn(position, pad.position))
        if(!occupied && pad.active){pad.active=false;this.setPadVisual(pad,false)}
        pad.hold = occupied ? pad.hold + delta : 0
        if (!pad.active && pad.hold >= 0.38) { pad.active = true; this.setPadVisual(pad, true) }
      }
      if (pads.every((pad) => pad.active)) this.advanceCheckpoint(this.progress + 1)
    } else if (this.progress === 2) {
      const anchors = this.pads[2]
      for (const pad of anchors) {
        if(pad.active && this.progress===2 && this.sequenceTimer>0)continue
        const occupied = echoValues.some((position) => this.isOn(position, pad.position))
        if(!occupied && pad.active){pad.active=false;this.setPadVisual(pad,false)}
        pad.hold = occupied ? pad.hold + delta : 0
        if (!pad.active && pad.hold >= 0.32) { pad.active = true; this.setPadVisual(pad, true) }
      }
      if (anchors.every((pad) => pad.active)) {
        if (this.sequenceTimer <= 0) this.sequenceTimer = 9
        if(this.sequenceStep>0)this.sequenceTimer = Math.max(0, this.sequenceTimer - delta)
        const nodeZ = -152
        const nodePositions = [-5, 0, 5].map((x) => new THREE.Vector3(x, 0, nodeZ))
        const expected = nodePositions[this.sequenceStep]
        const onExpected = this.isOn(player, expected)
        if (onExpected && !this.sequenceEdge) {
          this.sequenceStep++
          this.sequenceTimer = Math.max(0, this.sequenceTimer)
          if (this.sequenceStep >= 3) this.advanceCheckpoint(3)
        }
        this.sequenceEdge = onExpected
        if (this.sequenceTimer <= 0 && this.progress === 2) { this.sequenceStep = 0; this.sequenceEdge = false; this.sequenceTimer=9 }
      }
    }
    if (this.progress > progressBefore && progressBefore < this.gateLeaves.length) this.animateGateOpen(progressBefore)
    this.coreRoot.visible = this.isCoreUnlocked
    const pulse = 2.1 + Math.sin(this.elapsed * 2.3) * 0.45
    this.nodes.forEach((node,i)=>{
      node.material.color.set(i<this.sequenceStep||this.progress===3?'#52ffbc':this.sequenceTimer>0&&i===this.sequenceStep?'#ffb44e':'#535482')
    })
    this.coreShell.rotation.y += delta * 0.42
    this.coreShell.rotation.x += delta * 0.2
    this.coreShell.scale.setScalar(1 + Math.sin(this.elapsed * 1.5) * 0.045)
    this.coreShell.material instanceof THREE.MeshStandardMaterial && (this.coreShell.material.emissiveIntensity = this.isCoreUnlocked ? pulse : 0)
    this.coreHalo.rotation.z += delta * 0.3
    this.coreLight.intensity = this.isCoreUnlocked ? 18 + Math.sin(this.elapsed * 2) * 3 : 0
    if (this.progress < 3 || this.completed) return false
    const dx = player.x, dz = player.z + 159
    if (dx * dx + dz * dz > 3.1 * 3.1 || Math.abs(player.y) > 1) return false
    this.completed = true
    return true
  }

  private activeCount(pads: Pad[]) { return pads.filter((pad) => pad.active).length }
  private isOn(position: THREE.Vector3, target: THREE.Vector3) {
    const dx = position.x - target.x, dz = position.z - target.z
    return dx * dx + dz * dz <= PAD_RADIUS * PAD_RADIUS && Math.abs(position.y) < 0.72
  }
  private advanceCheckpoint(progress: number) {
    this.progress = progress
    try { localStorage.setItem('echoes-of-tomorrow-mission-3-checkpoint', String(progress)) } catch { /* Keep checkpoint for this play session. */ }
    this.onCheckpoint(progress)
  }
  private refreshColliders() {
    if (!this.collidersEnabled) return
    for (let gate = 0; gate < 2; gate++) {
      if (gate < this.progress && this.gateReleases[gate]) { this.gateReleases[gate]!(); this.gateReleases[gate] = undefined }
      else if (gate >= this.progress && !this.gateReleases[gate]) this.gateReleases[gate] = this.createCollider(0, 3.1, GATE_ZS[gate], 3.65, 3.1, 0.42)
    }
  }
  private animateGateOpen(index: number) {
    const [left, right] = this.gateLeaves[index]
    left.position.x = -4.2; right.position.x = 4.2
    this.gateReleases[index]?.(); this.gateReleases[index] = undefined
  }
  private setPadVisual(pad: Pad, active: boolean) {
    pad.ring.color.set(active ? '#9afcff' : '#153047')
    pad.ring.emissiveIntensity = active ? 3 : 0.65
    pad.core.emissiveIntensity = active ? 2.5 : 0.35
  }
  private readonly nodes = [-5,0,5].map(x=>{
    const node=new THREE.Mesh(new THREE.RingGeometry(.85,1.12,36),new THREE.MeshBasicMaterial({color:0xffb25e,side:THREE.DoubleSide}))
    node.rotation.x=-Math.PI/2
    node.position.set(x,.06,-152)
    return node
  })
  private createArchitecture() {
    this.root.add(...this.nodes)
    for(const side of [-1,1])for(let i=0;i<11;i++)this.baseColliderDefs.push([side*11.4,2,-89-i*6.65,1,2,2.14])
    addBox(this.root, floorMat, 0, -0.32, ORIGIN_Z, 28, 0.64, 82)
    this.baseColliderDefs.push([0, -0.1, ORIGIN_Z, 14, 0.1, 41])
    for (const x of [-14, 14]) {
      addBox(this.root, shellMat, x, 4, ORIGIN_Z, 0.7, 8, 82)
      addBox(this.root, trimMat, x, 7.9, ORIGIN_Z, 0.82, 0.18, 82)
      this.baseColliderDefs.push([x, 4, ORIGIN_Z, 0.35, 4, 41])
    }
    for (const z of [-83, -165]) {
      addBox(this.root, shellMat, 0, 4, z, 28, 8, 0.7)
      this.baseColliderDefs.push([0, 4, z, 14, 4, 0.35])
    }
    // Repeating ribs, floor energy lanes and chamber-specific holographic memory spires.
    for (const z of [-90, -96, -102, -108, -116, -122, -128, -140, -146, -152, -158]) {
      for (const x of [-12.7, 12.7]) {
        addBox(this.root, trimMat, x, 4.1, z, 0.22, 7.8, 0.32)
        addBox(this.root, z < -138 ? purpleMat : blueMat, x * 0.985, 4.2, z, 0.05, 6.2, 0.08)
      }
    }
    for (const z of CHAMBER_CENTERS) {
      for (const x of [-8, 8]) {
        addBox(this.root, trimMat, x, 3.1, z, 0.24, 6.2, 0.24)
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.76, 5.8, 7), shellMat)
        pillar.position.set(x, 3, z); this.root.add(pillar)
        const holo = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.6, 5, 1, true), hologramMat)
        holo.position.set(x, 4.7, z); this.root.add(holo)
      }
      addBox(this.root, z < -138 ? purpleMat : cyanMat, 0, 7.5, z, 7.8, 0.1, 0.1)
      const platform = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, 0.28, 6), trimMat)
      platform.position.set(0, 0.02, z === -148 ? -157 : z - 4.5); this.root.add(platform)
      const hologram = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: z < -138 ? '#bd7aff' : '#5fe7ff', wireframe: true, transparent: true, opacity: 0.75 }))
      hologram.position.set(0, 2.8, z === -148 ? -159 : z - 4.5); this.root.add(hologram)
    }
    // Crystal archive columns provide a visible path through the final chamber.
    for (let i = 0; i < 7; i++) {
      const z = -138 - i * 3.5, x = i % 2 ? -10.4 : 10.4
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15 + (i % 3) * 0.18, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? '#53dbff' : '#9c65ff', wireframe: true, transparent: true, opacity: 0.35 }))
      crystal.position.set(x, 3.2 + (i % 2) * 0.4, z); this.root.add(crystal)
    }
    for (const [index, z] of GATE_ZS.entries()) {
      const gate = new THREE.Group(); gate.position.z = z; this.root.add(gate); this.gates.push(gate)
      for (const x of [-4.1, 4.1]) {
        addBox(gate, shellMat, x, 3.15, 0, 0.45, 6.3, 0.65)
        addBox(gate, index === 0 ? blueMat : purpleMat, x, 3.2, 0.36, 0.09, 5.9, 0.06)
      }
      const left = new THREE.Group(), right = new THREE.Group(); gate.add(left, right); this.gateLeaves.push([left, right])
      for (const [leaf, side] of [[left, -1], [right, 1]] as const) {
        addBox(leaf, shellMat, side * 1.75, 3.1, 0, 3.5, 6.2, 0.42)
        addBox(leaf, index === 0 ? blueMat : purpleMat, side * 0.2, 3.1, 0.24, 0.07, 5.7, 0.05)
      }
      for(const x of [-9,9]){
        addBox(gate,shellMat,x,3.1,0,10,6.2,.45)
        this.baseColliderDefs.push([x,3.1,z,5.25,3.1,.32])
      }
      this.baseColliderDefs.push([0, 6.4, z, 4.1, 0.2, 0.36])
    }
  }
  private createLighting() {
    const cyan = new THREE.PointLight('#28cfff', 12, 30, 2); cyan.position.set(-8, 5, -99); this.root.add(cyan)
    const blue = new THREE.PointLight('#426bff', 14, 36, 2); blue.position.set(8, 5, -124); this.root.add(blue)
    const violet = new THREE.PointLight('#9c51ff', 15, 32, 2); violet.position.set(0, 5, -148); this.root.add(violet)
    const overhead = new THREE.HemisphereLight('#b8caff', '#121225', 0.72); this.root.add(overhead)
  }
}


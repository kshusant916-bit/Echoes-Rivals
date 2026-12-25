import * as THREE from 'three'

const EXIT_POSITION = new THREE.Vector3(0, 0, -47.2)
const portalFrameGeometry = new THREE.TorusGeometry(2.05, 0.14, 8, 32)
const innerRingGeometry = new THREE.TorusGeometry(1.63, 0.045, 6, 32)
const floorRingGeometry = new THREE.TorusGeometry(2.28, 0.055, 6, 32)
const portalPostGeometry = new THREE.BoxGeometry(0.2, 2.5, 0.28)

export class MissionSystem {
  private checkpoint = false
  private completed = false
  private animationTime = 0
  private readonly portalRoot: THREE.Group
  private readonly frameMaterial: THREE.MeshStandardMaterial
  private readonly innerMaterial: THREE.MeshStandardMaterial
  private readonly fieldMaterial: THREE.MeshBasicMaterial
  private readonly rotatingRing: THREE.Mesh

  constructor(scene: THREE.Scene) {
    this.portalRoot = new THREE.Group()
    this.portalRoot.name = 'Forgotten Gate Exit Portal'
    this.portalRoot.position.copy(EXIT_POSITION)
    scene.add(this.portalRoot)

    this.frameMaterial = new THREE.MeshStandardMaterial({ color: '#17384a', emissive: '#14516d', emissiveIntensity: 0.8, metalness: 0.58, roughness: 0.35 })
    this.innerMaterial = new THREE.MeshStandardMaterial({ color: '#20445b', emissive: '#176d91', emissiveIntensity: 0.7, metalness: 0.35, roughness: 0.4 })
    this.fieldMaterial = new THREE.MeshBasicMaterial({ color: '#39cfff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })

    const frame = new THREE.Mesh(portalFrameGeometry, this.frameMaterial)
    frame.position.set(0, 2.4, 0)
    this.portalRoot.add(frame)
    const inner = new THREE.Mesh(innerRingGeometry, this.innerMaterial)
    this.rotatingRing = inner
    inner.position.set(0, 2.4, 0.025)
    this.portalRoot.add(inner)
    const field = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), this.fieldMaterial)
    field.position.set(0, 2.4, -0.015)
    this.portalRoot.add(field)

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(portalPostGeometry, this.frameMaterial)
      post.position.set(side * 2.12, 1.25, 0)
      this.portalRoot.add(post)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.38), this.innerMaterial)
      cap.position.set(side * 2.12, 2.53, 0)
      this.portalRoot.add(cap)
    }
    const floorRing = new THREE.Mesh(floorRingGeometry, this.innerMaterial)
    floorRing.rotation.x = Math.PI / 2
    floorRing.position.y = 0.08
    this.portalRoot.add(floorRing)
  }

  get hasCheckpoint() { return this.checkpoint }
  get isComplete() { return this.completed }
  setVisible(visible: boolean) { this.portalRoot.visible = visible }

  /** Returns true only on the frame the player enters an unlocked exit. */
  update(playerPosition: THREE.Vector3, gateUnlocked: boolean, delta: number) {
    if (gateUnlocked) this.checkpoint = true
    this.animationTime += delta
    const pulse = this.checkpoint ? 1.8 + Math.sin(this.animationTime * 3.4) * 0.38 : 0.5
    this.frameMaterial.emissiveIntensity = pulse
    this.innerMaterial.emissiveIntensity = this.checkpoint ? 2.1 + Math.sin(this.animationTime * 4.1) * 0.55 : 0.7
    this.fieldMaterial.opacity = this.checkpoint ? 0.16 + Math.sin(this.animationTime * 2.8) * 0.045 : 0.07
    this.rotatingRing.rotation.z = this.animationTime * 0.45

    if (!this.checkpoint || this.completed) return false
    const dx = playerPosition.x - EXIT_POSITION.x
    const dz = playerPosition.z - EXIT_POSITION.z
    if (dx * dx + dz * dz > 1.75 * 1.75 || Math.abs(playerPosition.y) > 1) return false
    this.completed = true
    return true
  }

  restart(fresh=false) {
    if(fresh)this.checkpoint=false
    this.completed = false
  }
}

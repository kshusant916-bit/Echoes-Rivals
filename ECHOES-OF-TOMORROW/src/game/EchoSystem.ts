import * as THREE from 'three'

const SAMPLE_INTERVAL = 1 / 30
const MAX_DURATION = 20
const MAX_SAMPLES = Math.ceil(MAX_DURATION / SAMPLE_INTERVAL) + 1

type EchoSample = {
  time: number
  position: THREE.Vector3
  yaw: number
  jumping: boolean
}

import {rig} from './Runner.ts'
type EchoAvatar=ReturnType<typeof rig>
function createAvatar(){return rig(true)}
/** Stores up to three independent routes and replays them together as a small hologram group. */
export class EchoSystem {
  private recording = false
  private recordingElapsed = 0
  private sampleAccumulator = 0
  private currentSamples: EchoSample[] = []
  private readonly recordings: Array<{ samples: EchoSample[]; duration: number }> = []
  private readonly echoes: Array<{ avatar: EchoAvatar & { materials: THREE.Material[] }; recording: { samples: EchoSample[]; duration: number }; elapsed: number; index: number; animationTime: number }> = []
  private lastPosition = new THREE.Vector3()
  private lastYaw = 0
  private savedDuration = 0
  private readonly scene: THREE.Scene
  readonly maxEchoes = 3

  constructor(scene: THREE.Scene) { this.scene = scene }
  get isRecording() { return this.recording }
  get isPlaying() { return this.echoes.length > 0 }
  get playbackPosition() { return this.echoes[0]?.avatar.root.position }
  get playbackPositions() { return this.echoes.map((echo) => echo.avatar.root.position) }
  get hasRecording() { return this.recordings.length > 0 }
  get recordingCount() { return this.recordings.length }
  get activeEchoCount() { return this.echoes.length }
  get elapsed() { return this.recording ? this.recordingElapsed : this.savedDuration }

  reset() {
    this.removeEchoes()
    this.recording = false
    this.recordingElapsed = 0
    this.sampleAccumulator = 0
    this.currentSamples = []
    this.recordings.length = 0
    this.savedDuration = 0
    this.lastPosition.set(0, 0, 0)
    this.lastYaw = 0
  }

  startRecording(position = this.lastPosition, yaw = this.lastYaw) {
    if (this.recording) return
    this.removeEchoes()
    this.recording = true
    this.recordingElapsed = 0
    this.sampleAccumulator = 0
    this.currentSamples = [{ time: 0, position: position.clone(), yaw, jumping: position.y > 0.14 }]
    this.lastPosition.copy(position)
    this.lastYaw = yaw
  }

  stopRecording(position = this.lastPosition, yaw = this.lastYaw) {
    if (!this.recording) return
    this.lastPosition.copy(position)
    this.lastYaw = yaw
    this.recording = false
    this.savedDuration = this.recordingElapsed
    const last = this.currentSamples[this.currentSamples.length - 1]
    if (last && this.recordingElapsed - last.time > 0.005 && this.currentSamples.length < MAX_SAMPLES) {
      this.currentSamples.push({ time: this.recordingElapsed, position: position.clone(), yaw, jumping: position.y > 0.14 })
    }
    if (this.currentSamples.length > 1 && this.savedDuration > 0.08) {
      this.recordings.push({ samples: this.currentSamples, duration: this.savedDuration })
      if (this.recordings.length > this.maxEchoes) this.recordings.shift()
    }
    this.currentSamples = []
  }

  /** E starts every saved route at the same time; a new playback replaces the previous group. */
  spawnEcho() {
    if (this.recording || !this.hasRecording) return false
    this.removeEchoes()
    for (const recording of this.recordings) {
      const avatar = createAvatar()
      this.scene.add(avatar.root)
      const echo = { avatar, recording, elapsed: 0, index: 0, animationTime: 0 }
      this.echoes.push(echo)
      this.applyPose(echo, recording.samples[0], recording.samples[0], 0)
    }
    return this.echoes.length > 0
  }

  update(position: THREE.Vector3, yaw: number, delta: number) {
    this.lastPosition.copy(position)
    this.lastYaw = yaw
    if (this.recording) {
      this.recordingElapsed = Math.min(MAX_DURATION, this.recordingElapsed + delta)
      this.sampleAccumulator += delta
      while (this.sampleAccumulator >= SAMPLE_INTERVAL && this.currentSamples.length < MAX_SAMPLES) {
        this.sampleAccumulator -= SAMPLE_INTERVAL
        const time = Math.min(MAX_DURATION, this.recordingElapsed - this.sampleAccumulator)
        this.currentSamples.push({ time, position: position.clone(), yaw, jumping: position.y > 0.14 })
      }
      if (this.recordingElapsed >= MAX_DURATION) this.stopRecording()
    }
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const echo = this.echoes[i]
      echo.elapsed += delta
      if (echo.elapsed >= echo.recording.duration) {
        this.removeEchoAt(i)
        continue
      }
      const samples = echo.recording.samples
      while (echo.index < samples.length - 2 && samples[echo.index + 1].time < echo.elapsed) echo.index++
      const from = samples[echo.index]
      const to = samples[Math.min(echo.index + 1, samples.length - 1)]
      const span = Math.max(0.0001, to.time - from.time)
      const alpha = THREE.MathUtils.clamp((echo.elapsed - from.time) / span, 0, 1)
      echo.animationTime += delta
      this.applyPose(echo, from, to, alpha)
    }
  }

  private applyPose(echo: (typeof this.echoes)[number], from: EchoSample, to: EchoSample, alpha: number) {
    const avatar = echo.avatar
    avatar.root.position.copy(from.position).lerp(to.position, alpha)
    const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw))
    avatar.root.rotation.y = from.yaw + turn * alpha
    const distance = from.position.distanceTo(to.position)
    const speed=distance/Math.max(.001,to.time-from.time)
    avatar.pose(echo.animationTime*(speed>6?14:10.4),echo.animationTime,Math.min(1,speed/2.2),Math.min(1,Math.max(0,(speed-4)/4)),from.jumping||to.jumping?1:0)
  }

  private removeEchoAt(index: number) {
    const [echo] = this.echoes.splice(index, 1)
    if (!echo) return
    this.scene.remove(echo.avatar.root)
    for (const material of echo.avatar.materials) material.dispose()
  }
  private removeEchoes() { while (this.echoes.length) this.removeEchoAt(this.echoes.length - 1) }
}

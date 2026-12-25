import {Arena} from './game/Arena'
import {Rooms} from './game/Rooms'
import {duel,cpu,simulate,type Match} from './game/Duel'
import {Score} from './game/Score'
import {Trials, titles, tracks, goals, descriptions, read, save, type Mode} from './game/Trials'
import {createDistrict} from './game/District'
import {makeMemories} from './game/Memories'
import { MirrorRun } from './game/MirrorRun'
import { UIStateManager, type UIState } from './game/UIState'
import { addSky } from './game/sky'
import * as THREE from 'three'
import './style.css'
import './game-ui.css'
import { createCity } from './game/city'
import { createPlayer } from './game/player'
import { createPhysics } from './game/physics'
import { createFollowCamera } from './game/camera'
import { EchoSystem } from './game/EchoSystem'
import { PuzzleSystem } from './game/PuzzleSystem'
import { MissionSystem } from './game/MissionSystem'
import { LostSignalSystem } from './game/LostSignalSystem'
import { MemoryArchiveSystem } from './game/MemoryArchiveSystem'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <main class="game-shell" data-ui-state="MAIN_MENU">
    <canvas id="game-canvas" aria-label="ECHOES OF TOMORROW game view"></canvas>
    <div class="vignette" aria-hidden="true"></div>

    <section id="main-menu" class="ui-panel main-menu-panel" data-ui-panel="MAIN_MENU" aria-label="Main menu">
      <div id="picker"><button id="prev" aria-label="Previous runner">‹</button><b id="identity"></b><button id="next" aria-label="Next runner">›</button><button id="inspect" type="button">VIEW RUNNER</button></div>
      <div class="title-card"><p class="eyebrow">SECTOR 07  /  HORIZON</p><h1>ECHOES <em>OF</em><br>TOMORROW</h1><p class="subtitle">One city. Two timelines. Your move.</p></div>
      <div class="screen-card main-menu-card">
        <button id="open-mission-select">CAMPAIGN <span>03 chapters →</span></button>
        <button id="rush">SKYLINE RUSH <span>05 routes →</span></button>
        <button id="ghost">GHOST PROTOCOL <span>05 jobs →</span></button>
        <button id="mirror-start">MIRROR RUN <span>05 races →</span></button>
        <button id="battle">ECHO BATTLE <span>05 waves →</span></button>
        <button id="versus">VERSUS <span>CPU / Online →</span></button>
        <small id="medals"></small>
      </div>
    </section>
    <section data-ui-panel="TRACKS" class="screen-card track-card" hidden>
      <p class="eyebrow">CHALLENGES  /  05 MISSIONS</p><h2 id="track-name"></h2>
      <div id="brief"></div><div id="routes"></div><button id="track-back">BACK TO TITLE <span>←</span></button>
    </section>
    <section data-ui-panel="TRIAL_RESULT" class="screen-card track-card" hidden>
      <p class="eyebrow" id="trial-name"></p><h2 id="trial-result"></h2><div id="trial-stats"></div>
      <button id="trial-next">NEXT MISSION <span>→</span></button><button id="trial-repeat">PLAY AGAIN <span>↻</span></button><button id="trial-menu">MISSION LIST <span>←</span></button>
    </section>
    <section data-ui-panel="PLAYING" data-mission="4" class="trial-hud" hidden>
      <strong id="trial-title"></strong><div id="trial-info"></div><div id="trial-hint"></div>
      <div id="compass"></div>
    </section>
        <section data-ui-panel="RUN_GUIDE" class="screen-card race-card" hidden>
      <p class="eyebrow">ONE MINUTE ARCADE  /  <b id="run-best">BEST 0</b></p>
      <h2>MIRROR<br>RUN</h2>
      <div class="lesson"><b>01 &nbsp; RECORD</b>Run through cyan rings on the left. Your path records automatically.</div>
      <div class="lesson gold"><b>02 &nbsp; MIRROR</b>On the right track, hit the gold rings opposite your Echo. <span id="mirror-goal"></span></div>
      <div class="lane-keys"><kbd>A</kbd> LEFT &nbsp; <kbd>D</kbd> RIGHT &nbsp; · &nbsp; TAP ONCE PER LANE</div>
      <button id="go">START RUN <span>→</span></button><button id="home">MISSION LIST <span>←</span></button>
    </section>
    <section data-ui-panel="RUN" id="race" hidden>
      <div class="metric"><b id="stage"></b><strong id="score"></strong><b id="combo"></b></div>
      <div class="race-title"><strong id="task"></strong><div class="track"><div id="progress"></div></div><b id="direction"></b></div>
      <div id="sync"></div><div id="count"></div><div id="feedback"></div>
      <div class="keys">A / ← &nbsp; LEFT &nbsp; &nbsp; D / → &nbsp; RIGHT &nbsp; &nbsp; ESC &nbsp; PAUSE</div>
    </section>
    <section data-ui-panel="RUN_PAUSE" class="screen-card race-card" hidden>
      <p class="eyebrow">MIRROR RUN</p><h2>PAUSED</h2>
      <button id="resume-run">RESUME <span>→</span></button>
      <button id="restart-run">RESTART ROUTE <span>↻</span></button>
      <button id="quit-run">BACK TO TITLE <span>←</span></button>
    </section>
    <section data-ui-panel="RUN_RESULT" class="screen-card race-card" hidden>
      <p class="eyebrow">MIRROR RUN  /  RESULTS</p><h2 id="result"></h2>
      <strong id="total"></strong><div id="stats"></div>
      <button id="mirror-next">NEXT MISSION <span>→</span></button><button id="retry-run">BEAT THIS ROUTE <span>↻</span></button>
      <button id="random-run">NEW ROUTE <span>→</span></button>
      <button id="end-run">MISSION LIST <span>←</span></button>
    </section>
    <section id="mission-select" class="ui-panel screen-card track-card" data-ui-panel="MISSION_SELECT" hidden>
      <p class="eyebrow">A CONTINUOUS STORY  /  THREE CHAPTERS</p><h2>CAMPAIGN</h2>
      <div id="briefing">Use your past movements to restore the city. Record with R and replay with E. Finish all three chapters to earn the Solar Gold jacket.</div>
      <div id="chapters"></div>
      <button id="start-button">BEGIN CAMPAIGN</button>
      <button id="reset-story">RESTART FROM CHAPTER 1</button>
      <button id="back-to-main-menu" class="mission-secondary-button" type="button">BACK TO TITLE <span>←</span></button>
    </section>
    <div id="gameplay-hud" class="ui-panel" data-ui-panel="PLAYING" hidden>
      <header class="hud-top"><div class="brand-mark">ET<span> / 01</span></div><div class="location"><i></i> SECTOR 07 / THE QUIET DISTRICT</div><div class="signal" aria-label="Signal strength"><b></b><b></b><b></b><b></b></div></header>
      <div class="reticle" aria-hidden="true"></div>
      <div id="memories"></div><aside class="controls"><span class="control-label">FIELD GUIDE</span><div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>MOVE</span></div><div><kbd>SPACE</kbd><span>JUMP</span></div><div><span class="mouse-icon">M</span><span>LOOK AROUND</span></div><div><kbd>R</kbd><span>RECORD / STOP</span></div><div><kbd>E</kbd><span>PLAY ECHOES</span></div><div><kbd>ESC</kbd><span>PAUSE</span></div><div class="echo-readout"><span id="echo-state">ECHO STANDBY</span><span id="echo-timer">0 / 3 SAVED</span></div><p>T TOGGLE · SHIFT SPRINT · F LIGHT · V SUIT<br>G RAIN · L QUALITY · M SOUND<br>CLICK TO LOOK · Q / C TURN · X CLEAR</p></aside>
      <footer class="hud-bottom"><div><span class="status-dot"></span><span id="mode-label">EXPLORATION MODE</span></div><div>YEAR 2089 / 14:32 LOCAL</div><div class="coordinates">N 42 / E 71</div><div id="fps">-- FPS</div></footer>
    </div>

    <section id="pause-screen" class="ui-panel screen-card pause-card" data-ui-panel="PAUSED" aria-label="Paused" hidden><p class="eyebrow">SIGNAL SUSPENDED</p><h2>PAUSED</h2><button id="resume-button" type="button">RESUME EXPLORATION <span>&rarr;</span></button><button id="checkpoint">FROM CHECKPOINT <span>↻</span></button><button id="fresh">RESTART FROM BEGINNING <span>↻</span></button><button id="choose">RETURN TO MENU <span>←</span></button><details id="journal"><summary>MEMORY LOG</summary><div id="entries"></div></details><small>T TOGGLE · SHIFT SPRINT · F LIGHT · V SUIT · G RAIN · L GRAPHICS</small></section>

    <section id="puzzle-hud" class="ui-panel puzzle-hud" data-ui-panel="PLAYING" data-mission="1" hidden><div class="puzzle-kicker">PUZZLE / SECTOR 07</div><h2>THE FORGOTTEN GATE</h2><p id="puzzle-objective" class="puzzle-objective">Activate both energy plates to unlock the Forgotten Gate.</p><div class="puzzle-status"><span>PLATE A <b id="plate-a-status">WAITING</b></span><span>PLATE B <b id="plate-b-status">WAITING</b></span></div><div class="puzzle-gate-status">GATE <strong id="gate-status">LOCKED</strong></div><p class="puzzle-instructions">Follow the avenue. On A press R, wait 3 seconds, then R. Stand on B and press E.</p><p id="puzzle-success" class="puzzle-success hidden">CHECKPOINT ACTIVE / REACH THE EXIT PORTAL</p></section>
    <div id="mission-notice" class="mission-notice" data-ui-panel="PLAYING" data-mission="1" role="status" aria-live="polite"><span>ENERGY PLATES SYNCHRONIZED</span><strong>GATE UNLOCKED</strong></div>

    <section id="lost-signal-hud" class="ui-panel lost-signal-hud" data-ui-panel="PLAYING" data-mission="2" hidden><div class="puzzle-kicker">MISSION 02 / SIGNAL RESEARCH FACILITY</div><h2>THE LOST SIGNAL</h2><p class="puzzle-objective">ACTIVATE ALL THREE SIGNAL RELAYS</p><div class="signal-relay-row"><span>RELAY 1 <small>ECHO</small></span><b id="relay-one-status">ECHO REQUIRED</b></div><div class="signal-relay-row"><span>RELAY 2 <small>PLAYER</small></span><b id="relay-two-status">PLAYER REQUIRED</b></div><div class="signal-relay-row"><span>RELAY 3 <small>TIMING</small></span><b id="relay-three-status">LOCKED</b></div><div class="puzzle-gate-status">ENERGY BRIDGE <strong id="energy-bridge-status">OFFLINE</strong></div><p class="puzzle-instructions">Record 3 seconds on the left relay. Stand on Relay 2 and press E. Time Relay 3 during its cyan pulse.</p><p id="lost-signal-checkpoint" class="puzzle-success hidden">CHECKPOINT SECURED / ENERGY BRIDGE ONLINE</p></section>

    <section id="memory-archive-hud" class="ui-panel memory-archive-hud" data-ui-panel="PLAYING" data-mission="3" hidden><div class="puzzle-kicker">MISSION 03 / THE MEMORY ARCHIVE</div><h2>THE LAST MEMORY</h2><p id="archive-objective" class="puzzle-objective"></p><div class="archive-progress"><span id="archive-status"></span><b id="archive-checkpoint">CHECKPOINT 00</b></div><p class="puzzle-instructions">Stand still on each pad for 2 seconds between R presses. E replays all routes.</p></section>

    <div id="transition-overlay" class="transition-overlay" aria-hidden="true"></div>
    <section id="ending-screen" class="ui-panel mission-screen ending-screen" data-ui-panel="GAME_COMPLETE" aria-labelledby="ending-title" hidden><div class="mission-card ending-card"><p class="eyebrow">MEMORY ARCHIVE / FINAL TRANSMISSION</p><h2 id="ending-title">THE LAST MEMORY</h2><p id="ending-line" class="ending-line"></p><div id="prize" hidden><div class="prize-star">✦</div><b>SOLAR GOLD</b><small>JACKET UNLOCKED &amp; EQUIPPED · V TO CHANGE</small></div><div id="ending-progress" class="ending-progress"></div><button id="ending-continue" type="button">CONTINUE <span>&rarr;</span></button><button id="ending-mission-select" class="mission-secondary-button hidden" type="button">BACK TO TITLE <span>&larr;</span></button></div></section>

    <button id="sprint" type="button" aria-pressed="false" title="T toggles sprint. Hold Shift for a short sprint."><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="4" r="1.65"/><path d="M5 11l3-4 5 1 3 4h5M13 8l-4 6 6 2 1 6M9 14l-3 5H2"/></svg><span>SPRINT<small>T · TOGGLE</small></span></button><button id="graphics">GRAPHICS · HIGH</button><button id="sound">SOUND ON</button><div id="loading" class="loading"><span class="loader"></span><span>INITIALIZING DISTRICT</span></div>
    <div id="toast" class="toast" role="status" aria-live="polite"></div>
  </main>`
let district:ReturnType<typeof createDistrict>
let memories:ReturnType<typeof makeMemories>
let eco=false
try{eco=localStorage.getItem('et.low')==='1'}catch{}
const resolution=()=>Math.min(devicePixelRatio,eco ? .78 : 1.25,Math.sqrt((eco?900000:2300000)/(innerWidth*innerHeight)))
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
const reflectOK=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
renderer.setPixelRatio(resolution())
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.12
const scene = new THREE.Scene()
scene.background = new THREE.Color('#080d18')
scene.fog = new THREE.FogExp2('#413455', 0.018)
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 180)
scene.add(new THREE.HemisphereLight('#a6c6ff', '#171522', 2.2))
const moon = new THREE.DirectionalLight('#93caff', 2.05)
moon.position.set(-12, 24, 8)
scene.add(moon)
const rim=new THREE.DirectionalLight(0xff9256,3.3)
rim.position.set(5,3,-9)
scene.add(rim)
// Two soft, shadowless pools of colored light add local atmosphere without a post stack.
const avenueBlue = new THREE.PointLight('#37b8df', 18, 38, 2)
avenueBlue.position.set(0, 5, 5)
scene.add(avenueBlue)
const avenueViolet = new THREE.PointLight('#9255cb', 22, 42, 2)
avenueViolet.position.set(0, 7, -42)
scene.add(avenueViolet)
const edgeLight=new THREE.PointLight(0x3eefff,8,4)
scene.add(edgeLight)

let closeup=false
function showRunner(){
  camera.position.set(.97,1.27,18.67)
  camera.lookAt(-1.61,1.23,16)
  if(closeup){
    camera.position.set(.31,1.605,16.88)
    camera.lookAt(0,1.52,16)
    camera.rotateY(Math.atan(.26*camera.aspect))
  }
  el('inspect').textContent=closeup?'FULL VIEW':'VIEW RUNNER'
  redraw=true
}
let lastPortrait=0
let redraw=true
const el=(id:string)=>document.getElementById(id)!
const sprintButton=el('sprint')
el('inspect').onclick=()=>{closeup=!closeup;showRunner()}
let sprintOn=false
function setSprint(active:boolean){
  sprintOn=active
  sprintButton.setAttribute('aria-pressed',String(active))
  sprintButton.querySelector('small')!.textContent=active?'T · TURN OFF':'T · TOGGLE'
}
sprintButton.onclick=()=>{setSprint(!sprintOn);sprintButton.blur()}
let trials:Trials
let chosen:Mode='rush'
let level=0
let chapter:1|2|3=read('chapter')===3?3:read('chapter')===2?2:1
let complete=!!read('gold')
const campaign=['The Forgotten Gate','The Lost Signal','The Last Memory']
let race:MirrorRun
let ready = false
const ui = new UIStateManager(document.querySelector<HTMLElement>('.game-shell')!)
ui.setState('MAIN_MENU')
const sound = new Audio('./pulse.mp3')
sound.volume = .32
const score=new Score()
const avatars=['KAI','MIRA','RHEA']
let avatar=[0,1,2].includes(read('runner'))?read('runner'):0
function chooseRunner(i:number){
  avatar=(i+3)%3
  player!.choose(avatar);save('runner',avatar)
  el('identity').textContent=avatars[avatar]
  redraw=true
}
el('prev').onclick=()=>chooseRunner(avatar-1)
el('next').onclick=()=>chooseRunner(avatar+1)
const rooms=new Rooms()
let arena:Arena
type Combat='battle'|'cpu'|'online'
let combat:Combat|null=null
let match:Match=duel(0,1),side=0
function lobby(){
  menu('MAIN_MENU')
  setScreen('TRACKS')
  el('track-name').textContent='VERSUS'
  el('brief').textContent='Dodge and fire across two lanes. Six shields each. Most shields after 60 seconds wins.'
  el('routes').innerHTML=`<button id="computer">VS COMPUTER <span>Offline →</span></button>
  <button id="host">CREATE ONLINE ROOM <span>1 v 1</span></button>
  <div id="joinrow"><input id="code" aria-label="Room code" maxlength="6" placeholder="ROOM CODE"><button id="join">JOIN</button></div>
  <p id="network" role="status"></p>`
  el('computer').onclick=()=>launchCombat('cpu')
  const status=(s:string)=>el('network').textContent=s
  if(location.protocol==='file:'){
    status('For online play, open the shared server link. See README in the ZIP.')
    for(const id of ['host','join','code'])(el(id) as HTMLButtonElement).disabled=true
  }else{
    status('Both players must open the same room server URL.')
    el('host').onclick=()=>connect('')
    el('join').onclick=()=>{
      const code=(el('code') as HTMLInputElement).value.trim().toUpperCase()
      if(!/^[A-F0-9]{6}$/.test(code)){status('Enter the six-character room code.');return}
      connect(code)
    }
  }
  function connect(code:string){
    status('Connecting…')
    for(const id of ['host','join'])(el(id) as HTMLButtonElement).disabled=true
    score.play('versus')
    void rooms.connect(code,avatar,status,(state,i)=>{
      if(combat!=='online')launchCombat('online')
      match=state;side=i
      if(match.winner>=0)finishCombat()
    },msg=>{lobby();status(msg)})
  }
}
function launchCombat(kind:Combat){
  if(kind!=='online')rooms.leave()
  el('compass').textContent=''
  combat=kind
  activeMission=1;world(1);physics!.cityVisible(false)
  cityEnvironment!.group.visible=false
  puzzleSystem!.setVisible(false);missionSystem!.setVisible(false)
  trials.arena(physics!.addBoxCollider)
  echoSystem!.reset()
  arena.start(kind==='battle')
  side=0;match=duel(avatar,(avatar+1)%3)
  yaw=Math.PI;pitch=.18
  player!.resetAt(new THREE.Vector3(0,0,kind==='battle'?14:7))
  follow!.update(player!.root.position,yaw,pitch,1)
  score.play(kind==='battle'?'battle':'versus')
  el('trial-title').textContent=kind==='battle'?'ECHO BATTLE':kind==='cpu'?'VS COMPUTER':'ONLINE DUEL'
  el('trial-hint').textContent=kind==='battle'?'Hold J to fire · Dodge red shots · R record / stop · E summon':'A / D strafe · Hold J to fire · Space jump'+(kind==='online'?' · Esc leave':'')
  el('trial-info').textContent='Ready'
  el('compass').textContent=''
  setScreen('PLAYING')
}
function finishCombat(battleWon=false){
  if(ui.currentState==='TRIAL_RESULT')return
  const battle=combat==='battle'
  const win=battle?battleWon:match.winner===side
  const key=battle?'survival':combat==='cpu'?'botWins':'onlineWins'
  if(win)save(key,read(key)+1)
  el('trial-result').textContent=win?'VICTORY':!battle&&match.winner===2?'DRAW':'DEFEAT'
  el('trial-name').textContent=el('trial-title').textContent
  el('trial-stats').textContent=(battle?arena.down+' / 25 drones':match.players[side].hp+' – '+match.players[1-side].hp+' shields')+'   ·   '+read(key)+' wins'
  el('trial-next').hidden=true
  el('trial-repeat').hidden=combat==='online'
  el('trial-menu').firstChild!.textContent=battle?'BACK TO TITLE ':'VERSUS MENU '
  setScreen('TRIAL_RESULT')
}
function combatFrame(dt:number){
  const p=player!
  const axis=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  const fire=keys.has('KeyJ')
  if(combat==='battle'){
    p.aim(fire?1:0)
    const result=arena.update(dt,p.root.position,fire,echoSystem!.playbackPositions,toast)
    el('trial-info').textContent='WAVE '+arena.wave+'/5   ·   '+arena.health+' shields'
    el('compass').textContent=echoSystem!.isRecording?'● RECORDING':arena.down+' / 25  ·  '+echoSystem!.activeEchoCount+' Echoes'
    if(result)finishCombat(result==='won')
    return
  }
  if(combat==='cpu'){
    const control={axis,fire,jump:jumpPressed}
    const n=Math.max(1,Math.ceil(dt/.02))
    for(let i=0;i<n;i++)simulate(match,[control,cpu(match)],dt/n)
  }else{
    rooms.move.axis=axis;rooms.move.fire=fire
    if(jumpPressed)rooms.move.jump=true
  }
  arena.draw(match,side,p)
  p.shadow.position.set(p.root.position.x,.055,7)
  camera.position.set(.59*p.root.position.x,4.6,13)
  camera.lookAt(.46*p.root.position.x,1,2)
  const you=match.players[side],foe=match.players[1-side]
  el('trial-info').textContent=avatars[you.id]+'  '+you.hp+'   /   '+foe.hp+'  '+avatars[foe.id]
  el('compass').textContent=match.time<0?'Ready  '+Math.ceil(-match.time):Math.ceil(60-match.time)+' s'
  if(match.winner>=0)finishCombat()
}

let audible = true
function ping() {
  if (!audible) return
  sound.currentTime = 0
  void sound.play().catch(()=>{})
}
function mute(){
  audible = !audible
  score.enabled=audible;score.sync()
  sound.muted = !audible
  document.querySelector('#sound')!.textContent = audible ? 'SOUND ON' : 'SOUND OFF'
  ping()
}
document.querySelector('#sound')!.addEventListener('click', mute)
const quality=document.querySelector<HTMLButtonElement>('#graphics')!
const qualityLabel=()=>quality.textContent=eco?'GRAPHICS · ECO':'GRAPHICS · HIGH'
qualityLabel()
quality.onclick=()=>{
  eco=!eco;qualityLabel()
  try{localStorage.setItem('et.low',eco?'1':'0')}catch{}
  renderer.setPixelRatio(resolution());redraw=true
}
const portrait=new THREE.PointLight(0xffdeb9,11,4.4)
portrait.position.set(1.35,2.4,17.75);scene.add(portrait)
const sky = addSky(scene)
let started = false
let paused = false
let activeMission: 1 | 2 | 3 = 1
let physics: Awaited<ReturnType<typeof createPhysics>> | undefined
let player: Awaited<ReturnType<typeof createPlayer>> | undefined
let follow: ReturnType<typeof createFollowCamera> | undefined
let cityEnvironment: ReturnType<typeof createCity> | undefined
let echoSystem: EchoSystem | undefined
let puzzleSystem: PuzzleSystem | undefined
let missionSystem: MissionSystem | undefined
let lostSignalSystem: LostSignalSystem | undefined
let memoryArchiveSystem: MemoryArchiveSystem | undefined
let missionComplete = false
const keys = new Set<string>()
let jumpPressed = false
let yaw = Math.PI
let pitch = 0.28
let last = performance.now()
let fpsFrames = 0
let fpsAt = performance.now()

let toastId = 0
const toast = (message: string) => {
  const el = document.querySelector<HTMLDivElement>('#toast')!
  el.textContent = message
  el.classList.add('visible')
  clearTimeout(toastId)
  toastId = window.setTimeout(() => el.classList.remove('visible'), 2800)
}
const updateEchoHud = () => {
  if (!echoSystem) return
  const state = echoSystem.isRecording ? 'RECORDING' : echoSystem.isPlaying ? 'ECHOES ACTIVE' : echoSystem.hasRecording ? 'ECHOES READY' : 'ECHO STANDBY'
  document.querySelector('#echo-state')!.textContent = state
  document.querySelector('#echo-timer')!.textContent = `${echoSystem.recordingCount}/${echoSystem.maxEchoes} SAVED · ${echoSystem.activeEchoCount} PLAYING${echoSystem.isRecording ? ` · ${echoSystem.elapsed.toFixed(1)} SEC` : ''}`
}
const updatePuzzleHud = () => {
  if (!puzzleSystem) return
  const plateAStatus = document.querySelector('#plate-a-status')!
  const plateBStatus = document.querySelector('#plate-b-status')!
  const gateStatus = document.querySelector('#gate-status')!
  plateAStatus.textContent = puzzleSystem.isPlateAActive ? 'ACTIVE' : 'WAITING'
  plateBStatus.textContent = puzzleSystem.isPlateBActive ? 'ACTIVE' : 'WAITING'
  plateAStatus.classList.toggle('active', puzzleSystem.isPlateAActive)
  plateBStatus.classList.toggle('active', puzzleSystem.isPlateBActive)
  gateStatus.textContent = puzzleSystem.gateStatus
  gateStatus.classList.toggle('unlocked', puzzleSystem.isUnlocked)
  document.querySelector('#puzzle-objective')!.textContent = puzzleSystem.isUnlocked
    ? 'Checkpoint secured. Reach the glowing exit portal.'
    : 'Activate both energy plates to unlock the Forgotten Gate.'
  document.querySelector('#puzzle-success')?.classList.toggle('hidden', !puzzleSystem.isUnlocked)
}
const updateLostSignalHud = () => {
  if (!lostSignalSystem) return
  const statuses = lostSignalSystem.relayStatuses
  const active = lostSignalSystem.relayActive
  for (let i = 0; i < statuses.length; i++) {
    const label = document.querySelector(`#relay-${i === 0 ? 'one' : i === 1 ? 'two' : 'three'}-status`)!
    label.textContent = statuses[i]
    label.classList.toggle('active', active[i])
  }
  document.querySelector('#lost-signal-hud .puzzle-objective')!.textContent=lostSignalSystem.hasCheckpoint?'Cross the bridge to the transmission portal.':'Activate all three signal relays.'
  const bridge = document.querySelector('#energy-bridge-status')!
  bridge.textContent = lostSignalSystem.bridgeStatus
  bridge.classList.toggle('unlocked', lostSignalSystem.isBridgeActive)
  document.querySelector('#lost-signal-checkpoint')?.classList.toggle('hidden', !lostSignalSystem.hasCheckpoint)
}
const showGateUnlocked = () => {
  ping()
  const notice = document.querySelector('#mission-notice')!
  notice.classList.remove('visible')
  void (notice as HTMLElement).offsetWidth
  notice.classList.add('visible')
  window.setTimeout(() => notice.classList.remove('visible'), 3300)
}
function setScreen(state: UIState) {
  redraw=true
  score.quiet=state!=='PLAYING'&&state!=='RUN'
  document.querySelector('main')!.classList.toggle('duel',combat==='cpu'||combat==='online')
  ui.setState(state,trials?.root.visible?4:activeMission)
  const challenge=!!trials?.root.visible
  el('checkpoint').hidden=challenge
  el('journal').hidden=challenge
  el('fresh').firstChild!.textContent=challenge?'RETRY MISSION ':'RESTART CHAPTER '
  el('gameplay-hud').classList.toggle('challenge',challenge)
  started = state === 'PLAYING' || state === 'PAUSED'
  paused = state === 'PAUSED'
  if(paused) memories.journal()
  missionComplete = state === 'MISSION_COMPLETE' || state === 'GAME_COMPLETE'
  keys.clear()
  if(!started)setSprint(false)
  sprintButton.classList.remove('fast')
  if(!started){camera.fov=58;camera.updateProjectionMatrix()}
  jumpPressed = false
  document.querySelector('#toast')!.classList.remove('visible')
  document.querySelector('#mission-notice')!.classList.remove('visible')
  if(state !== 'PLAYING' && document.pointerLockElement === canvas) document.exitPointerLock()
  if(state === 'MAIN_MENU' || state === 'MISSION_SELECT'){
    closeup=false;showRunner()
  }
  ping()
}
function showMissionComplete(){
  try { localStorage.setItem('echoes-of-tomorrow-mission-'+activeMission+'-complete','true') } catch {}
  if(activeMission<3){
    chapter=activeMission===1?2:3
    save('chapter',chapter)
    launch(chapter,true)
    toast(chapter===2?'Gate cleared  ·  Restore the signal':'Signal restored  ·  Enter the archive')
    return
  }
  complete=true;save('gold',1);save('chapter',1);chapter=1
  memories.award()
  endingIndex=0;renderEndingStep()
  setScreen('GAME_COMPLETE')
}
const endingLines = [
  'The signals were not a call for help. They were memories asking to be heard.',
  'When the city power failed, its people escaped through the southern transit tunnels.',
  'The archive stayed behind. It held every voice, every ordinary day, every name.',
  'You are not the last survivor. You are the first witness to what they left behind.',
]
let endingIndex = 0
const renderEndingStep = () => {
  const final = endingIndex >= endingLines.length
  el('prize').hidden=!final
  document.querySelector('#ending-title')!.textContent = final ? 'CAMPAIGN COMPLETE' : 'THE LAST MEMORY'
  document.querySelector('#ending-line')!.textContent = final ? 'THE END' : endingLines[endingIndex]
  document.querySelector('#ending-progress')!.textContent = final ? 'ARCHIVE TRANSMISSION COMPLETE' : `MEMORY ${String(endingIndex + 1).padStart(2, '0')} / 04`
  document.querySelector('#ending-continue')?.classList.toggle('hidden', final)
  document.querySelector('#ending-mission-select')?.classList.toggle('hidden', !final)
}
const advanceEnding = () => { endingIndex++; renderEndingStep() }
function lock(){
  if(document.pointerLockElement===canvas)return
  try { canvas.requestPointerLock?.()?.catch(()=>{}) } catch {}
}
function world(m:1|2|3) {
  cityEnvironment!.group.visible = m === 1
  physics!.cityVisible(m===1)
  puzzleSystem!.setVisible(m===1)
  missionSystem!.setVisible(m===1)
  lostSignalSystem!.setVisible(m===2)
  memoryArchiveSystem!.setVisible(m===3)
}
function menu(state:'MISSION_SELECT'|'MAIN_MENU'){
  if(!ready) return
  score.play(null)
  rooms.leave();combat=null;arena.hide()
  el('trial-repeat').hidden=false
  el('trial-menu').firstChild!.textContent='MISSION LIST '
  race.hide()
  trials.hide()
  world(1)
  player!.resetAt(new THREE.Vector3(0,0,16))
  echoSystem!.reset()
  player!.root.rotation.y=.49
  let count=0
  for(const mode of ['rush','ghost','mirror'])for(let i=0;i<5;i++)if(read(mode+i))count++
  el('medals').textContent=(complete?'✦ SOLAR GOLD  /  ':'')+count+' OF 15 CHALLENGES CLEARED'
  el('chapters').innerHTML=campaign.map((title,i)=>'<div class="'+(i===chapter-1?'current':'')+'">0'+(i+1)+' &nbsp; '+title+'<span>'+(i<chapter-1?'✓':i===chapter-1?'◆':'')+'</span></div>').join('')
  el('start-button').textContent=chapter===1?(complete?'PLAY CAMPAIGN AGAIN':'BEGIN CAMPAIGN'):'CONTINUE CHAPTER 0'+chapter
  el('reset-story').hidden=chapter===1
  setScreen(state)
}
function select(mode:Mode){
  if(!ready)return
  menu('MAIN_MENU')
  chosen=mode
  el('track-name').textContent=titles[mode].toUpperCase()
  el('brief').textContent=descriptions[mode]
  el('routes').replaceChildren()
  tracks[mode].forEach((name,i)=>{
    const b=document.createElement('button')
    const record=read(mode+i)
    b.innerHTML='0'+(i+1)+'  /  '+name+'<span>'+(record?'✓ '+(mode==='mirror'?record+' pts':record+' s'):mode==='mirror'?goals[i]+' pairs':'→')+'</span>'
    b.onclick=()=>begin(i)
    el('routes').append(b)
  })
  setScreen('TRACKS')
}
function begin(i:number){
  level=i
  score.play(chosen)
  if(chosen==='mirror'){
    race.level=i
    el('mirror-goal').textContent='Win with '+goals[i]+' cyan and '+goals[i]+' gold in three waves.'
    el('run-best').textContent='BEST '+read('mirror'+i)
    setScreen('RUN_GUIDE')
    return
  }
  activeMission=1
  world(1)
  cityEnvironment!.group.visible=false;physics!.cityVisible(false)
  puzzleSystem!.setVisible(false);missionSystem!.setVisible(false)
  trials.start(chosen,i,physics!.addBoxCollider)
  const start=new THREE.Vector3(0,0,16)
  player!.setRespawnPoint(start);player!.resetAt(start)
  echoSystem!.reset()
  yaw=Math.PI; pitch=.26
  follow!.update(player!.root.position,yaw,pitch,1)
  el('trial-title').textContent='0'+(i+1)+'  /  '+tracks[chosen][i]
  el('trial-hint').textContent=chosen==='rush'?'T sprint · Space jump · Click scene to look':'Grab crystals · Avoid red scans · Reach the ring'
  setScreen('PLAYING')
}
function stepTrial(dt:number){
  const p=player!.root.position
  const result=trials.update(p,dt,s=>{ping();toast(s)})
  el('trial-info').textContent=trials.collected+' / '+trials.count+'   ·   '+(chosen==='rush'?Math.max(0,trials.remaining).toFixed(1)+' s left':(3-trials.hits)+' shields')
  const target=trials.target(p)
  const dx=target.x-p.x,dz=target.z-p.z
  const delta=Math.atan2(dx,dz)-yaw
  const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(delta*4/Math.PI)%8+8)%8]
  el('compass').textContent=arrow+'   '+Math.ceil(Math.hypot(dx,dz))+' m'
  if(!result)return
  const win=result==='won'
  const key=chosen+level
  const time=Number((trials.score+trials.penalty).toFixed(2))
  if(win)save(key,Math.min(time,read(key)||Infinity))
  el('trial-result').textContent=win?(level===4?'FINALE CLEARED':'MISSION CLEAR'):chosen==='rush'?'TIME UP':'DETECTED'
  el('trial-name').textContent=titles[chosen]+' / '+tracks[chosen][level]
  el('trial-stats').textContent=win?time+' s including penalties  ·  Best '+read(key)+' s':trials.collected+' / '+trials.count+' collected'
  el('trial-next').hidden=!win||level===4
  setScreen('TRIAL_RESULT')
}
function launch(m:1|2|3,fresh=false){
  if(!ready) return
  score.play("campaign")
  activeMission=m
  world(m)
  echoSystem!.reset()
  let pos = new THREE.Vector3(0,0,16)
  if(m===1){
    missionSystem!.restart(fresh)
    puzzleSystem!.restartFromCheckpoint(fresh)
    updatePuzzleHud()
  }else if(m===2){
    const lab=lostSignalSystem!
    lab.restart(fresh)
    pos=lab.hasCheckpoint?lab.checkpointSpawn:new THREE.Vector3(0,0,18)
    updateLostSignalHud()
  }else{
    memoryArchiveSystem!.restart(fresh)
    pos=memoryArchiveSystem!.checkpointSpawn
  }
  player!.setRespawnPoint(pos,Math.PI)
  player!.resetAt(pos)
  yaw=Math.PI; pitch=.145
  follow!.update(player!.root.position,yaw,pitch,1)
  document.querySelector('.brand-mark span')!.textContent=' / 0'+m
  document.querySelector('.location')!.innerHTML='<i></i> '+['SECTOR 07 / THE QUIET DISTRICT','FACILITY 02 / SIGNAL RESEARCH','ARCHIVE 03 / MEMORY CORE'][m-1]
  document.querySelector('#mode-label')!.textContent='MISSION 0'+m
  setScreen('PLAYING')
  updateEchoHud()
}

function togglePause(){
  if(combat==='online'){lobby();return}
  if(!started) return
  setScreen(paused?'PLAYING':'PAUSED')

}
function run(same=false){
  if(!ready)return
  score.play("mirror")
  world(1)
  cityEnvironment!.group.visible=false
  physics!.cityVisible(false)
  puzzleSystem!.setVisible(false)
  missionSystem!.setVisible(false)
  race.start(same)
  setScreen('RUN')
}
function racePause(){setScreen(ui.currentState==='RUN'?'RUN_PAUSE':'RUN')}
window.addEventListener('blur',()=>{if(ui.currentState==='RUN')racePause()})
const actions:Record<string,()=>void>={
 'mirror-start':()=>select('mirror'),go:()=>run(),home:()=>select('mirror'),
 rush:()=>select('rush'),ghost:()=>select('ghost'),'track-back':()=>menu('MAIN_MENU'),
 battle:()=>launchCombat('battle'),versus:lobby,
 'trial-menu':()=>combat==='battle'?menu('MAIN_MENU'):combat?lobby():select(chosen),'trial-repeat':()=>combat?launchCombat(combat):begin(level),'trial-next':()=>begin(level+1),
 'mirror-next':()=>{menu('MAIN_MENU');begin(level+1)},'reset-story':()=>{chapter=1;save('chapter',1);launch(1,true)},
 'resume-run':racePause,'restart-run':()=>run(true),'retry-run':()=>run(true),'random-run':()=>run(),
 'quit-run':()=>menu('MAIN_MENU'),'end-run':()=>select('mirror'),
 'open-mission-select':()=>menu('MISSION_SELECT'),'back-to-main-menu':()=>menu('MAIN_MENU'),
 'start-button':()=>launch(chapter,chapter===1),
 'resume-button':togglePause,checkpoint:()=>launch(activeMission),fresh:()=>combat?launchCombat(combat):trials.root.visible?begin(level):launch(activeMission,true),
 'choose':()=>combat?menu('MAIN_MENU'):trials.root.visible?select(chosen):menu('MAIN_MENU'),
 'ending-mission-select':()=>menu('MAIN_MENU'),
 'ending-continue':()=>{ping();advanceEnding()}
}
for(const [id,action] of Object.entries(actions)) document.getElementById(id)!.addEventListener('click',action)
canvas.addEventListener('click',()=>{if(ui.currentState==='PLAYING'&&!combat)lock()})
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement && ui.currentState==='PLAYING')togglePause()
})
document.addEventListener('mousemove', (event) => {
  if (document.pointerLockElement !== canvas || paused) return
  yaw -= event.movementX * 0.0022
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.0018, -0.12, 0.72)
})
document.addEventListener('keydown', (event) => {
  if(event.target instanceof HTMLInputElement)return
  if(ready&&!event.repeat&&!event.ctrlKey&&!event.metaKey){
    if(event.code==='KeyL'){quality.click();toast(eco?'Eco graphics':'High graphics');return}
    if(event.code==='KeyG'&&!(activeMission===3&&ui.currentState==='PLAYING')){const on=district.weather();redraw=true;toast(on?(eco?'Rain needs high graphics':'Rain on'):'Rain off');return}
    if(ui.currentState==='PLAYING'){
      if(event.code==='KeyT'){setSprint(!sprintOn);return}
      if(event.code==='KeyF'){toast(district.light()?'Flashlight on':'Flashlight off');return}
      if(event.code==='KeyV'){toast(memories.change());return}
    }
  }
  if(event.code==='KeyM'&&!event.repeat){mute();return}
  if(ui.currentState==='RUN'||ui.currentState==='RUN_PAUSE'){
    if(event.repeat||event.ctrlKey||event.metaKey||event.altKey)return
    if(event.code==='Escape')racePause()
    else if(ui.currentState==='RUN'){
      if(['KeyA','ArrowLeft'].includes(event.code))race.steer(-1)
      if(['KeyD','ArrowRight'].includes(event.code))race.steer(1)
      event.preventDefault()
    }
    return
  }
  if (missionComplete || !started || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.code === 'Escape' && started) {
    event.preventDefault()
    if(!event.repeat)togglePause()
    return
  }
  if(paused) return
  if(trials.root.visible&&combat!=='battle'&&['KeyX','KeyR','KeyE'].includes(event.code))return
  if(event.code==='KeyX'&&!event.repeat){echoSystem?.reset();toast('ECHOES CLEARED');return}
  if(['KeyR','KeyE'].includes(event.code)&&!event.repeat)ping()
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyR', 'KeyE'].includes(event.code)) event.preventDefault()
  if (event.code === 'KeyR' && !event.repeat && started && !paused && echoSystem && player) {
    if (echoSystem.isRecording) {
      echoSystem.stopRecording(player.root.position, player.root.rotation.y)
      toast(`${echoSystem.recordingCount}/${echoSystem.maxEchoes} SAVED · PRESS E TO REPLAY TOGETHER`)
    } else {
      echoSystem.startRecording(player.root.position, player.root.rotation.y)
      toast(`RECORDING ECHO ${Math.min(3,echoSystem.recordingCount + 1)}/${echoSystem.maxEchoes} · MAX 20 SECONDS`)
    }
    updateEchoHud()
    return
  }
  if (event.code === 'KeyE' && !event.repeat && started && !paused && echoSystem) {
    if (echoSystem.isRecording) toast('STOP RECORDING BEFORE PLAYBACK')
    else if (echoSystem.spawnEcho()) toast(`${echoSystem.activeEchoCount} ECHOES REPLAYING TOGETHER`)
    else toast('RECORD A PATH FIRST · PRESS R')
    updateEchoHud()
    return
  }
  if (event.code === 'Space' && !event.repeat && started && !paused) jumpPressed = true
  keys.add(event.code)
})
document.addEventListener('keyup', (event) => keys.delete(event.code))
window.addEventListener('blur', () => keys.clear())
window.addEventListener('resize', () => {
  redraw=true
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  if(closeup&&ui.currentState==="MAIN_MENU")showRunner()
  renderer.setSize(innerWidth, innerHeight)
  renderer.setPixelRatio(resolution())
})

async function start() {
  physics = await createPhysics()
  cityEnvironment = createCity(scene, physics.addCityCollider)
  player = await createPlayer(scene, physics.world)
  chooseRunner(avatar)
  arena=new Arena(scene)
  district=createDistrict(scene,cityEnvironment.group,physics.addCityCollider)
  memories=makeMemories(scene,player.paint)
  player.setRespawnPoint(new THREE.Vector3(0, 0, 16), Math.PI)
  echoSystem = new EchoSystem(scene)
  puzzleSystem = new PuzzleSystem(scene, physics.addGateCollider, showGateUnlocked)
  missionSystem = new MissionSystem(scene)
  lostSignalSystem = new LostSignalSystem(scene, physics.addBoxCollider)
  memoryArchiveSystem = new MemoryArchiveSystem(scene, physics.addBoxCollider, (checkpoint) => {
    if (player && memoryArchiveSystem) player.setRespawnPoint(memoryArchiveSystem.checkpointSpawn, Math.PI)
    echoSystem?.reset()
    ping()
    toast(`ARCHIVE CHECKPOINT ${checkpoint} SECURED`)
  })
  follow = createFollowCamera(camera,physics.clearance)
  trials=new Trials(scene)
  race=new MirrorRun(scene,camera,player,echoSystem,ping,()=>{
    if(race.won)save('mirror'+level,Math.max(read('mirror'+level),Number(el('total').textContent!.replace(/,/g,''))))
    el('mirror-next').hidden=!race.won||level>=4
    setScreen('RUN_RESULT')
  })
  ready = true
  menu('MAIN_MENU')
  document.querySelector('#loading')?.classList.add('hidden')
  requestAnimationFrame(frame)
}
function frame(now: number) {
  requestAnimationFrame(frame)
  const delta = Math.min((now - last) / 1000, 0.04)
  last = now
  if(ui.currentState==='RUN')race.update(delta)
  if (ready && physics && player && follow && started && !paused && !missionComplete) {
    if(combat==='cpu'||combat==='online'){
      combatFrame(delta)
    }else{
    if(!combat)yaw += (Number(keys.has('KeyQ'))-Number(keys.has('KeyC')))*delta*2
    physics.step(delta)
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'))
    const strafe = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    const running=sprintOn||keys.has('ShiftLeft')||keys.has('ShiftRight')
    const fast=running&&!!(forward||strafe)
    sprintButton.classList.toggle('fast',fast)
    camera.fov=THREE.MathUtils.damp(camera.fov,fast?66:58,6,delta)
    camera.updateProjectionMatrix()
    player.update(forward, strafe, yaw, delta, jumpPressed,running)
    follow.update(player.root.position, yaw, pitch, delta)
    echoSystem?.update(player.root.position, player.root.rotation.y, delta)
    if(combat==='battle')combatFrame(delta)
    else if(trials.root.visible)stepTrial(delta)
    else if (activeMission === 1) {
      puzzleSystem?.update(player.root.position, echoSystem?.playbackPositions, delta)
      if (missionSystem?.update(player.root.position, puzzleSystem?.isUnlocked ?? false, delta)) showMissionComplete()
      updatePuzzleHud()
    } else if (activeMission === 2) {
      const hadCheckpoint = lostSignalSystem?.hasCheckpoint ?? false
      const completed = lostSignalSystem?.update(player.root.position, echoSystem?.playbackPositions, delta) ?? false
      if (!hadCheckpoint && lostSignalSystem?.hasCheckpoint) {ping();player.setRespawnPoint(lostSignalSystem.checkpointSpawn, Math.PI)}
      if (completed) showMissionComplete()
      updateLostSignalHud()
    } else {
      const completed = memoryArchiveSystem?.update(player.root.position, echoSystem?.playbackPositions ?? [], delta) ?? false
      document.querySelector('#archive-objective')!.textContent = memoryArchiveSystem?.objective ?? ''
      document.querySelector('#archive-status')!.textContent = memoryArchiveSystem?.status ?? ''
      document.querySelector('#archive-checkpoint')!.textContent = `CHECKPOINT 0${memoryArchiveSystem?.checkpoint ?? 0}`
      if (completed) showMissionComplete()
    }
    updateEchoHud()
    }
    jumpPressed = false
  }
  if(started && !paused && player){
    const {x,z}=player.root.position
    document.querySelector('.coordinates')!.textContent='N '+Math.round(-z)+' / E '+Math.round(x)
  }
  if(!paused)cityEnvironment?.update(now / 1000)
  if(ui.currentState!=='PLAYING' && ui.currentState!=='RUN' && !redraw){
    if(ui.currentState!=='MAIN_MENU'||eco||now-lastPortrait<65)return
  }
  lastPortrait=now
  redraw=false
  portrait.visible=ui.currentState==='MAIN_MENU'
  player!.signal((ui.currentState==='PLAYING')&&!!echoSystem?.isRecording,(ui.currentState==='PLAYING')&&!!echoSystem?.isPlaying)
  if(portrait.visible)player!.idle(now*.001)
  const playing=ui.currentState==='PLAYING'
  const mode=trials.root.visible?4:ui.currentState.startsWith('RUN')&&ui.currentState!=='RUN_GUIDE'?0:cityEnvironment!.group.visible?1:activeMission
  district.update(mode,playing||mode===0?delta:0,camera,player!.root.position,yaw,eco,playing,reflectOK)
  memories.update(activeMission,player!.root.position,playing&&!trials.root.visible,delta,msg=>{ping();toast(msg)})
  edgeLight.position.set(-1.25,1.95,-.87).add(player!.root.position)
  sky.position.copy(camera.position)
  renderer.render(scene, camera)
  fpsFrames++
  if (now - fpsAt > 600) {
    document.querySelector('#fps')!.textContent = `${Math.round(fpsFrames * 1000 / (now - fpsAt))} FPS`
    fpsFrames = 0
    fpsAt = now
  }
}
start().catch((error: unknown) => { console.error(error); document.querySelector('#loading')!.textContent='Could not load the city. Refresh to retry.' })











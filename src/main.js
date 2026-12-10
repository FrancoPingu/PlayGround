import * as THREE from '../vendor/three.module.js'
import { createWorld, ROOM_DEFS, OFFICE_SPOTS } from './world.js'
import {
  createCharacters, updateCharacter, flashCharacter, resetCharacterMaterials,
  setCharacterEyes
} from './characters.js'
import { GameAudio } from './audio.js'
import { environmentTexture, mulberry32 } from './textures.js'

const $ = id => document.getElementById(id)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches
if (isTouch) document.body.classList.add('touch')

const SAVE_KEY = 'cincoNochesAlfredo.v1'
const DURATION = 96
const AIM_THRESHOLD = isTouch ? 0.885 : 0.932
const ACTIVE_BY_NIGHT = {
  1: ['alfredo'],
  2: ['alfredo', 'bruno'],
  3: ['alfredo', 'bruno', 'chispita'],
  4: ['alfredo', 'bruno', 'chispita'],
  5: ['alfredo', 'bruno', 'chispita']
}
const PATHS = {
  alfredo: [0, 1, 3, 5],
  bruno: [0, 4, 2, 5],
  chispita: [0, 2, 1, 5]
}
const DIFF = {
  1: { interval: 4.7, chance: 0.40, attack: 13.0, franco: 0.006 },
  2: { interval: 4.1, chance: 0.46, attack: 12.0, franco: 0.008 },
  3: { interval: 3.6, chance: 0.52, attack: 10.5, franco: 0.010 },
  4: { interval: 3.1, chance: 0.59, attack: 9.3, franco: 0.013 },
  5: { interval: 2.7, chance: 0.67, attack: 8.2, franco: 0.017 }
}
const ROOM_DESCS = [
  'ZONA DE ESPECTÁCULOS',
  'SALA DE MESAS Y CUMPLEAÑOS',
  'ZONA DE COCINA — ACCESO RESTRINGIDO',
  'ALMACÉN DE REPUESTOS',
  'SERVICIOS — AGUA CORRIENTE',
  'PASILLO PRINCIPAL — SALIDA'
]
const CHAR_DEATH = {
  alfredo: {
    title: 'TE ATRAPÓ ALFREDO',
    text: '«Un abrazo de tu tío, campeón.» Alfredo no piensa soltarte hasta que salga el sol.'
  },
  bruno: {
    title: 'BRUNO TE ENCONTRÓ',
    text: 'Bruno llevaba media noche detrás de la puerta. Solo quería que le hicieras compañía. Para siempre.'
  },
  chispita: {
    title: 'CHISPITA TE COMIÓ',
    text: 'Chispita dice que sabes a pollo. Chispita nunca miente.'
  },
  franco: {
    title: 'FRANCO TE ENCONTRÓ',
    text: 'No había nada que disparar. Franco llevaba media hora sentado a tu lado, esperando a que te giraras.'
  }
}

/* ------------------------------------------------------------------ */
/*  Small procedural assets                                            */
/* ------------------------------------------------------------------ */

function makeNoiseDataURL(size = 180) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const rand = mulberry32(9321)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(rand() * 255)
    img.data[i] = v
    img.data[i + 1] = v
    img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}

const noiseURL = makeNoiseDataURL()
for (const id of ['fx-noise', 'cam-noise']) {
  const el = $(id)
  if (el) el.style.backgroundImage = `url("${noiseURL}")`
}

function makeFlashTexture() {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 120)
  g.addColorStop(0, 'rgba(255,255,235,1)')
  g.addColorStop(0.18, 'rgba(255,220,140,0.95)')
  g.addColorStop(0.45, 'rgba(255,130,40,0.45)')
  g.addColorStop(1, 'rgba(255,80,10,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = 'rgba(255,245,200,0.85)'
  ctx.lineWidth = 4
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(128 + Math.cos(a) * 25, 128 + Math.sin(a) * 25)
    ctx.lineTo(128 + Math.cos(a) * (70 + Math.random() * 50), 128 + Math.sin(a) * (70 + Math.random() * 50))
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ------------------------------------------------------------------ */
/*  Renderer / scene                                                   */
/* ------------------------------------------------------------------ */

const canvas = $('scene')
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isTouch,
  powerPreference: 'high-performance',
  alpha: false
})
const pixelRatio = () => Math.min(window.devicePixelRatio || 1, isTouch ? 1.35 : 1.6)
renderer.setPixelRatio(pixelRatio())
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.04
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x050403)

const envTex = environmentTexture()
envTex.mapping = THREE.EquirectangularReflectionMapping
scene.environment = envTex

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.045, 110)
camera.rotation.order = 'YXZ'
camera.position.set(0, 1.62, 4.4)
scene.add(camera)

const world = createWorld(scene)
const chars = createCharacters()
for (const c of chars) {
  c.active = false
  scene.add(c.root)
  c.root.visible = false
}
const [alfredo, bruno, chispita, franco] = chars
const byType = Object.fromEntries(chars.map(c => [c.type, c]))
chars.forEach((c, i) => { c.slot = i })

const threatLight = new THREE.PointLight(0xff2a12, 0, 6, 2)
scene.add(threatLight)

const francoLight = new THREE.PointLight(0xff1a0a, 0, 7, 2)
scene.add(francoLight)

const scareLight = new THREE.PointLight(0xffd2a8, 0, 7, 2)
scene.add(scareLight)

/* ------------------------------------------------------------------ */
/*  Weapon view model                                                  */
/* ------------------------------------------------------------------ */

function buildGun() {
  const gun = new THREE.Group()
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.2 })
  const steel = new THREE.MeshStandardMaterial({ color: 0x40464a, metalness: 0.92, roughness: 0.22, envMapIntensity: 1.3 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x0e0f10, metalness: 0.6, roughness: 0.55 })
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2113, roughness: 0.62, metalness: 0.05 })
  const glove = new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 0.88 })

  function box(w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = gun) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, rz)
    parent.add(m)
    return m
  }
  function cyl(rt, rb, h, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = gun, seg = 14) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat)
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, rz)
    parent.add(m)
    return m
  }

  // grip and frame
  box(0.095, 0.24, 0.12, wood, 0, -0.16, 0.06, -0.22)
  box(0.115, 0.15, 0.3, metal, 0, 0.005, -0.02)
  box(0.08, 0.08, 0.18, steel, 0, 0.09, -0.1)
  // trigger guard
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 6, 14, Math.PI * 1.25), steel)
  guard.position.set(0, -0.075, 0.035)
  guard.rotation.set(0, Math.PI / 2, -0.25)
  gun.add(guard)
  box(0.012, 0.07, 0.018, steel, 0, -0.055, 0.055, 0.25)
  // barrel
  cyl(0.036, 0.038, 0.44, steel, 0, 0.038, -0.28, Math.PI / 2)
  cyl(0.044, 0.044, 0.07, metal, 0, 0.038, -0.085, Math.PI / 2)
  // cylinder
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.13, 18), metal)
  drum.position.set(0, 0.035, -0.055)
  drum.rotation.x = Math.PI / 2
  gun.add(drum)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2
    cyl(0.014, 0.014, 0.135, dark, Math.cos(a) * 0.04, 0.035 + Math.sin(a) * 0.04, -0.055, Math.PI / 2, 0, 0, gun, 8)
  }
  // hammer and sight
  box(0.022, 0.06, 0.03, steel, 0, 0.105, 0.083, 0.35)
  box(0.012, 0.025, 0.05, steel, 0, 0.092, -0.3)
  box(0.015, 0.02, 0.015, steel, 0, 0.092, 0.088)
  // hand / glove wrapped around grip
  const hand = new THREE.Group()
  hand.position.set(0.0, -0.19, 0.075)
  hand.rotation.set(-0.15, 0, 0.02)
  gun.add(hand)
  box(0.115, 0.17, 0.13, glove, 0, 0, 0, 0, 0, 0, hand)
  box(0.04, 0.09, 0.06, glove, -0.075, 0.02, -0.035, 0.2, 0, 0.4, hand)
  box(0.035, 0.075, 0.05, glove, 0.055, 0.03, -0.05, 0.3, 0.2, -0.2, hand)
  // sleeve
  const sleeve = cyl(0.075, 0.09, 0.26, new THREE.MeshStandardMaterial({ color: 0x292822, roughness: 0.95 }), 0.03, -0.2, 0.17, -0.55)
  sleeve.rotation.z = -0.2
  box(0.2, 0.08, 0.18, glove, 0.0, -0.11, 0.11, -0.2, 0, 0, hand)

  // muzzle flash
  const flashMat = new THREE.SpriteMaterial({
    map: makeFlashTexture(), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true
  })
  const flashSprite = new THREE.Sprite(flashMat)
  flashSprite.position.set(0, 0.038, -0.52)
  flashSprite.scale.setScalar(0.42)
  flashSprite.visible = false
  gun.add(flashSprite)
  const muzzle = new THREE.PointLight(0xffb45a, 0, 3.4, 2)
  muzzle.position.set(0, 0.04, -0.55)
  gun.add(muzzle)

  gun.position.set(0.34, -0.28, -0.62)
  gun.rotation.set(0.06, -0.24, 0.02)
  camera.add(gun)
  const gunLight = new THREE.PointLight(0xffc184, 0.9, 1.7, 2)
  gunLight.position.set(0.38, 0.08, 0.18)
  camera.add(gunLight)
  return { gun, muzzle, flashSprite, gunLight }
}

const weapon = buildGun()
weapon.gun.visible = false

function weaponBasePose() {
  const aspect = camera.aspect || 1
  if (aspect < 0.95) return { x: 0.11, y: -0.335, z: -0.57, scale: 0.92 }
  if (aspect < 1.3) return { x: 0.24, y: -0.315, z: -0.605, scale: 0.96 }
  return { x: 0.35, y: -0.3, z: -0.64, scale: 1 }
}

/* ------------------------------------------------------------------ */
/*  Audio                                                              */
/* ------------------------------------------------------------------ */

const audio = new GameAudio()

/* ------------------------------------------------------------------ */
/*  DOM references                                                     */
/* ------------------------------------------------------------------ */

const ui = {
  hud: $('hud'),
  hudNight: $('hud-night'),
  hudTime: $('hud-time'),
  ammoMag: $('ammo-mag'),
  ammoReserve: $('ammo-reserve'),
  hudAmmo: $('hud-ammo'),
  hudPerreos: $('hud-perreos'),
  perreoCount: $('perreo-count'),
  crosshair: $('crosshair'),
  threatArrow: $('threat-arrow'),
  threatArrowIcon: document.querySelector('#threat-arrow .threat-arrow-icon'),
  threatArrowLabel: document.querySelector('#threat-arrow .threat-arrow-label'),
  subtitle: $('subtitle'),
  hintBar: $('hint-bar'),
  reloadBar: $('reload-bar'),
  reloadFill: document.querySelector('#reload-bar .reload-fill'),
  tutorial: $('tutorial-card'),
  lockPrompt: $('lock-prompt'),
  cameraUI: $('camera-ui'),
  camNum: $('cam-num'),
  camName: $('cam-name'),
  camDesc: $('cam-desc'),
  camClock: $('cam-clock'),
  camMap: $('cam-map'),
  camClose: $('cam-close'),
  camToast: $('cam-toast'),
  banner: $('banner'),
  bannerNight: $('banner-night'),
  menu: $('menu'),
  howto: $('howto'),
  credits: $('credits'),
  pause: $('pause'),
  death: $('death'),
  win: $('win'),
  nightList: $('night-list'),
  btnStart: $('btn-start'),
  saveLine: $('save-line'),
  deathTitle: $('death-title'),
  deathText: $('death-text'),
  deathStats: $('death-stats'),
  deathTiny: $('death-tiny'),
  winTitle: $('win-title'),
  winText: $('win-text'),
  winKicker: $('win-kicker'),
  winStats: $('win-stats'),
  winTiny: $('win-tiny'),
  btnNextNight: $('btn-next-night'),
  btnMute: $('btn-mute'),
  flash: $('flash'),
  volSlider: $('vol-slider'),
  sensSlider: $('sens-slider')
}

/* ------------------------------------------------------------------ */
/*  Persistent settings                                                */
/* ------------------------------------------------------------------ */

let saved = {}
try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') } catch {}

const S = {
  mode: 'menu',
  paused: false,
  worldTime: 0,
  menuTime: 0,
  simTime: 0,
  night: 1,
  selectedNight: clamp(Number(saved.unlocked) || 1, 1, 5),
  unlocked: clamp(Number(saved.unlocked) || 1, 1, 5),
  elapsed: 0,
  duration: DURATION,
  hour: 0,
  yaw: 0,
  pitch: -0.02,
  sensitivity: clamp(Number(saved.sens) || 1, 0.2, 2),
  ammo: 6,
  reserve: 18,
  magSize: 6,
  reloading: false,
  reloadT: 0,
  reloadTotal: 1.45,
  shots: 0,
  hits: 0,
  perreos: 0,
  perreosTotal: Number(saved.perreos) || 0,
  cameraRoom: -1,
  camPanX: 0,
  camPanY: 0,
  dragging: false,
  dragMoved: 0,
  lastMouseX: 0,
  lastMouseY: 0,
  attacker: null,
  attackSpot: null,
  attackTimer: 0,
  lastAttackSpot: '',
  shake: 0,
  gunRecoil: 0,
  muzzleT: 0,
  pointerLocked: false,
  hadLock: false,
  lockFailed: false,
  francoT: 0,
  francoTriggered: false,
  francoLineShown: false,
  jumpscareT: 0,
  jumpscareChar: null,
  lastDeathChar: null,
  subtitleTimer: null,
  bannerTimer: null,
  tutorialTimer: null,
  camToastTimer: null,
  twerkCheckT: 0,
  lastTwerkAt: -99,
  warnedLate: false,
  francoCheckT: 0,
  ambienceT: 8,
  muted: Boolean(saved.muted),
  volume: Number.isFinite(Number(saved.volume)) ? clamp(Number(saved.volume), 0, 1) : 0.85,
  flashTimer: null
}

const audioGame = audio
function ensureAudio() {
  audioGame.init()
  audioGame.setMuted(S.muted)
  audioGame.setVolume(S.volume)
  audioGame.resume()
}

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      unlocked: S.unlocked,
      perreos: S.perreosTotal,
      muted: S.muted,
      volume: S.volume,
      sens: S.sensitivity
    }))
  } catch {}
}

/* ------------------------------------------------------------------ */
/*  UI builders                                                        */
/* ------------------------------------------------------------------ */

function renderNights() {
  ui.nightList.innerHTML = ''
  for (let n = 1; n <= 5; n++) {
    const b = document.createElement('button')
    b.className = 'night-btn' + (n === S.selectedNight ? ' selected' : '')
    b.dataset.night = String(n)
    b.disabled = n > S.unlocked
    b.innerHTML = `<span class="nb-num">0${n}</span><span class="nb-label">NOCHE</span>${n > S.unlocked ? '<span class="nb-lock">BLOQ.</span>' : ''}`
    b.addEventListener('click', () => {
      if (n > S.unlocked) return
      S.selectedNight = n
      ensureAudio()
      audio.ui('click')
      renderNights()
    })
    ui.nightList.appendChild(b)
  }
  ui.btnStart.textContent = `EMPEZAR NOCHE ${S.selectedNight}`
  ui.saveLine.textContent = `PROGRESO: NOCHE ${S.unlocked} DESBLOQUEADA · PERREOS TOTALES: ${S.perreosTotal}`
}

function buildCameraMap() {
  ui.camMap.innerHTML = ''
  ROOM_DEFS.forEach((def, i) => {
    const b = document.createElement('button')
    b.className = 'cam-btn'
    b.dataset.room = String(i)
    b.innerHTML = `<span class="num">0${def.num}</span><span class="name">${def.name}</span><span class="dot"></span>`
    b.addEventListener('click', () => {
      ensureAudio()
      switchCamera(i)
    })
    ui.camMap.appendChild(b)
  })
}

function updateCameraUI() {
  if (S.cameraRoom < 0) return
  const def = ROOM_DEFS[S.cameraRoom]
  ui.camNum.textContent = `0${def.num}`
  ui.camName.textContent = def.name
  ui.camDesc.textContent = ROOM_DESCS[S.cameraRoom]
  ui.camClock.textContent = formatHour(S.hour)
  ui.camMap.querySelectorAll('.cam-btn').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.room) === S.cameraRoom)
  })
}

function formatHour(h) {
  const hour = h === 0 ? 12 : h
  return `${hour}:00 AM`
}

function updateHud() {
  ui.hudNight.textContent = `NOCHE ${S.night}`
  ui.hudTime.textContent = formatHour(S.hour)
  ui.ammoMag.textContent = String(S.ammo)
  ui.ammoReserve.textContent = String(S.reserve)
  ui.hudAmmo.classList.toggle('low', S.ammo > 0 && S.ammo <= 2)
  ui.hudAmmo.classList.toggle('empty', S.ammo === 0)
  ui.hudPerreos.classList.toggle('hidden', S.perreos === 0)
  ui.perreoCount.textContent = String(S.perreos)
  if (S.reloading) {
    ui.reloadBar.classList.remove('hidden')
    const p = 1 - clamp(S.reloadT / S.reloadTotal, 0, 1)
    ui.reloadFill.style.width = `${(p * 100).toFixed(1)}%`
  } else {
    ui.reloadBar.classList.add('hidden')
  }
  ui.lockPrompt.classList.toggle('hidden', !(!isTouch && S.mode === 'playing' && !S.paused && !S.pointerLocked && S.hadLock && !S.lockFailed))
  ui.camClock.textContent = formatHour(S.hour)
}

function showSubtitle(text, duration = 3, type = '') {
  clearTimeout(S.subtitleTimer)
  ui.subtitle.textContent = text
  ui.subtitle.className = 'visible' + (type ? ' ' + type : '')
  S.subtitleTimer = setTimeout(() => {
    ui.subtitle.classList.remove('visible')
  }, duration * 1000)
}

function camToast(text, type = '', duration = 4) {
  clearTimeout(S.camToastTimer)
  ui.camToast.textContent = text
  ui.camToast.className = 'cam-toast visible' + (type ? ' ' + type : '')
  S.camToastTimer = setTimeout(() => {
    ui.camToast.classList.remove('visible')
  }, duration * 1000)
}

function showBanner(night) {
  clearTimeout(S.bannerTimer)
  ui.bannerNight.textContent = `NOCHE ${night}`
  ui.banner.classList.remove('hidden')
  ui.banner.style.animation = 'none'
  void ui.banner.offsetWidth
  ui.banner.style.animation = ''
  S.bannerTimer = setTimeout(() => ui.banner.classList.add('hidden'), 3500)
}

function showScreen(el) {
  for (const s of [ui.menu, ui.howto, ui.credits, ui.pause, ui.death, ui.win]) {
    if (s && s !== el) s.classList.add('hidden')
  }
  if (el) el.classList.remove('hidden')
  document.body.classList.add('screen-open')
}

function hideScreens() {
  for (const s of [ui.menu, ui.howto, ui.credits, ui.pause, ui.death, ui.win]) {
    if (s) s.classList.add('hidden')
  }
  document.body.classList.remove('screen-open')
}

function showTutorial() {
  if (S.tutorialShown) return
  S.tutorialShown = true
  document.body.classList.add('tutorial-open')
  ui.tutorial.classList.remove('hidden')
  clearTimeout(S.tutorialTimer)
  S.tutorialTimer = setTimeout(() => {
    ui.tutorial.classList.add('hidden')
    document.body.classList.remove('tutorial-open')
  }, 15000)
}

function hideTutorial() {
  clearTimeout(S.tutorialTimer)
  document.body.classList.remove('tutorial-open')
  ui.tutorial.classList.add('hidden')
}

function flashScreen(kind = 'red', long = false) {
  clearTimeout(S.flashTimer)
  ui.flash.className = kind + (long ? ' active-long' : ' active')
  void ui.flash.offsetWidth
  S.flashTimer = setTimeout(() => { ui.flash.className = '' }, long ? 1600 : 500)
}

/* ------------------------------------------------------------------ */
/*  Scene helpers                                                      */
/* ------------------------------------------------------------------ */

function setModeVisibility() {
  const inCam = S.mode === 'camera'
  world.office.visible = !inCam
  world.rooms.forEach((r, i) => {
    r.group.visible = inCam ? (i === S.cameraRoom) : (i === 5)
  })
}

function resetCharacter(c) {
  c.active = false
  c.state = 'room'
  c.roomIndex = 0
  c.anim = 'idle'
  c.twerk = 0
  c.wasTwerk = false
  c.twerkCooldown = 0
  c.stunnedUntil = 0
  c.retreatAt = 0
  c.retreatSpot = null
  c.attackTimer = 0
  c.hitFlash = 0
  c.root.scale.setScalar(1)
  c.root.position.set(0, 0, 0)
  c.root.rotation.set(0, 0, 0)
  c.root.visible = false
  if (c.parts.jaw) c.parts.jaw.rotation.x = 0
  resetCharacterMaterials(c)
  if (c.parts.notes) c.parts.notes.forEach(n => { n.visible = false })
}

function placeRoomCharacter(c) {
  const roomIndex = clamp(c.roomIndex ?? 0, 0, ROOM_DEFS.length - 1)
  const def = ROOM_DEFS[roomIndex]
  const spot = def.spots[c.slot % def.spots.length]
  const offset = def.offset
  c.root.position.set(offset[0] + spot[0], 0, offset[2] + spot[2])
  const cam = def.camera
  const yaw = Math.atan2(cam[0] - spot[0], cam[2] - spot[2])
  c.root.rotation.set(0, yaw, 0)
  c.root.scale.setScalar(1)
  return yaw
}

function syncCharacters() {
  const mode = S.mode
  for (const c of chars) {
    if (mode === 'playing' && c.state === 'stunned' && c.retreatAt) {
      const spot = c.retreatSpot || S.attackSpot || OFFICE_SPOTS.front
      c.root.position.set(spot.pos[0], 0, spot.pos[2])
      c.root.rotation.set(0, spot.yaw, 0)
      c.root.scale.setScalar(1)
      c.root.visible = true
      continue
    }
    if (c === franco) {
      c.root.visible = (mode === 'franco') || (mode === 'jumpscare' && S.jumpscareChar === franco)
      continue
    }
    if (!c.active) {
      c.root.visible = false
      continue
    }
    if (mode === 'menu' || mode === 'dead' || mode === 'won' || mode === 'franco') {
      c.root.visible = false
      continue
    }
    if (mode === 'jumpscare') {
      c.root.visible = (c === S.jumpscareChar)
      continue
    }
    if (c.state === 'attacking' && c === S.attacker) {
      const spot = S.attackSpot
      if (spot) {
        c.root.position.set(spot.pos[0], 0, spot.pos[2])
        c.root.rotation.set(0, spot.yaw, 0)
        c.root.scale.setScalar(1)
      }
      c.root.visible = (mode === 'playing')
    } else if (mode === 'camera' && c.roomIndex === S.cameraRoom) {
      placeRoomCharacter(c)
      c.root.visible = true
    } else {
      c.root.visible = false
    }
  }
}

function updateThreatVisuals() {
  if (S.mode === 'jumpscare') return
  const c = S.attacker
  if (!c || S.mode !== 'playing') {
    ui.threatArrow.classList.add('hidden')
    ui.crosshair.classList.remove('aiming')
    document.body.classList.remove('threat')
    threatLight.intensity = 0
    return
  }
  const chest = new THREE.Vector3(0, 1.3, 0)
  c.root.updateMatrixWorld(true)
  chest.applyMatrix4(c.root.matrixWorld)
  const forward = new THREE.Vector3()
  camera.getWorldDirection(forward)
  const dir = chest.clone().sub(camera.position).normalize()
  const dot = dir.dot(forward)
  const aimed = dot > AIM_THRESHOLD
  ui.crosshair.classList.toggle('aiming', aimed)
  document.body.classList.add('threat')
  if (!aimed) {
    ui.threatArrow.classList.remove('hidden')
    ui.threatArrowIcon.textContent = S.attackSpot?.arrow || '!'
    ui.threatArrowLabel.textContent = S.attackSpot?.label || 'CERCA'
  } else {
    ui.threatArrow.classList.add('hidden')
  }
  threatLight.intensity = 8 + Math.sin(S.simTime * 14) * 2
  threatLight.position.set(chest.x, chest.y + 0.35, chest.z)
}

function aimDot(c) {
  if (!c) return -1
  c.root.updateMatrixWorld(true)
  const chest = new THREE.Vector3(0, 1.32, 0).applyMatrix4(c.root.matrixWorld)
  const forward = new THREE.Vector3()
  camera.getWorldDirection(forward)
  return chest.sub(camera.position).normalize().dot(forward)
}

/* ------------------------------------------------------------------ */
/*  Camera positioning                                                 */
/* ------------------------------------------------------------------ */

const tmpTarget = new THREE.Vector3()
const tmpPos = new THREE.Vector3()
const tmpRight = new THREE.Vector3()
const tmpUp = new THREE.Vector3(0, 1, 0)

function positionCamera() {
  const t = S.worldTime
  const shake = S.shake
  const sx = (Math.random() - 0.5) * shake * 0.018
  const sy = (Math.random() - 0.5) * shake * 0.018
  const sr = (Math.random() - 0.5) * shake * 0.012

  if (S.mode === 'menu') {
    camera.fov = 68
    camera.updateProjectionMatrix()
    const sw = Math.sin(S.menuTime * 0.12)
    camera.position.set(sw * 0.32, 1.68 + Math.sin(S.menuTime * 0.19) * 0.018, 4.28)
    tmpTarget.set(sw * 1.1, 1.5 + Math.sin(S.menuTime * 0.17) * 0.06, -3.4 + Math.cos(S.menuTime * 0.09) * 1.0)
    camera.lookAt(tmpTarget)
    return
  }

  if (S.mode === 'camera') {
    const def = ROOM_DEFS[S.cameraRoom]
    if (!def) return
    const offset = def.offset
    camera.fov = def.fov
    camera.updateProjectionMatrix()
    tmpPos.set(def.camera[0] + offset[0], def.camera[1] + offset[1], def.camera[2] + offset[2])
    tmpTarget.set(def.target[0] + offset[0], def.target[1] + offset[1], def.target[2] + offset[2])
    tmpRight.copy(tmpTarget).sub(tmpPos).normalize().cross(tmpUp).normalize()
    const panX = S.camPanX + Math.sin(t * 0.22) * 0.008
    const panY = S.camPanY + Math.sin(t * 0.31) * 0.004
    tmpTarget.addScaledVector(tmpRight, panX * 4.5)
    tmpTarget.y += panY * 3
    camera.position.set(tmpPos.x + sx * 2, tmpPos.y + sy * 2, tmpPos.z)
    camera.lookAt(tmpTarget)
    camera.rotation.z = sr
    return
  }

  if (S.mode === 'franco') {
    camera.fov = 62
    camera.updateProjectionMatrix()
    const push = Math.min(1, S.francoT / 6)
    camera.position.set(0 + sx, 1.62 + sy, 4.36 - push * 0.25)
    tmpTarget.set(0, 1.9 - push * 0.14, -2.6 + push * 1.2)
    camera.lookAt(tmpTarget)
    camera.rotation.z = sr
    return
  }

  if (S.mode === 'jumpscare') {
    camera.fov = 67
    camera.updateProjectionMatrix()
    camera.position.set(0 + sx * 2, 1.62 + sy * 2, 4.4)
    camera.lookAt(0, 1.72, 3.08)
    camera.rotation.z = sr * 2
    return
  }

  if (S.mode === 'dead' || S.mode === 'won') {
    camera.fov = 68
    camera.updateProjectionMatrix()
    camera.position.set(0, 1.62, 4.4)
    camera.lookAt(0, 1.5, -2)
    return
  }

  // playing
  camera.fov = 70
  camera.updateProjectionMatrix()
  const bob = Math.sin(S.simTime * 1.3) * 0.006
  camera.position.set(sx, 1.62 + bob + sy, 4.4)
  camera.rotation.set(S.pitch + sx * 0.5, S.yaw + sy * 0.5, sr, 'YXZ')
}

/* ------------------------------------------------------------------ */
/*  Game flow                                                          */
/* ------------------------------------------------------------------ */

function clearTimers() {
  clearTimeout(S.subtitleTimer)
  clearTimeout(S.camToastTimer)
  clearTimeout(S.bannerTimer)
  ui.subtitle.classList.remove('visible')
  ui.camToast.classList.remove('visible')
}

function resetMatch(night) {
  clearTimers()
  S.night = night
  S.mode = 'playing'
  S.paused = false
  S.elapsed = 0
  S.hour = 0
  S.yaw = 0
  S.pitch = -0.02
  S.ammo = S.magSize
  S.reserve = 18
  S.reloading = false
  S.reloadT = 0
  S.shots = 0
  S.hits = 0
  S.perreos = 0
  S.cameraRoom = -1
  S.camPanX = 0
  S.camPanY = 0
  S.attacker = null
  S.attackSpot = null
  S.attackTimer = 0
  S.shake = 0
  S.gunRecoil = 0
  S.muzzleT = 0
  S.francoT = 0
  S.francoTriggered = false
  S.francoLineShown = false
  S.jumpscareT = 0
  S.jumpscareChar = null
  S.lastDeathChar = null
  S.twerkCheckT = 0
  S.lastTwerkAt = -99
  S.warnedLate = false
  S.francoCheckT = 0
  S.ambienceT = 9
  S.simTime = 0
  S.duration = DURATION
  for (const c of chars) resetCharacter(c)
  const active = ACTIVE_BY_NIGHT[night] || ACTIVE_BY_NIGHT[1]
  for (const type of active) {
    const c = byType[type]
    if (!c) continue
    c.active = true
    c.state = 'room'
    c.roomIndex = 0
    c.anim = 'idle'
    c.nextMove = 5 + Math.random() * 5
  }
  threatLight.intensity = 0
  francoLight.intensity = 0
  scareLight.intensity = 0
  document.body.classList.remove('franco', 'threat', 'jumpscare')
  document.body.classList.add('playing')
  ui.hud.classList.remove('hidden')
  ui.cameraUI.classList.add('hidden')
  ui.tutorial.classList.add('hidden')
  document.body.classList.remove('tutorial-open')
  weapon.gun.visible = true
  const wb = weaponBasePose()
  weapon.gun.position.set(wb.x, wb.y, wb.z)
  weapon.gun.rotation.set(-0.02, -0.08, 0.015)
  weapon.gun.scale.setScalar(wb.scale)
  weapon.flashSprite.visible = false
  weapon.muzzle.intensity = 0
  hideScreens()
  setModeVisibility()
  syncCharacters()
  updateHud()
  updateCameraUI()
  positionCamera()
  if (!isTouch) lockPointer()
  setTimeout(() => {
    if (S.mode === 'playing') {
      if (night === 1) showTutorial()
      else {
        const msg = night === 2 ? 'BRUNO SE HA DESPERTADO. LAS CÁMARAS AYUDAN.'
          : night === 3 ? 'CHISPITA TIENE HAMBRE. NO TE DEJES ENGAÑAR.'
          : night === 4 ? 'ESTÁN MÁS RÁPIDOS. NO MALGASTES BALAS.'
          : 'ÚLTIMA NOCHE. SI OYES ALGO DETRÁS DE TI, NO TE GIRES.'
        showSubtitle(msg, 5)
      }
    }
  }, 700)
}

function startNight(night) {
  ensureAudio()
  const n = clamp(Number(night) || 1, 1, 5)
  if (n > S.unlocked) return
  S.selectedNight = n
  resetMatch(n)
  showBanner(n)
  audio.musicBox()
  audioGame.resume()
  positionCamera()
}

function goMenu() {
  clearTimers()
  hideTutorial()
  S.mode = 'menu'
  S.paused = false
  S.attacker = null
  S.attackSpot = null
  S.attackTimer = 0
  S.cameraRoom = -1
  S.francoT = 0
  S.jumpscareChar = null
  for (const c of chars) {
    resetCharacter(c)
    c.root.visible = false
  }
  threatLight.intensity = 0
  francoLight.intensity = 0
  scareLight.intensity = 0
  document.body.classList.remove('playing', 'camera-open', 'franco', 'threat', 'jumpscare')
  ui.hud.classList.add('hidden')
  ui.cameraUI.classList.add('hidden')
  ui.tutorial.classList.add('hidden')
  weapon.gun.visible = false
  audio.stopStatic()
  audio.stopTwerk()
  audio.stopFrancoAmbience()
  exitPointerLock()
  if (S.selectedNight < S.unlocked) S.selectedNight = S.unlocked
  setModeVisibility()
  renderNights()
  showScreen(ui.menu)
  positionCamera()
}

function winNight() {
  if (S.mode === 'won') return
  S.mode = 'won'
  S.paused = false
  S.attacker = null
  S.attackSpot = null
  threatLight.intensity = 0
  scareLight.intensity = 0
  clearTimers()
  hideTutorial()
  exitPointerLock()
  audio.stopStatic()
  audio.stopTwerk()
  audio.stopFrancoAmbience()
  audio.chime()
  document.body.classList.remove('playing', 'camera-open', 'franco', 'threat', 'jumpscare')
  ui.hud.classList.add('hidden')
  ui.cameraUI.classList.add('hidden')
  weapon.gun.visible = false
  S.unlocked = Math.max(S.unlocked, Math.min(5, S.night + 1))
  persist()
  renderNights()

  const final = S.night >= 5
  ui.winKicker.textContent = final ? 'HAS COMPLETADO EL TURNO' : 'TURNO COMPLETADO'
  ui.winTitle.textContent = final ? 'SOBREVIVISTE A LAS CINCO NOCHES' : `SOBREVIVISTE A LA NOCHE ${S.night}`
  ui.winText.textContent = final
    ? 'La puerta principal se abre. El sol entra por las rendijas. Alfredo te despide con la mano desde el escenario. Detrás de él, una silueta bajita con pico te sigue con la mirada. Franco sigue esperando.'
    : S.night === 1
      ? 'El sol entra por las rendijas. Alfredo vuelve a sonreír. Mañana habrá más invitados.'
      : 'Otra noche superada. La pizzería huele a grasa, a polvo y a algo que no debería estar despierto.'
  ui.winStats.innerHTML = `
    <div class="stat"><span class="stat-value">${S.night}</span><span class="stat-label">NOCHE</span></div>
    <div class="stat"><span class="stat-value">${S.perreos}</span><span class="stat-label">PERREOS VISTOS</span></div>
    <div class="stat"><span class="stat-value">${S.hits}/${S.shots}</span><span class="stat-label">DISPAROS ACERTADOS</span></div>
  `
  ui.winTiny.textContent = `Noche ${S.night} · 5 Noches con tu Tío Alfredo`
  ui.btnNextNight.textContent = final ? 'VOLVER AL MENÚ' : `SIGUIENTE NOCHE (${S.night + 1})`
  showScreen(ui.win)
  for (const c of chars) c.root.visible = false
  positionCamera()
}

function startJumpscare(c, isFranco = false) {
  if (S.mode === 'jumpscare') return
  S.mode = 'jumpscare'
  S.paused = false
  S.jumpscareT = 0
  S.jumpscareChar = c
  S.lastDeathChar = c
  S.attacker = null
  S.attackSpot = null
  threatLight.intensity = 0
  clearTimers()
  hideTutorial()
  exitPointerLock()
  audio.stopStatic()
  audio.stopTwerk()
  audio.stopFrancoAmbience()
  ui.hud.classList.add('hidden')
  ui.cameraUI.classList.add('hidden')
  weapon.gun.visible = false
  document.body.classList.remove('playing', 'camera-open', 'threat')
  document.body.classList.add('jumpscare')
  if (isFranco) document.body.classList.add('franco')
  else document.body.classList.remove('franco')

  // place face right in front of the camera
  const scale = isFranco ? 1.72 : 1.58
  c.root.visible = true
  c.root.position.set(0, 0, 3.08)
  c.root.rotation.set(0, 0, 0)
  c.root.scale.setScalar(scale)
  c.root.updateMatrixWorld(true)
  const headWorld = new THREE.Vector3()
  c.parts.head.getWorldPosition(headWorld)
  c.root.position.y = 1.62 - headWorld.y
  c.root.position.z = isFranco ? 3.18 : 3.08
  c.anim = 'jumpscare'
  c.state = 'dead'
  if (c.parts.jaw) c.parts.jaw.rotation.x = 0.8
  S.shake = 1.25
  audio.jumpscare()
  flashScreen('red', true)
  scareLight.position.set(0, 2.15, 3.98)
  scareLight.color.setHex(isFranco ? 0xffb49c : 0xffd2a8)
  scareLight.intensity = isFranco ? 8 : 9
  threatLight.color.setHex(0xff2a12)
  threatLight.position.set(0, 1.05, 3.78)
  threatLight.intensity = isFranco ? 6 : 5
  for (const other of chars) {
    if (other !== c) other.root.visible = false
  }
  setModeVisibility()
  positionCamera()
}

function finishDeath() {
  const c = S.lastDeathChar || alfredo
  S.mode = 'dead'
  S.paused = false
  scareLight.intensity = 0
  threatLight.intensity = 0
  francoLight.intensity = 0
  const info = CHAR_DEATH[c.type] || CHAR_DEATH.alfredo
  ui.deathTitle.textContent = info.title
  ui.deathText.textContent = info.text
  ui.deathStats.innerHTML = `
    <div class="stat"><span class="stat-value">${S.night}</span><span class="stat-label">NOCHE</span></div>
    <div class="stat"><span class="stat-value">${S.perreos}</span><span class="stat-label">PERREOS VISTOS</span></div>
    <div class="stat"><span class="stat-value">${S.hits}/${S.shots}</span><span class="stat-label">DISPAROS</span></div>
  `
  ui.deathTiny.textContent = `Noche ${S.night} · 5 Noches con tu Tío Alfredo`
  document.body.classList.remove('franco', 'threat', 'playing', 'camera-open', 'jumpscare')
  if (c.type === 'franco') {
    ui.deathText.classList.add('franco-death')
  } else {
    ui.deathText.classList.remove('franco-death')
  }
  for (const ch of chars) ch.root.visible = false
  persist()
  showScreen(ui.death)
}

/* ------------------------------------------------------------------ */
/*  Cameras                                                            */
/* ------------------------------------------------------------------ */

function openCamera(room = 0) {
  if (S.mode !== 'playing' || S.paused) return
  if (S.attacker) {
    audio.warning()
    flashScreen('red')
    showSubtitle('NO PUEDES VIGILAR CON UN ANIMATRÓNICO EN LA OFICINA', 3, 'warn')
    return
  }
  if (S.cameraRoom < 0) S.cameraRoom = room
  ensureAudio()
  S.mode = 'camera'
  S.cameraRoom = clamp(room, 0, ROOM_DEFS.length - 1)
  S.camPanX = 0
  S.camPanY = 0
  S.dragging = false
  S.twerkCheckT = 0
  exitPointerLock()
  audio.ui('camera')
  audio.startStatic()
  document.body.classList.add('camera-open')
  document.body.classList.remove('threat')
  ui.hud.classList.add('hidden')
  ui.cameraUI.classList.remove('hidden')
  ui.camToast.classList.remove('visible')
  ui.lockPrompt.classList.add('hidden')
  weapon.gun.visible = false
  setModeVisibility()
  updateCameraUI()
  positionCamera()
  scheduleTwerkCheck(0.75, 0.30)
}

function closeCamera(silent = false) {
  if (S.mode !== 'camera') return
  S.mode = 'playing'
  S.dragging = false
  document.body.classList.remove('camera-open')
  ui.cameraUI.classList.add('hidden')
  ui.hud.classList.remove('hidden')
  ui.camToast.classList.remove('visible')
  ui.lockPrompt.classList.add('hidden')
  weapon.gun.visible = true
  audio.stopStatic()
  audio.stopTwerk()
  setModeVisibility()
  positionCamera()
  if (!isTouch) lockPointer()
  if (!silent) maybeFranco('camera')
}

function switchCamera(room) {
  if (S.mode !== 'camera') return
  const r = clamp(room, 0, ROOM_DEFS.length - 1)
  if (r === S.cameraRoom) return
  S.cameraRoom = r
  S.camPanX = 0
  S.camPanY = 0
  S.twerkCheckT = 0
  audio.staticBurst(0.13)
  ui.camToast.classList.remove('visible')
  updateCameraUI()
  setModeVisibility()
  positionCamera()
  scheduleTwerkCheck(0.6, 0.26)
}

function scheduleTwerkCheck(delay, chance) {
  setTimeout(() => {
    if (S.mode !== 'camera' || S.paused) return
    if (S.simTime - S.lastTwerkAt < 11) return
    if (S.attacker) return
    if (Math.random() > chance) return
    tryTwerk()
  }, delay * 1000)
}

function tryTwerk() {
  if (S.mode !== 'camera') return
  const candidates = chars.filter(c =>
    c.active && c !== franco && c.state === 'room' && c.roomIndex === S.cameraRoom && c.twerk <= 0
  )
  if (!candidates.length) return
  const c = candidates[Math.floor(Math.random() * candidates.length)]
  c.twerk = 7.5
  S.lastTwerkAt = S.simTime
  S.perreos++
  S.perreosTotal++
  persist()
  audio.startTwerk()
  camToast(`${c.name} SE PUSO A PERREAR. ESTÁ DISTRAÍDO. ♪`, 'perreo', 5)
  updateHud()
}

/* ------------------------------------------------------------------ */
/*  Shooting                                                           */
/* ------------------------------------------------------------------ */

function shoot() {
  if (S.mode !== 'playing' || S.paused) return
  if (S.reloading) return
  if (S.ammo <= 0) {
    audio.dryFire()
    showSubtitle('SIN BALAS — PULSA R PARA RECARGAR', 2.2, 'warn')
    return
  }
  S.ammo--
  S.shots++
  S.gunRecoil = 1
  S.muzzleT = 0.075
  S.shake = Math.max(S.shake, 0.34)
  weapon.flashSprite.visible = true
  weapon.muzzle.intensity = 9
  audio.gunshot()
  updateHud()

  const target = S.attacker
  if (target && target.state === 'attacking' && aimDot(target) > AIM_THRESHOLD) {
    hitAnimatronic(target)
  } else if (S.ammo === 0) {
    showSubtitle('CARGADOR VACÍO — RECARGA CON R', 2.2, 'warn')
  } else if (target) {
    showSubtitle('FALLASTE. APUNTA AL CENTRO DEL ANIMATRÓNICO.', 2.2, 'warn')
  }
}

function hitAnimatronic(c) {
  S.hits++
  c.retreatSpot = S.attackSpot
  S.attacker = null
  S.attackSpot = null
  S.attackTimer = 0
  S.shake = 0.62
  c.state = 'stunned'
  c.anim = 'stunned'
  c.stunnedUntil = S.simTime + 23
  c.retreatAt = S.simTime + 0.62
  c.twerk = 0
  flashCharacter(c, 0xff2a18, 1.6, 0.28)
  audio.metalHit()
  audio.roar(c.voice || 100)
  document.body.classList.remove('threat')
  threatLight.intensity = 0
  updateThreatVisuals()
  showSubtitle(`¡LE DISTE A ${c.name}! SE RETIRÓ.`, 2.6)
  if (S.ammo === 0) {
    setTimeout(() => {
      if (S.mode === 'playing') showSubtitle('SIN BALAS — PULSA R', 2.4, 'warn')
    }, 1200)
  }
}

function reload() {
  if (S.mode !== 'playing' || S.paused || S.reloading) return
  if (S.ammo >= S.magSize || S.reserve <= 0) {
    if (S.reserve <= 0 && S.ammo < S.magSize) showSubtitle('NO QUEDAN BALAS DE RESERVA', 2.2, 'warn')
    return
  }
  S.reloading = true
  S.reloadT = S.reloadTotal
  audio.reload()
  showSubtitle('RECARGANDO...', 1.4)
}

function finishReload() {
  const needed = S.magSize - S.ammo
  const take = Math.min(needed, S.reserve)
  S.ammo += take
  S.reserve -= take
  S.reloading = false
  S.reloadT = 0
  updateHud()
}

/* ------------------------------------------------------------------ */
/*  AI                                                                 */
/* ------------------------------------------------------------------ */

function advanceCharacter(c) {
  const path = PATHS[c.type] || PATHS.alfredo
  if (!c.active) return
  if (c.roomIndex >= path.length - 1) {
    beginAttack(c)
    return
  }
  c.roomIndex++
  c.nextMove = S.simTime + (DIFF[S.night]?.interval || 4) * (0.7 + Math.random() * 0.7)
  if (c.roomIndex === path.length - 1) {
    audio.step()
  }
}

function beginAttack(c) {
  if (S.attacker || S.mode !== 'playing' && S.mode !== 'camera') return
  const keys = ['front', 'left', 'right', 'front', 'front']
  let key = keys[Math.floor(Math.random() * keys.length)]
  if (key === S.lastAttackSpot) key = keys[Math.floor(Math.random() * keys.length)]
  S.lastAttackSpot = key
  const spot = OFFICE_SPOTS[key]
  S.attacker = c
  S.attackSpot = spot
  S.attackTimer = DIFF[S.night]?.attack || 10
  c.state = 'attacking'
  c.anim = 'attack'
  setCharacterEyes(c, 0xff2a18, 2.6)
  c.root.visible = true
  c.root.scale.setScalar(1)
  c.root.position.set(spot.pos[0], 0, spot.pos[2])
  c.root.rotation.set(0, spot.yaw, 0)
  audio.roar(c.voice || 100)
  audio.warning()
  S.shake = Math.max(S.shake, 0.36)
  flashScreen('red')
  showSubtitle(`¡${c.name} ESTÁ EN LA OFICINA! ${spot.arrow} ${spot.label}`, 4.2, 'warn')
  if (S.mode === 'camera') {
    camToast(`¡${c.name} HA ENTRADO EN TU OFICINA! CIERRA LAS CÁMARAS.`, 'warn', 6)
    audio.warning()
  }
}

function updateAI(dt) {
  const diff = DIFF[S.night] || DIFF[1]
  const t = S.simTime
  for (const c of chars) {
    if (!c.active || c === franco) continue
    if (c.state === 'room') {
      if (c.twerk > 0) continue
      if (t >= c.nextMove) {
        const aggression = c.type === 'alfredo' ? 1 : c.type === 'bruno' ? 1.12 : 1.06
        c.nextMove = t + diff.interval * (0.72 + Math.random() * 0.7) / aggression
        if (!S.attacker && Math.random() < diff.chance * aggression) {
          advanceCharacter(c)
        }
      }
    } else if (c.state === 'stunned') {
      if (c.retreatAt && t >= c.retreatAt) {
        c.retreatAt = 0
        c.retreatSpot = null
        c.roomIndex = (PATHS[c.type] || PATHS.alfredo)[1]
        c.root.position.set(0, 0, 0)
        c.root.visible = false
      }
      if (t >= c.stunnedUntil) {
        c.state = 'room'
        c.anim = 'idle'
        c.nextMove = t + 2.2
      }
    }
  }
}

function updateAttack(dt) {
  if (!S.attacker) return
  S.attackTimer -= dt
  if (S.attackTimer <= 0) {
    startJumpscare(S.attacker, false)
    return
  }
  if (S.mode === 'camera' && S.attackTimer < 4 && !S.warnedLate) {
    S.warnedLate = true
    camToast('ESTÁ A PUNTO DE ATACARTE. CIERRA LAS CÁMARAS.', 'warn', 3)
    audio.warning()
  }
  if (S.attackTimer > 4) S.warnedLate = false
}

/* ------------------------------------------------------------------ */
/*  Franco                                                             */
/* ------------------------------------------------------------------ */

function maybeFranco(source) {
  if (S.francoTriggered || S.mode === 'franco' || S.mode === 'jumpscare' || S.mode === 'dead' || S.mode === 'won') return
  if (S.attacker) return
  const diff = DIFF[S.night] || DIFF[1]
  let chance = diff.franco
  if (source === 'camera') chance *= 1.25
  else chance *= 0.4
  if (S.elapsed > S.duration * 0.55) chance *= 1.35
  if (S.hour >= 4) chance *= 1.2
  if (Math.random() < chance) triggerFranco()
}

function triggerFranco() {
  if (S.mode === 'franco' || S.mode === 'jumpscare' || S.mode === 'dead' || S.mode === 'won') return
  if (S.mode === 'camera') closeCamera(true)
  S.francoTriggered = true
  S.mode = 'franco'
  S.paused = false
  S.francoT = 0
  S.francoLineShown = false
  S.attacker = null
  S.attackSpot = null
  S.attackTimer = 0
  S.yaw = 0
  S.pitch = 0
  clearTimers()
  hideTutorial()
  exitPointerLock()
  audio.stopStatic()
  audio.stopTwerk()
  audio.francoAmbience()
  document.body.classList.add('franco')
  document.body.classList.remove('camera-open', 'threat')
  ui.cameraUI.classList.add('hidden')
  ui.hud.classList.remove('hidden')
  weapon.gun.visible = false
  threatLight.intensity = 0
  francoLight.intensity = 4
  franco.root.visible = true
  franco.root.scale.setScalar(1)
  franco.root.position.set(0, 0, -2.7)
  franco.root.rotation.set(0, 0, 0)
  franco.anim = 'stare'
  franco.state = 'franco'
  setCharacterEyes(franco, 0xff2a18, 2.4)
  for (const c of chars) {
    if (c !== franco) c.root.visible = false
  }
  setModeVisibility()
  showSubtitle('...la puerta se cerró sola.', 3.5, 'warn')
  positionCamera()
}

function updateFranco(dt) {
  S.francoT += dt
  const t = S.francoT
  const progress = clamp(t / 5.4, 0, 1)
  franco.root.position.z = -2.7 + Math.pow(progress, 1.7) * 5.1
  franco.root.position.y = Math.sin(t * 2.1) * 0.008
  franco.root.rotation.z = Math.sin(t * 0.6) * 0.01
  francoLight.position.set(0, 1.6, franco.root.position.z - 0.9)
  francoLight.intensity = 4 + Math.sin(t * 9) * 1.2
  if (t > 3.4 && !S.francoLineShown) {
    S.francoLineShown = true
    showSubtitle('No hay nada que disparar.', 2.2, 'warn')
  }
  if (t > 5.4) {
    startJumpscare(franco, true)
  }
}

/* ------------------------------------------------------------------ */
/*  Pause / pointer                                                     */
/* ------------------------------------------------------------------ */

function onLockFailure() {
  if (S.lockFailed) return
  S.lockFailed = true
  S.pointerLocked = false
  ui.lockPrompt.classList.add('hidden')
  document.body.style.cursor = 'default'
  if (S.mode === 'playing') {
    showSubtitle('RATÓN LIBRE: ARRASTRA PARA MIRAR · CLIC PARA DISPARAR', 5, 'warn')
  }
}

function requestLock() {
  if (isTouch || S.lockFailed || !canvas.requestPointerLock) return
  try {
    const maybe = canvas.requestPointerLock()
    if (maybe && maybe.catch) maybe.catch(onLockFailure)
  } catch {
    onLockFailure()
  }
}

function lockPointer() { requestLock() }

function exitPointerLock() {
  if (document.pointerLockElement) {
    try { document.exitPointerLock() } catch {}
  }
}

function togglePause(force) {
  if (!['playing', 'camera'].includes(S.mode)) return
  const next = force === undefined ? !S.paused : Boolean(force)
  if (next === S.paused) return
  S.paused = next
  if (S.paused) {
    showScreen(ui.pause)
    exitPointerLock()
    ui.lockPrompt.classList.add('hidden')
    audio.stopTwerk()
    audio.stopStatic()
    if (S.mode === 'camera') ui.cameraUI.classList.add('hidden')
  } else {
    hideScreens()
    ui.lockPrompt.classList.add('hidden')
    if (S.mode === 'playing') {
      lockPointer()
      setTimeout(updateHud, 50)
    } else if (S.mode === 'camera') {
      ui.cameraUI.classList.remove('hidden')
      ui.hud.classList.add('hidden')
      audio.startStatic()
      positionCamera()
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Main update                                                        */
/* ------------------------------------------------------------------ */

function updateNightClock(dt) {
  S.elapsed = Math.min(S.duration, S.elapsed + dt)
  const nh = Math.min(5, Math.floor(S.elapsed / S.duration * 6))
  if (nh !== S.hour) {
    S.hour = nh
    audio.tone(392, 0.75, { type: 'sine', gain: 0.035, release: 1.1 })
    audio.tone(261.6, 0.9, { type: 'triangle', gain: 0.02, release: 1.2 })
    if (S.mode === 'camera') camToast(`${formatHour(nh)} — LA NOCHE AVANZA`, '', 2.2)
    else showSubtitle(`${formatHour(nh)}. La noche avanza.`, 1.8)
  }
  if (S.elapsed >= S.duration) {
    winNight()
  }
}

function updateTwerks() {
  let any = false
  for (const c of chars) {
    if (c.twerk > 0) {
      any = true
      c.wasTwerk = true
    } else if (c.wasTwerk) {
      c.wasTwerk = false
      c.nextMove = S.simTime + 3.5
    }
  }
  if (S.mode === 'camera' && any) audio.startTwerk()
  else audio.stopTwerk()
}

function updateGame(dt) {
  if (S.paused) {
    positionCamera()
    return
  }

  if (S.mode === 'menu') {
    S.menuTime += dt
    world.update(dt, S.worldTime, { menu: true, night: 1, hour: 0 })
    positionCamera()
    return
  }

  if (S.mode === 'dead' || S.mode === 'won') {
    world.update(dt, S.worldTime, { night: S.night, hour: S.hour })
    positionCamera()
    return
  }

  if (S.mode === 'jumpscare') {
    S.jumpscareT += dt
    S.simTime += dt
    for (const c of chars) updateCharacter(c, dt, S.simTime)
    world.update(dt, S.worldTime, { night: S.night, hour: S.hour })
    if (S.jumpscareT > 1.65) finishDeath()
    positionCamera()
    return
  }

  if (S.mode === 'franco') {
    S.simTime += dt
    updateFranco(dt)
    for (const c of chars) updateCharacter(c, dt, S.simTime)
    world.update(dt, S.worldTime, { night: S.night, hour: S.hour, franco: true })
    positionCamera()
    return
  }

  if (S.mode !== 'playing' && S.mode !== 'camera') return

  S.simTime += dt
  S.shake = Math.max(0, S.shake - dt * 1.8)
  if (S.gunRecoil > 0) S.gunRecoil = Math.max(0, S.gunRecoil - dt * 6.5)
  if (S.muzzleT > 0) {
    S.muzzleT -= dt
    if (S.muzzleT <= 0) {
      weapon.flashSprite.visible = false
      weapon.muzzle.intensity = 0
    }
  }
  if (S.reloading) {
    S.reloadT -= dt
    if (S.reloadT <= 0) finishReload()
  }

  updateNightClock(dt)
  if (S.mode === 'won') return
  updateAI(dt)
  updateAttack(dt)
  updateTwerks()

  // camera twerk chance over time
  if (S.mode === 'camera') {
    S.twerkCheckT += dt
    if (S.twerkCheckT > 9) {
      S.twerkCheckT = 0
      if (!S.attacker && S.simTime - S.lastTwerkAt > 16 && Math.random() < 0.16) tryTwerk()
    }
  }

  // rare Franco office check
  S.francoCheckT += dt
  if (S.francoCheckT > 8) {
    S.francoCheckT = 0
    if (S.mode === 'playing' && S.hour >= 2) maybeFranco('office')
  }

  // ambient creaks
  S.ambienceT -= dt
  if (S.ambienceT <= 0) {
    S.ambienceT = 13 + Math.random() * 12
    if (S.mode === 'playing') {
      if (Math.random() < 0.4) audio.step()
      else audio.tone(70 + Math.random() * 30, 0.5, { type: 'triangle', gain: 0.012, slide: 45, release: 0.7 })
    }
  }

  for (const c of chars) updateCharacter(c, dt, S.simTime)
  syncCharacters()
  setModeVisibility()
  updateThreatVisuals()
  updateHud()
  updateCameraUI()
  positionCamera()
  world.update(dt, S.worldTime, { night: S.night, hour: S.hour, threat: !!S.attacker, franco: false })

  // gun animation
  const r = S.gunRecoil
  const wb = weaponBasePose()
  const reloadSwing = S.reloading ? Math.sin((1 - S.reloadT / S.reloadTotal) * Math.PI) : 0
  weapon.gun.scale.setScalar(wb.scale)
  weapon.gun.position.set(wb.x + r * 0.018, wb.y + Math.sin(S.simTime * 1.2) * 0.004 - reloadSwing * 0.14 + r * 0.035, wb.z + r * 0.09)
  weapon.gun.rotation.set(-0.02 + r * 0.32, -0.08 + r * 0.03, 0.015 + reloadSwing * 0.42 + r * 0.04)
}

/* ------------------------------------------------------------------ */
/*  Input                                                              */
/* ------------------------------------------------------------------ */

document.addEventListener('pointerlockchange', () => {
  S.pointerLocked = document.pointerLockElement === canvas
  if (S.pointerLocked) {
    S.hadLock = true
    S.lockFailed = false
    ui.lockPrompt.classList.add('hidden')
    document.body.style.cursor = 'none'
  } else {
    document.body.style.cursor = 'default'
    if (S.mode === 'playing' && !S.paused && !isTouch && S.hadLock && !S.lockFailed) {
      ui.lockPrompt.classList.remove('hidden')
    }
  }
})

document.addEventListener('pointerlockerror', onLockFailure)

document.addEventListener('mousemove', e => {
  if (S.mode === 'playing' && S.pointerLocked && !S.paused) {
    const sens = 0.0021 * S.sensitivity
    S.yaw = clamp(S.yaw - e.movementX * sens, -2.1, 2.1)
    S.pitch = clamp(S.pitch - e.movementY * sens, -0.68, 0.68)
  } else if (S.mode === 'camera' && S.dragging) {
    S.camPanX = clamp(S.camPanX + e.movementX * 0.00075, -0.3, 0.3)
    S.camPanY = clamp(S.camPanY - e.movementY * 0.00055, -0.16, 0.16)
  } else if (S.mode === 'playing' && S.dragging && !S.paused) {
    // fallback for browsers/iframes that refuse pointer lock
    const dx = e.movementX || (e.clientX - S.lastMouseX)
    const dy = e.movementY || (e.clientY - S.lastMouseY)
    const sens = 0.0021 * S.sensitivity
    S.yaw = clamp(S.yaw - dx * sens, -2.1, 2.1)
    S.pitch = clamp(S.pitch - dy * sens, -0.68, 0.68)
    S.dragMoved += Math.abs(dx) + Math.abs(dy)
    S.lastMouseX = e.clientX
    S.lastMouseY = e.clientY
  }
})

document.addEventListener('mouseup', e => {
  if (S.mode === 'playing' && S.dragging && !S.pointerLocked && !isTouch) {
    S.dragging = false
    if (S.dragMoved < 8 && e.button === 0) shoot()
    return
  }
  S.dragging = false
})

canvas.addEventListener('mousedown', e => {
  ensureAudio()
  if (S.mode === 'playing') {
    if (!isTouch && !S.pointerLocked && !S.lockFailed) {
      requestLock()
      return
    }
    if (!isTouch && !S.pointerLocked && S.lockFailed) {
      if (e.button === 0) {
        S.dragging = true
        S.dragMoved = 0
        S.lastMouseX = e.clientX
        S.lastMouseY = e.clientY
      }
      return
    }
    if (e.button === 0) shoot()
  } else if (S.mode === 'camera') {
    S.dragging = true
    S.lastMouseX = e.clientX
    S.lastMouseY = e.clientY
  }
})

// touch look / drag
let lookPointer = null
let lookX = 0
let lookY = 0
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return
  ensureAudio()
  if (S.mode === 'camera') {
    lookPointer = e.pointerId
    lookX = e.clientX
    lookY = e.clientY
    canvas.setPointerCapture(e.pointerId)
  } else if (S.mode === 'playing') {
    lookPointer = e.pointerId
    lookX = e.clientX
    lookY = e.clientY
    canvas.setPointerCapture(e.pointerId)
  }
})
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'touch' || e.pointerId !== lookPointer || S.paused) return
  const dx = e.clientX - lookX
  const dy = e.clientY - lookY
  lookX = e.clientX
  lookY = e.clientY
  if (S.mode === 'playing') {
    S.yaw = clamp(S.yaw - dx * 0.0042 * S.sensitivity, -2.1, 2.1)
    S.pitch = clamp(S.pitch - dy * 0.0042 * S.sensitivity, -0.68, 0.68)
  } else if (S.mode === 'camera') {
    S.camPanX = clamp(S.camPanX + dx * 0.0022, -0.3, 0.3)
    S.camPanY = clamp(S.camPanY - dy * 0.0016, -0.16, 0.16)
  }
})
canvas.addEventListener('pointerup', e => {
  if (e.pointerId === lookPointer) lookPointer = null
})

document.addEventListener('keydown', e => {
  ensureAudio()
  const key = e.key.toLowerCase()
  if (key === 'c' || e.key === 'Tab') {
    e.preventDefault()
    if (S.mode === 'playing' && !S.paused) openCamera(0)
    else if (S.mode === 'camera' && !S.paused) closeCamera()
    return
  }
  if (e.key === 'Escape') {
    if (S.mode === 'camera' && !S.paused) closeCamera()
    else if (S.paused) togglePause(false)
    return
  }
  if (key === 'p') {
    if (S.mode === 'playing' || S.mode === 'camera') togglePause()
    return
  }
  if (key === 'r') {
    if (S.mode === 'playing') reload()
    return
  }
  if (key === 'm') {
    toggleMute()
    return
  }
  if (key >= '1' && key <= '6' && S.mode === 'camera') {
    switchCamera(Number(key) - 1)
    return
  }
  if (e.key === 'Enter' && S.mode === 'menu' && !ui.menu.classList.contains('hidden')) {
    startNight(S.selectedNight)
  }
})

function toggleMute() {
  S.muted = !S.muted
  ensureAudio()
  audioGame.setMuted(S.muted)
  ui.btnMute.textContent = S.muted ? 'SONIDO: OFF' : 'SONIDO: ON'
  ui.btnMute.setAttribute('aria-pressed', String(S.muted))
  persist()
}

/* UI events */
ui.btnStart.addEventListener('click', () => {
  ensureAudio()
  startNight(S.selectedNight)
})
$('btn-howto').addEventListener('click', () => { ensureAudio(); audio.ui('click'); showScreen(ui.howto) })
$('btn-credits').addEventListener('click', () => { ensureAudio(); audio.ui('click'); showScreen(ui.credits) })
document.querySelectorAll('[data-close]').forEach(b => {
  b.addEventListener('click', () => {
    ensureAudio(); audio.ui('back')
    showScreen(ui.menu)
  })
})
ui.camClose.addEventListener('click', () => closeCamera())
$('tutorial-close').addEventListener('click', hideTutorial)
$('btn-resume').addEventListener('click', () => { ensureAudio(); togglePause(false) })
$('btn-restart').addEventListener('click', () => { ensureAudio(); startNight(S.night) })
$('btn-pause-menu').addEventListener('click', () => goMenu())
$('btn-fullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {})
  } else {
    document.exitFullscreen?.().catch(() => {})
  }
})
$('btn-retry').addEventListener('click', () => { ensureAudio(); startNight(S.night) })
$('btn-death-menu').addEventListener('click', () => goMenu())
ui.btnNextNight.addEventListener('click', () => {
  ensureAudio()
  if (S.night < 5) startNight(S.night + 1)
  else goMenu()
})
$('btn-win-menu').addEventListener('click', () => goMenu())

ui.volSlider.value = String(Math.round(S.volume * 100))
ui.sensSlider.value = String(Math.round(S.sensitivity * 100))
ui.volSlider.addEventListener('input', () => {
  S.volume = clamp(Number(ui.volSlider.value) / 100, 0, 1)
  ensureAudio()
  audioGame.setVolume(S.volume)
  persist()
})
ui.sensSlider.addEventListener('input', () => {
  S.sensitivity = clamp(Number(ui.sensSlider.value) / 100, 0.2, 2)
  persist()
})

ui.btnMute.textContent = S.muted ? 'SONIDO: OFF' : 'SONIDO: ON'
ui.btnMute.setAttribute('aria-pressed', String(S.muted))

// mobile buttons
for (const [id, fn] of [
  ['btn-cam-mobile', () => { if (S.mode === 'camera') closeCamera(); else openCamera(0) }],
  ['btn-reload-mobile', () => reload()],
  ['btn-fire-mobile', () => shoot()],
  ['btn-pause-mobile', () => togglePause(true)]
]) {
  const el = $(id)
  el.addEventListener('pointerdown', e => {
    e.preventDefault()
    e.stopPropagation()
    ensureAudio()
    fn()
  })
}

// first gesture unlocks audio
const firstGesture = () => {
  ensureAudio()
  audioGame.setMuted(S.muted)
  document.removeEventListener('pointerdown', firstGesture)
  document.removeEventListener('keydown', firstGesture)
}
document.addEventListener('pointerdown', firstGesture)
document.addEventListener('keydown', firstGesture)

document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['playing', 'camera'].includes(S.mode) && !S.paused) {
    togglePause(true)
  }
})

window.addEventListener('resize', () => {
  renderer.setPixelRatio(pixelRatio())
  renderer.setSize(window.innerWidth, window.innerHeight)
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
})

/* http://debug helpers (used by automated checks and the very curious) */
window.__game = {
  state: S,
  startNight,
  goMenu,
  openCamera,
  closeCamera,
  switchCamera,
  triggerFranco,
  forceTwerk: tryTwerk,
  beginAttack: type => beginAttack(byType[type] || alfredo),
  shoot,
  reload,
  win: winNight,
  die: (type = 'alfredo') => startJumpscare(byType[type] || alfredo, type === 'franco'),
  setTime: sec => {
    S.elapsed = clamp(sec, 0, S.duration - 0.02)
    S.hour = Math.min(5, Math.floor(S.elapsed / S.duration * 6))
  },
  setNight: n => { S.unlocked = Math.max(S.unlocked, n); startNight(n) },
  chars,
  weapon
}

/* ------------------------------------------------------------------ */
/*  Boot                                                               */
/* ------------------------------------------------------------------ */

renderNights()
buildCameraMap()
ui.btnMute.textContent = S.muted ? 'SONIDO: OFF' : 'SONIDO: ON'
for (const r of world.rooms) r.group.visible = false
world.hall.visible = true
world.office.visible = true
document.body.classList.remove('playing', 'camera-open')
positionCamera()

let lastFrame = performance.now()
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
  lastFrame = now
  S.worldTime += dt
  if (!S.paused) {
    updateGame(dt)
  } else {
    positionCamera()
  }
  // safety: keep matching the viewport
  renderer.render(scene, camera)
}
requestAnimationFrame(frame)

// subtle title-screen flicker
setInterval(() => {
  if (S.mode === 'menu' && Math.random() < 0.08) {
    ui.menu.style.filter = 'brightness(1.18) contrast(1.03)'
    setTimeout(() => { ui.menu.style.filter = '' }, 70)
  }
}, 1600)

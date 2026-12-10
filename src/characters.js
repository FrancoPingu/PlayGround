import * as THREE from '../vendor/three.module.js'
import { furTexture, grungeTexture } from './textures.js'

const DEG = Math.PI / 180

function mesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(...pos)
  m.rotation.set(...rot)
  m.scale.set(...scale)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

function makeFur(color, seed, roughness = 0.92) {
  const map = furTexture(color, seed)
  const bump = furTexture(color, seed + 90)
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.012,
    color: 0xffffff,
    roughness,
    metalness: 0.02
  })
  mat.userData.baseEmissive = 0x000000
  return mat
}

function makeSuit(color, seed = 3, roughness = 0.84) {
  const map = furTexture(color, seed, [1, 1])
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.008,
    roughness,
    metalness: 0.03
  })
  mat.userData.baseEmissive = 0x000000
  return mat
}

function makeMetal(color = 0x2a2b2c) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.34, envMapIntensity: 0.75 })
}

function makeEyeMat(color = 0xffd27a, emissive = 0x5a3a10) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.05
  })
}

function makeTextTexture(text, { bg = '#9b1f1a', fg = '#f4e8c4', w = 512, h = 512, font = 'bold 70px Impact, "Arial Black", sans-serif', border = '#d7b56a' } = {}) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h)
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,.28)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = font
  const lines = text.split('\n')
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 78))
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function addBowTie(parent, y, z, color = 0x8c1616) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.05 })
  const left = mesh(parent, new THREE.ConeGeometry(0.17, 0.3, 12), mat, [-0.15, y, z], [0, 0, Math.PI / 2], [1, 1, 0.4])
  const right = mesh(parent, new THREE.ConeGeometry(0.17, 0.3, 12), mat, [0.15, y, z], [0, 0, -Math.PI / 2], [1, 1, 0.4])
  mesh(parent, new THREE.SphereGeometry(0.09, 12, 10), mat, [0, y, z + 0.01], [0, 0, 0], [0.8, 0.8, 0.8])
  left.rotation.x = 0; right.rotation.x = 0
}

function addEye(parent, x, y, z, { radius = 0.14, iris = 0x2a1208, pupil = 0x090604, glow = 0x6b4318, irisScale = 1, sclera = 0xf1e7d2, evil = false } = {}) {
  const socket = new THREE.Group()
  socket.position.set(x, y, z)
  parent.add(socket)
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: sclera, roughness: 0.08, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.06,
    transparent: true, opacity: 0.96
  })
  const s = mesh(socket, new THREE.SphereGeometry(radius, 24, 18), eyeMat, [0, 0, 0], [0, 0, 0], [1, 1, 0.72])
  const irisMat = new THREE.MeshStandardMaterial({ color: iris, roughness: 0.22, emissive: evil ? 0x7a1208 : glow, emissiveIntensity: evil ? 1.3 : 0.35 })
  irisMat.userData.isEye = true
  irisMat.userData.baseEmissive = irisMat.emissive.getHex()
  irisMat.userData.baseEmissiveIntensity = irisMat.emissiveIntensity
  mesh(socket, new THREE.SphereGeometry(radius * 0.52 * irisScale, 18, 14), irisMat, [0, 0, radius * 0.49], [0, 0, 0], [1, 1, 0.4])
  mesh(socket, new THREE.SphereGeometry(radius * 0.25, 12, 10), new THREE.MeshBasicMaterial({ color: pupil }), [0, 0, radius * 0.64], [0, 0, 0], [1, 1, 0.3])
  mesh(socket, new THREE.SphereGeometry(radius * 0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), [-radius * 0.14, radius * 0.15, radius * 0.64])
  if (!parent.userData.eyeSockets) parent.userData.eyeSockets = []
  parent.userData.eyeSockets.push(socket)
  return s
}

function addTeeth(parent, { y, z, count = 8, width = 0.065, height = 0.08, depth = 0.04, arc = 0.42, color = 0xe8dfc4, bottom = false }) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1)
    const a = (t - 0.5) * Math.PI * arc
    const x = Math.sin(a) * 0.32
    const zz = z + Math.cos(a) * 0.12
    const m = mesh(parent, new THREE.BoxGeometry(width, height, depth), mat, [x, y + (bottom ? -height / 2 : height / 2), zz])
    m.rotation.z = -a * 0.35
    m.castShadow = false
  }
}

function addFingers(parent, x, y, z, scale = 1) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x241f1d, roughness: 0.55, metalness: 0.35 })
  for (let i = 0; i < 4; i++) {
    mesh(parent, new THREE.CapsuleGeometry(0.018 * scale, 0.09 * scale, 3, 6), mat,
      [x + (i - 1.5) * 0.045 * scale, y, z + 0.015], [0.25, 0, 0], [1, 1, 1])
  }
}

function buildLimbs(root, fur, metal, { hipY = 0.98, armY = 1.75, armSpan = 0.62, legSpan = 0.26, height = 1 } = {}) {
  const legs = []
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(s * legSpan, hipY, 0)
    root.add(pivot)
    mesh(pivot, new THREE.CapsuleGeometry(0.15 * height, 0.52 * height, 6, 12), fur, [0, -0.18 * height, 0])
    const knee = new THREE.Group()
    knee.position.set(0, -0.44 * height, 0)
    pivot.add(knee)
    mesh(knee, new THREE.CapsuleGeometry(0.13 * height, 0.42 * height, 6, 12), fur, [0, -0.18 * height, 0])
    mesh(knee, new THREE.SphereGeometry(0.14 * height, 12, 10), metal, [0, 0.02, 0], [0, 0, 0], [1, 0.8, 1])
    const foot = mesh(knee, new THREE.BoxGeometry(0.27 * height, 0.14 * height, 0.44 * height), metal, [0, -0.43 * height, 0.1 * height], [0, 0, 0], [1, 1, 1])
    foot.geometry.translate(0, 0, 0)
    legs.push({ pivot, knee, foot })
  }
  const arms = []
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group()
    shoulder.position.set(s * armSpan, armY, 0)
    root.add(shoulder)
    mesh(shoulder, new THREE.SphereGeometry(0.16 * height, 14, 12), metal, [0, 0, 0], [0, 0, 0], [1, 0.9, 1])
    mesh(shoulder, new THREE.CapsuleGeometry(0.14 * height, 0.46 * height, 6, 12), fur, [0, -0.3 * height, 0])
    const elbow = new THREE.Group()
    elbow.position.set(0, -0.58 * height, 0)
    shoulder.add(elbow)
    mesh(elbow, new THREE.SphereGeometry(0.115 * height, 12, 10), metal, [0, 0, 0])
    mesh(elbow, new THREE.CapsuleGeometry(0.12 * height, 0.38 * height, 6, 12), fur, [0, -0.24 * height, 0])
    const hand = new THREE.Group()
    hand.position.set(0, -0.48 * height, 0)
    elbow.add(hand)
    mesh(hand, new THREE.SphereGeometry(0.16 * height, 14, 12), fur, [0, 0, 0.01], [0, 0, 0], [1, 0.9, 1.15])
    addFingers(hand, 0, -0.08 * height, 0.12 * height, height)
    arms.push({ shoulder, elbow, hand })
  }
  return { legs, arms }
}

function addMusicNotes(root) {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#e8b75e'
  ctx.font = 'bold 92px Georgia, serif'
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('♪', 64, 66)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, opacity: 0 })
  const notes = []
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Sprite(mat.clone())
    s.scale.setScalar(0.28 + i * 0.03)
    s.visible = false
    s.userData.offset = i
    root.add(s)
    notes.push(s)
  }
  return notes
}

function finishCharacter(root, type, name, parts, extras = {}) {
  const materials = []
  root.traverse(o => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !materials.includes(o.material)) {
      if (o.material.userData.baseEmissive === undefined) {
        o.material.userData.baseEmissive = o.material.emissive.getHex()
        o.material.userData.baseEmissiveIntensity = o.material.emissiveIntensity
      }
      materials.push(o.material)
    }
  })
  const char = {
    type,
    name,
    root,
    parts,
    materials,
    state: 'room',
    roomIndex: 0,
    attackTimer: 0,
    stunnedUntil: 0,
    nextMove: 0,
    twerk: 0,
    twerkCooldown: 0,
    hitFlash: 0,
    jawOpen: 0,
    anim: 'idle',
    phase: Math.random() * Math.PI * 2,
    ...extras
  }
  root.userData.character = char
  return char
}

function buildAlfredo() {
  const root = new THREE.Group()
  const fur = makeFur('#8a4a27', 101)
  const furLight = makeFur('#c79b6b', 102)
  const metal = makeMetal(0x302a24)
  const height = 1.08
  const pelvis = new THREE.Group()
  pelvis.position.y = 1.02
  root.add(pelvis)
  const torso = new THREE.Group()
  pelvis.add(torso)
  mesh(torso, new THREE.CapsuleGeometry(0.46 * height, 0.62 * height, 8, 18), fur, [0, 0.48, 0], [0, 0, 0], [1.05, 1, 0.82])
  mesh(torso, new THREE.SphereGeometry(0.39 * height, 20, 16), furLight, [0, 0.4, 0.21], [0, 0, 0], [1, 1.18, 0.55])
  // worn apron
  const apronTex = makeTextTexture('TÍO\nALFREDO', { bg: '#8e1d1a', fg: '#f0dfbd', w: 512, h: 640, font: 'bold 78px Impact, sans-serif', border: '#d3aa62' })
  const apronMat = new THREE.MeshStandardMaterial({ map: apronTex, roughness: 0.95 })
  const apron = mesh(torso, new THREE.PlaneGeometry(0.72, 0.9), apronMat, [0, 0.4, 0.415], [0.08, 0, 0])
  apron.material.side = THREE.DoubleSide
  const head = new THREE.Group()
  head.position.set(0, 1.16, 0)
  torso.add(head)
  const headMesh = mesh(head, new THREE.SphereGeometry(0.4 * height, 28, 22), fur, [0, 0, 0], [0, 0, 0], [1.06, 0.98, 0.95])
  mesh(head, new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ color: 0x1c1511, roughness: 0.4 }), [0, 0.02, 0.425], [0, 0, 0], [1.2, 0.8, 0.7])
  mesh(head, new THREE.SphereGeometry(0.27 * height, 20, 16), furLight, [0, -0.13, 0.27], [0, 0, 0], [1.18, 0.78, 0.62])
  // muzzle / mouth
  const jaw = new THREE.Group()
  jaw.position.set(0, -0.22, 0.34)
  head.add(jaw)
  mesh(jaw, new THREE.BoxGeometry(0.38, 0.12, 0.24), new THREE.MeshStandardMaterial({ color: 0x241713, roughness: 0.55 }), [0, -0.04, 0.03])
  addTeeth(jaw, { y: -0.005, z: 0.14, count: 9, width: 0.045, height: 0.075, depth: 0.03, arc: 0.4 })
  addTeeth(head, { y: -0.27, z: 0.36, count: 9, width: 0.045, height: 0.075, depth: 0.03, arc: 0.4, bottom: true })
  // ears
  for (const s of [-1, 1]) {
    mesh(head, new THREE.SphereGeometry(0.17 * height, 16, 14), fur, [s * 0.46, 0.31, -0.02], [0, 0, 0], [1, 1, 0.6])
    mesh(head, new THREE.SphereGeometry(0.1 * height, 14, 12), furLight, [s * 0.46, 0.31, 0.06], [0, 0, 0], [1, 1, 0.36])
  }
  addEye(head, -0.19, 0.1, 0.35, { radius: 0.115, iris: 0x2c1608, glow: 0x6b3c0e, sclera: 0xe8ddc5 })
  addEye(head, 0.19, 0.1, 0.35, { radius: 0.115, iris: 0x2c1608, glow: 0x6b3c0e, sclera: 0xe8ddc5 })
  // heavy eyebrows
  for (const s of [-1, 1]) {
    mesh(head, new THREE.CapsuleGeometry(0.028, 0.15, 4, 8), fur, [s * 0.19, 0.235, 0.39], [0, 0, s * -0.22], [1, 1, 0.6])
  }
  // big uncle moustache
  for (const s of [-1, 1]) {
    mesh(head, new THREE.CapsuleGeometry(0.036, 0.24, 5, 10), new THREE.MeshStandardMaterial({ color: 0x352219, roughness: 0.9 }), [s * 0.13, -0.18, 0.45], [0.1, 0, s * -0.55], [1, 1, 0.75])
  }
  // chef hat, stained
  const hatMat = new THREE.MeshStandardMaterial({ map: grungeTexture('#d9d2bf', { seed: 31, repeat: [1, 1] }), roughness: 0.96 })
  mesh(head, new THREE.CylinderGeometry(0.36, 0.38, 0.1, 24), hatMat, [0, 0.47, -0.02], [0.04, 0, 0.02])
  mesh(head, new THREE.CylinderGeometry(0.3, 0.34, 0.3, 24), hatMat, [0, 0.65, -0.02], [0.04, 0, 0.02])
  mesh(head, new THREE.SphereGeometry(0.35, 20, 16), hatMat, [0, 0.83, -0.03], [0, 0, 0], [1.05, 0.7, 1])
  mesh(head, new THREE.SphereGeometry(0.16, 12, 10), hatMat, [0.2, 0.91, 0], [0, 0, 0], [1, 0.55, 1])
  mesh(head, new THREE.SphereGeometry(0.13, 12, 10), hatMat, [-0.16, 0.88, -0.1], [0, 0, 0], [1, 0.6, 1])
  addBowTie(torso, 0.8, 0.36, 0x731717)
  const limbs = buildLimbs(root, fur, metal, { hipY: 0.99, armY: 0.78 + 1.02, armSpan: 0.57, legSpan: 0.25, height })
  // arms are added to root, but we want them to follow torso sway. move them into torso
  for (const a of limbs.arms) { torso.attach(a.shoulder) }
  for (const l of limbs.legs) { root.attach(l.pivot) }
  const notes = addMusicNotes(root)
  return finishCharacter(root, 'alfredo', 'ALFREDO', {
    pelvis, torso, head, jaw, headMesh, arms: limbs.arms, legs: limbs.legs, apron, hat: head,
    eyeMats: [], notes
  }, { height: 2.35, voice: 92 })
}

function buildBruno() {
  const root = new THREE.Group()
  const fur = makeFur('#4e2c66', 201)
  const furLight = makeFur('#9271ab', 202)
  const metal = makeMetal(0x2a2620)
  const height = 1.02
  const pelvis = new THREE.Group()
  pelvis.position.y = 1.0
  root.add(pelvis)
  const torso = new THREE.Group()
  pelvis.add(torso)
  mesh(torso, new THREE.CapsuleGeometry(0.43, 0.6, 8, 18), fur, [0, 0.47, 0], [0, 0, 0], [1.02, 1, 0.82])
  mesh(torso, new THREE.SphereGeometry(0.36, 20, 16), furLight, [0, 0.4, 0.2], [0, 0, 0], [1, 1.2, 0.52])
  // little vest
  const vestMat = new THREE.MeshStandardMaterial({ map: grungeTexture('#6d1c2c', { seed: 203, repeat: [1, 1] }), roughness: 0.88 })
  mesh(torso, new THREE.CylinderGeometry(0.47, 0.4, 0.55, 18, 1, true), vestMat, [0, 0.48, 0], [0, 0, 0], [1.03, 1, 0.9])
  const head = new THREE.Group()
  head.position.set(0, 1.16, 0)
  torso.add(head)
  mesh(head, new THREE.SphereGeometry(0.38 * height, 26, 20), fur, [0, 0, 0], [0, 0, 0], [1, 1.02, 0.95])
  mesh(head, new THREE.SphereGeometry(0.25 * height, 20, 16), furLight, [0, -0.13, 0.26], [0, 0, 0], [1.12, 0.76, 0.62])
  const jaw = new THREE.Group()
  jaw.position.set(0, -0.22, 0.33)
  head.add(jaw)
  mesh(jaw, new THREE.BoxGeometry(0.32, 0.11, 0.2), new THREE.MeshStandardMaterial({ color: 0x1d1218, roughness: 0.6 }), [0, -0.03, 0.02])
  addTeeth(jaw, { y: 0, z: 0.13, count: 4, width: 0.06, height: 0.1, depth: 0.035, arc: 0.3 })
  // long ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Group()
    ear.position.set(s * 0.18, 0.34, 0)
    ear.rotation.z = s * -0.2
    head.add(ear)
    mesh(ear, new THREE.CapsuleGeometry(0.12, 0.62, 6, 12), fur, [0, 0.38, 0], [0, 0, 0], [1, 1, 0.55])
    mesh(ear, new THREE.CapsuleGeometry(0.065, 0.5, 5, 10), new THREE.MeshStandardMaterial({ color: 0x8e4a70, roughness: 0.8 }), [0, 0.38, 0.055], [0, 0, 0], [1, 1, 0.3])
  }
  addEye(head, -0.18, 0.09, 0.34, { radius: 0.12, iris: 0x8d1c1c, glow: 0x701010, sclera: 0xe6ddc8 })
  addEye(head, 0.18, 0.09, 0.34, { radius: 0.12, iris: 0x8d1c1c, glow: 0x701010, sclera: 0xe6ddc8 })
  mesh(head, new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a1828, roughness: 0.4 }), [0, -0.04, 0.42], [0, 0, 0], [1.1, 0.8, 0.7])
  addBowTie(torso, 0.8, 0.35, 0x8c1616)
  const limbs = buildLimbs(root, fur, metal, { hipY: 0.97, armY: 1.76, armSpan: 0.55, legSpan: 0.24, height: height * 1.02 })
  for (const a of limbs.arms) { torso.attach(a.shoulder) }
  for (const l of limbs.legs) { root.attach(l.pivot) }
  const notes = addMusicNotes(root)
  return finishCharacter(root, 'bruno', 'BRUNO', {
    pelvis, torso, head, jaw, headMesh: head, arms: limbs.arms, legs: limbs.legs, notes
  }, { height: 2.5, voice: 130 })
}

function buildChispita() {
  const root = new THREE.Group()
  const fur = makeFur('#c99a2c', 301)
  const furLight = makeFur('#e7cf8d', 302)
  const metal = makeMetal(0x3b3224)
  const height = 0.98
  const pelvis = new THREE.Group()
  pelvis.position.y = 0.96
  root.add(pelvis)
  const torso = new THREE.Group()
  pelvis.add(torso)
  mesh(torso, new THREE.CapsuleGeometry(0.42, 0.58, 8, 18), fur, [0, 0.47, 0], [0, 0, 0], [1.02, 1, 0.84])
  mesh(torso, new THREE.SphereGeometry(0.35, 20, 16), furLight, [0, 0.4, 0.2], [0, 0, 0], [1, 1.2, 0.52])
  const bibTex = makeTextTexture('¡COMÉ!', { bg: '#f0e2bc', fg: '#9c1d18', w: 512, h: 400, font: 'bold 92px Impact, sans-serif', border: '#9c1d18' })
  const bib = mesh(torso, new THREE.PlaneGeometry(0.52, 0.42), new THREE.MeshStandardMaterial({ map: bibTex, roughness: 0.9 }), [0, 0.53, 0.4], [0.08, 0, 0])
  bib.material.side = THREE.DoubleSide
  const head = new THREE.Group()
  head.position.set(0, 1.14, 0)
  torso.add(head)
  mesh(head, new THREE.SphereGeometry(0.35 * height, 26, 20), fur, [0, 0, 0], [0, 0, 0], [1.02, 1.04, 0.96])
  // beak
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xd98024, roughness: 0.55 })
  const upperBeak = mesh(head, new THREE.ConeGeometry(0.16, 0.3, 16), beakMat, [0, -0.1, 0.42], [Math.PI / 2, 0, 0], [1, 1, 0.7])
  const jaw = new THREE.Group()
  jaw.position.set(0, -0.08, 0.35)
  head.add(jaw)
  mesh(jaw, new THREE.ConeGeometry(0.12, 0.2, 14), beakMat, [0, -0.08, 0.08], [Math.PI / 2, 0, 0], [1, 1, 0.5])
  // comb
  for (let i = 0; i < 3; i++) {
    mesh(head, new THREE.SphereGeometry(0.09 - i * 0.012, 12, 10), new THREE.MeshStandardMaterial({ color: 0xa52621, roughness: 0.75 }), [(i - 1) * 0.1, 0.3 + (1 - Math.abs(i - 1)) * 0.05, 0.03], [0, 0, 0], [1, 1.2, 0.7])
  }
  for (const s of [-1, 1]) {
    addEye(head, s * 0.16, 0.12, 0.32, { radius: 0.135, iris: 0x171512, glow: 0x5f430e, sclera: 0xf3ead2, irisScale: 1.15 })
    // wings
    const wing = new THREE.Group()
    wing.position.set(s * 0.48, 0.6, 0)
    torso.add(wing)
    mesh(wing, new THREE.CapsuleGeometry(0.11, 0.44, 6, 12), furLight, [s * 0.08, -0.12, 0], [0, 0, s * 0.35], [1, 1, 0.45])
  }
  // party hat
  const hatGroup = new THREE.Group()
  hatGroup.position.set(0.02, 0.52, 0)
  hatGroup.rotation.z = -0.13
  head.add(hatGroup)
  mesh(hatGroup, new THREE.ConeGeometry(0.24, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xa92420, roughness: 0.7 }), [0, 0.25, 0])
  for (let i = 0; i < 3; i++) {
    mesh(hatGroup, new THREE.TorusGeometry(0.16 - i * 0.04, 0.022, 8, 20), new THREE.MeshStandardMaterial({ color: 0xe3c06b, roughness: 0.6 }), [0, 0.13 + i * 0.14, 0], [Math.PI / 2, 0, 0])
  }
  mesh(hatGroup, new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe3c06b, roughness: 0.6 }), [0, 0.52, 0])
  const limbs = buildLimbs(root, fur, metal, { hipY: 0.93, armY: 1.72, armSpan: 0.54, legSpan: 0.23, height })
  for (const a of limbs.arms) { torso.attach(a.shoulder) }
  for (const l of limbs.legs) { root.attach(l.pivot) }
  const notes = addMusicNotes(root)
  return finishCharacter(root, 'chispita', 'CHISPITA', {
    pelvis, torso, head, jaw, headMesh: head, arms: limbs.arms, legs: limbs.legs, upperBeak, notes
  }, { height: 2.28, voice: 185 })
}

function buildFranco() {
  const root = new THREE.Group()
  const black = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.45, metalness: 0.18, envMapIntensity: 0.7 })
  const white = new THREE.MeshStandardMaterial({ map: grungeTexture('#d1cbbd', { seed: 401, repeat: [1, 1] }), roughness: 0.75 })
  const orange = new THREE.MeshStandardMaterial({ color: 0xc9771f, roughness: 0.55 })
  const metal = makeMetal(0x24262a)
  const pelvis = new THREE.Group()
  pelvis.position.y = 0.98
  root.add(pelvis)
  const torso = new THREE.Group()
  pelvis.add(torso)
  // rotund penguin body
  mesh(torso, new THREE.SphereGeometry(0.5, 26, 22), black, [0, 0.46, 0], [0, 0, 0], [1, 1.25, 0.9])
  const belly = mesh(torso, new THREE.SphereGeometry(0.4, 24, 20), white, [0, 0.42, 0.21], [0, 0, 0], [0.95, 1.1, 0.5])
  const head = new THREE.Group()
  head.position.set(0, 1.28, 0)
  torso.add(head)
  mesh(head, new THREE.SphereGeometry(0.38, 26, 20), black, [0, 0, 0], [0, 0, 0], [1, 1.04, 0.95])
  // uncanny pale face mask
  mesh(head, new THREE.SphereGeometry(0.31, 24, 20), white, [0, -0.02, 0.17], [0, 0, 0], [1.02, 1.04, 0.62])
  // huge staring eyes
  addEye(head, -0.16, 0.1, 0.35, { radius: 0.145, iris: 0x090807, pupil: 0x020202, glow: 0x1a1a1a, sclera: 0xf4f0e4, evil: true, irisScale: 0.44 })
  addEye(head, 0.16, 0.1, 0.35, { radius: 0.145, iris: 0x090807, pupil: 0x020202, glow: 0x1a1a1a, sclera: 0xf4f0e4, evil: true, irisScale: 0.44 })
  // beak
  mesh(head, new THREE.ConeGeometry(0.14, 0.34, 16), orange, [0, -0.06, 0.5], [Math.PI / 2, 0, 0], [1, 1, 0.6])
  // horrible grin
  const jaw = new THREE.Group()
  jaw.position.set(0, -0.22, 0.33)
  head.add(jaw)
  mesh(jaw, new THREE.BoxGeometry(0.42, 0.1, 0.2), new THREE.MeshStandardMaterial({ color: 0x3a0d0d, roughness: 0.8 }), [0, -0.02, 0.01])
  addTeeth(jaw, { y: 0.015, z: 0.13, count: 10, width: 0.042, height: 0.07, depth: 0.028, arc: 0.46, color: 0xe7dcc0 })
  addTeeth(head, { y: -0.29, z: 0.35, count: 10, width: 0.042, height: 0.07, depth: 0.028, arc: 0.46, bottom: true, color: 0xe7dcc0 })
  // red bow tie
  addBowTie(torso, 0.88, 0.35, 0x7d1010)
  // flippers
  const arms = []
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group()
    shoulder.position.set(s * 0.54, 1.67, 0)
    torso.add(shoulder)
    mesh(shoulder, new THREE.CapsuleGeometry(0.1, 0.62, 6, 12), black, [s * 0.04, -0.35, 0], [0, 0, s * 0.15], [1, 1, 0.36])
    mesh(shoulder, new THREE.SphereGeometry(0.1, 12, 10), metal, [0, -0.72, 0])
    arms.push({ shoulder, elbow: null, hand: null })
  }
  // legs / orange feet
  const legs = []
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(s * 0.22, 0.94, 0)
    root.add(pivot)
    mesh(pivot, new THREE.CapsuleGeometry(0.13, 0.34, 5, 10), black, [0, -0.22, 0])
    mesh(pivot, new THREE.BoxGeometry(0.26, 0.1, 0.42), orange, [0, -0.44, 0.1])
    legs.push({ pivot, knee: pivot, foot: null })
  }
  // tiny party hat
  const hat = new THREE.Group()
  hat.position.set(0.22, 0.3, 0)
  hat.rotation.z = -0.3
  head.add(hat)
  mesh(hat, new THREE.ConeGeometry(0.15, 0.38, 16), new THREE.MeshStandardMaterial({ color: 0x8b1414, roughness: 0.75 }), [0, 0.18, 0])
  mesh(hat, new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd9b461 }), [0, 0.39, 0])
  // name tag
  const tagTex = makeTextTexture('FRANCO', { bg: '#ece4d1', fg: '#3a0e0c', w: 400, h: 220, font: 'bold 62px "Courier New", monospace', border: '#3a0e0c' })
  const tag = mesh(torso, new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.6 }), [0.32, 0.3, 0.39], [0, 0.25, -0.14])
  tag.material.side = THREE.DoubleSide
  const notes = addMusicNotes(root)
  return finishCharacter(root, 'franco', 'FRANCO', {
    pelvis, torso, head, jaw, headMesh: head, arms, legs, belly, notes
  }, { height: 2.42, voice: 61, secret: true })
}

export function createCharacters() {
  return [buildAlfredo(), buildBruno(), buildChispita(), buildFranco()]
}

export function flashCharacter(char, color = 0xff3322, intensity = 1.2, duration = 0.16) {
  char.hitFlash = duration
  for (const m of char.materials) {
    if (!m.emissive) continue
    if (m.userData.baseEmissive === undefined) {
      m.userData.baseEmissive = m.emissive.getHex()
      m.userData.baseEmissiveIntensity = m.emissiveIntensity
    }
    m.emissive.setHex(color)
    m.emissiveIntensity = Math.max(m.userData.baseEmissiveIntensity || 0, intensity)
  }
}

export function resetCharacterMaterials(char) {
  for (const m of char.materials) {
    if (!m.emissive) continue
    if (m.userData.baseEmissive !== undefined) {
      m.emissive.setHex(m.userData.baseEmissive)
      m.emissiveIntensity = m.userData.baseEmissiveIntensity ?? 1
    }
  }
}

export function setCharacterEyes(char, color, intensity = 2) {
  for (const m of char.materials) {
    if (m.emissive && m.userData.isEye) {
      m.emissive.setHex(color)
      m.emissiveIntensity = intensity
    }
  }
}

export function updateCharacter(char, dt, time, opts = {}) {
  const p = char.parts
  const t = time + char.phase
  if (char.state === 'dead' && char.anim !== 'jumpscare') return

  if (char.hitFlash > 0) {
    char.hitFlash -= dt
    if (char.hitFlash <= 0) resetCharacterMaterials(char)
  }

  // base idle
  let sway = Math.sin(t * 0.9) * 0.018
  let breathe = Math.sin(t * 1.3) * 0.018
  if (p.pelvis) {
    p.pelvis.position.y = (char.type === 'franco' ? 0.98 : char.type === 'alfredo' ? 1.02 : char.type === 'bruno' ? 1.0 : 0.96) + breathe
    p.pelvis.rotation.z = sway
    p.pelvis.rotation.x = 0
  }
  if (p.torso) {
    p.torso.rotation.y = Math.sin(t * 0.4) * 0.035
    p.torso.rotation.x = Math.sin(t * 0.7) * 0.012
  }
  if (p.head) {
    p.head.rotation.y = Math.sin(t * 0.35 + 1) * 0.07
    p.head.rotation.z = Math.sin(t * 0.5) * 0.015
    p.head.rotation.x = 0
  }
  if (p.jaw) p.jaw.rotation.x = 0

  for (let i = 0; i < p.arms.length; i++) {
    const a = p.arms[i]
    if (!a || !a.shoulder) continue
    const s = i === 0 ? -1 : 1
    a.shoulder.rotation.x = Math.sin(t * 0.8 + i * 1.7) * 0.09
    a.shoulder.rotation.z = s * (0.12 + Math.sin(t * 0.6) * 0.02)
    if (a.elbow) a.elbow.rotation.x = 0.18 + Math.sin(t * 0.7 + i) * 0.03
  }
  for (let i = 0; i < p.legs.length; i++) {
    const l = p.legs[i]
    if (!l || !l.pivot) continue
    l.pivot.rotation.x = 0
    if (l.knee && l.knee !== l.pivot) l.knee.rotation.x = 0
  }

  const eyeGlow = opts.eyeGlow ?? 0
  if (eyeGlow > 0) {
    // handled by caller for attack
  }

  // --- twerk ---
  if (char.twerk > 0) {
    char.twerk -= dt
    const tw = Math.min(1, (char.twerk > 7 ? 7 - char.twerk : 1))
    const speed = 8.5
    const beat = Math.sin(time * speed)
    const beat2 = Math.cos(time * speed)
    if (p.pelvis) {
      p.pelvis.position.y = (char.type === 'franco' ? 0.98 : char.type === 'alfredo' ? 1.02 : char.type === 'bruno' ? 1.0 : 0.96) + 0.04 + Math.abs(beat) * 0.08
      p.pelvis.rotation.z = beat * 0.2
      p.pelvis.rotation.x = 0.18 + beat2 * 0.24
      p.pelvis.rotation.y = beat * 0.25
    }
    if (p.torso) {
      p.torso.rotation.x = -0.12 + beat * 0.16
      p.torso.rotation.y = -beat * 0.3
    }
    if (p.head) {
      p.head.rotation.x = -0.18 + beat * 0.1
      p.head.rotation.z = -beat * 0.15
      p.head.rotation.y = beat * 0.2
    }
    for (let i = 0; i < p.arms.length; i++) {
      const a = p.arms[i]
      if (!a || !a.shoulder) continue
      a.shoulder.rotation.z = (i ? 1 : -1) * 2.4
      a.shoulder.rotation.x = Math.sin(time * 4 + i) * 0.25
      if (a.elbow) a.elbow.rotation.x = -0.5
    }
    for (let i = 0; i < p.legs.length; i++) {
      const l = p.legs[i]
      if (!l || !l.pivot) continue
      l.pivot.rotation.z = (i ? -1 : 1) * 0.12
      if (l.knee && l.knee !== l.pivot) l.knee.rotation.x = 0.22
    }
    if (p.notes) {
      p.notes.forEach((n, i) => {
        n.visible = true
        const life = (time * 0.75 + i * 0.37) % 1
        n.position.set(Math.sin(time * 2 + i * 2.2) * 0.7, 1.9 + life * 1.4, 0.3 + Math.cos(time * 1.5 + i) * 0.25)
        n.material.opacity = Math.sin(life * Math.PI) * 0.9
        n.scale.setScalar(0.22 + life * 0.2)
      })
    }
  } else if (p.notes) {
    p.notes.forEach(n => { n.visible = false })
  }

  // --- attack lunge ---
  if (char.anim === 'attack') {
    if (p.torso) {
      p.torso.rotation.x = 0.2 + Math.sin(time * 2.2) * 0.05
      p.torso.rotation.z = Math.sin(time * 8) * 0.035
    }
    if (p.head) {
      p.head.rotation.x = -0.12
      p.head.rotation.z = Math.sin(time * 11) * 0.08
      p.head.rotation.y = Math.sin(time * 3.1) * 0.12
    }
    if (p.jaw) p.jaw.rotation.x = 0.32 + Math.max(0, Math.sin(time * 4.2)) * 0.28
    for (let i = 0; i < p.arms.length; i++) {
      const a = p.arms[i]
      if (!a || !a.shoulder) continue
      a.shoulder.rotation.x = -1.1 + Math.sin(time * 5 + i) * 0.2
      a.shoulder.rotation.z = (i ? 1 : -1) * 0.35
      if (a.elbow) a.elbow.rotation.x = 1.1
    }
  }

  // --- jumpscare ---
  if (char.anim === 'jumpscare') {
    if (p.head) {
      p.head.rotation.x = -0.1 + Math.sin(time * 28) * 0.16
      p.head.rotation.y = Math.sin(time * 19) * 0.1
      p.head.rotation.z = Math.sin(time * 23) * 0.1
    }
    if (p.jaw) p.jaw.rotation.x = 0.65 + Math.sin(time * 17) * 0.25
    if (p.torso) {
      p.torso.rotation.x = -0.15
      p.torso.rotation.z = Math.sin(time * 21) * 0.08
    }
    for (const a of p.arms) {
      if (!a || !a.shoulder) continue
      const side = p.arms.indexOf(a) === 0 ? -1 : 1
      a.shoulder.rotation.x = -0.2
      a.shoulder.rotation.z = side * 1.42
      if (a.elbow) a.elbow.rotation.x = 0.32
    }
  }

  // --- franco office stare ---
  if (char.anim === 'stare') {
    if (p.head) {
      p.head.rotation.y = Math.sin(time * 1.2) * 0.02
      p.head.rotation.z = -0.12 + Math.sin(time * 0.8) * 0.015
      p.head.rotation.x = 0.05
    }
    if (p.torso) {
      p.torso.rotation.z = Math.sin(time * 0.5) * 0.01
      p.torso.rotation.x = 0.03
    }
    for (const a of p.arms) {
      if (!a || !a.shoulder) continue
      a.shoulder.rotation.z = -0.04
      a.shoulder.rotation.x = 0.04
    }
  }

  // --- walk ---
  if (char.anim === 'walk') {
    for (let i = 0; i < p.legs.length; i++) {
      const l = p.legs[i]
      if (!l || !l.pivot) continue
      l.pivot.rotation.x = Math.sin(time * 6 + i * Math.PI) * 0.4
      if (l.knee && l.knee !== l.pivot) l.knee.rotation.x = Math.max(0, Math.sin(time * 6 + i * Math.PI + 1.4)) * 0.3
    }
    for (let i = 0; i < p.arms.length; i++) {
      const a = p.arms[i]
      if (!a || !a.shoulder) continue
      a.shoulder.rotation.x = Math.sin(time * 6 + i * Math.PI + Math.PI) * 0.35
    }
    if (p.pelvis) p.pelvis.position.y += Math.abs(Math.sin(time * 12)) * 0.025
  }

  // --- stun shudder ---
  if (char.anim === 'stunned') {
    if (p.torso) p.torso.rotation.z = Math.sin(time * 24) * 0.09
    if (p.head) p.head.rotation.z = Math.sin(time * 30) * 0.13
    if (p.jaw) p.jaw.rotation.x = 0.22 + Math.sin(time * 20) * 0.1
    if (p.pelvis) p.pelvis.position.y -= 0.05
  }

  // --- eye life ---
  if (p.head && p.head.userData.eyeSockets) {
    let eyeYaw = Math.sin(t * 0.27) * 0.22 + Math.sin(t * 0.11 + 1) * 0.09
    let eyePitch = Math.sin(t * 0.19 + 2) * 0.11
    if (char.anim === 'attack') {
      eyeYaw = Math.sin(time * 9) * 0.38
      eyePitch = Math.sin(time * 7 + 1) * 0.16
    } else if (char.anim === 'jumpscare') {
      eyeYaw = 0
      eyePitch = 0
    } else if (char.anim === 'stunned') {
      eyeYaw = Math.sin(time * 30) * 0.42
      eyePitch = Math.cos(time * 26) * 0.2
    } else if (char.anim === 'stare') {
      eyeYaw = Math.sin(time * 0.9) * 0.045
      eyePitch = 0
    } else if (char.twerk > 0) {
      eyeYaw = Math.sin(time * 8.5) * 0.4
      eyePitch = Math.cos(time * 8.5) * 0.16
    }
    for (const socket of p.head.userData.eyeSockets) {
      socket.rotation.y = eyeYaw
      socket.rotation.x = eyePitch
    }
  }
}

export function setCharacterRoomPose(char, mode) {
  char.anim = 'idle'
  char.root.rotation.set(0, 0, 0)
  if (mode === 'attack') char.anim = 'attack'
  if (mode === 'stare') char.anim = 'stare'
  if (mode === 'stunned') char.anim = 'stunned'
  if (mode === 'walk') char.anim = 'walk'
}

export function tearDownMusic(char) {
  if (char.parts.notes) {
    char.parts.notes.forEach(n => {
      n.material.dispose()
      n.visible = false
    })
  }
}

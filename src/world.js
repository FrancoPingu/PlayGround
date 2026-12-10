import * as THREE from '../vendor/three.module.js'
import {
  grungeTexture, wallTexture, woodTexture, metalTexture, checkerTexture, tileTexture,
  posterTexture, drawingTexture, screenTexture, signTexture, floorArrowTexture,
  furTexture, mulberry32
} from './textures.js'

const DEG = Math.PI / 180

export const ROOM_DEFS = [
  {
    id: 'stage', name: 'ESCENARIO', num: 1, offset: [-40, 0, -30],
    camera: [-4.6, 3.7, 5.4], target: [0.4, 1.3, -1.5], fov: 76,
    spots: [[0, 0, -1.2], [-2.4, 0, -0.6], [2.5, 0, -0.5]]
  },
  {
    id: 'dining', name: 'COMEDOR', num: 2, offset: [40, 0, -30],
    camera: [6.2, 3.8, 7.1], target: [-0.5, 1.25, 0], fov: 78,
    spots: [[-1.8, 0, 0.6], [1.9, 0, 0.1], [0.2, 0, -2.4]]
  },
  {
    id: 'kitchen', name: 'COCINA', num: 3, offset: [-40, 0, 20],
    camera: [-5.2, 3.5, 5.1], target: [0.8, 1.25, -0.4], fov: 78,
    spots: [[1.2, 0, 1.4], [-2.1, 0, 1.6], [0.2, 0, -0.5]]
  },
  {
    id: 'storage', name: 'ALMACÉN', num: 4, offset: [40, 0, 20],
    camera: [5.1, 3.4, 5.2], target: [-0.6, 1.25, -0.4], fov: 78,
    spots: [[0, 0, 0.7], [-2.3, 0, -0.8], [2.2, 0, 1.2]]
  },
  {
    id: 'bathroom', name: 'BAÑOS', num: 5, offset: [0, 0, 38],
    camera: [0, 3.5, 6.3], target: [0, 1.2, -1], fov: 80,
    spots: [[-1.6, 0, 0.7], [1.6, 0, 0.6], [0, 0, -1.5]]
  },
  {
    id: 'hall', name: 'PASILLO', num: 6, offset: [0, 0, 0],
    camera: [0, 3.1, -20.2], target: [0, 1.25, -8.5], fov: 72,
    spots: [[0, 0, -9.4], [-1.2, 0, -12.1], [1.1, 0, -14.4]]
  }
]

export const OFFICE_SPOTS = {
  front: { pos: [0, 0, -3.25], yaw: 0, label: 'AL FRENTE', arrow: '▲' },
  left: { pos: [-4.1, 0, 0.65], yaw: 0.86, label: 'A TU IZQUIERDA', arrow: '◀' },
  right: { pos: [4.1, 0, 0.65], yaw: -0.86, label: 'A TU DERECHA', arrow: '▶' }
}

function addBox(parent, geo, mat, pos, rot = [0, 0, 0], cast = true) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(...pos)
  m.rotation.set(...rot)
  m.castShadow = cast
  m.receiveShadow = true
  parent.add(m)
  return m
}

function addPlane(parent, w, h, mat, pos, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  m.position.set(...pos)
  m.rotation.set(...rot)
  m.receiveShadow = true
  parent.add(m)
  return m
}

function tube(parent, points, radius, color, segments = 48) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
  const geo = new THREE.TubeGeometry(curve, segments, radius, 5, false)
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.1 })
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true
  parent.add(m)
  return m
}

function makePoster(texture, w, h) {
  const mat = new THREE.MeshStandardMaterial({
    map: texture, roughness: 0.92, emissive: 0x4a3820, emissiveMap: texture, emissiveIntensity: 0.16
  })
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
}

function placePoster(parent, texture, w, h, pos, rotY = 0, rotZ = 0) {
  const p = makePoster(texture, w, h)
  p.position.set(...pos)
  p.rotation.set(0, rotY, rotZ)
  p.receiveShadow = true
  parent.add(p)
  return p
}

function addSign(parent, text, w, h, pos, rotY = 0, colors = {}) {
  const tex = signTexture(text, colors)
  const mat = new THREE.MeshStandardMaterial({
    map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.6
  })
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  p.position.set(...pos)
  p.rotation.y = rotY
  parent.add(p)
  return p
}

function addHangingBulb(parent, pos, color = 0xffcf8a, radius = 0.055, intensity = 0.8) {
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 10),
    new THREE.MeshBasicMaterial({ color })
  )
  bulb.position.set(...pos)
  parent.add(bulb)
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, Math.max(0.1, 4 - pos[1]), 4),
    new THREE.MeshStandardMaterial({ color: 0x151210 })
  )
  wire.position.set(pos[0], pos[1] + (4 - pos[1]) / 2, pos[2])
  parent.add(wire)
  return bulb
}

function addStringLights(parent, y, z, width, count, color) {
  const mat = new THREE.MeshBasicMaterial({ color })
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1a1712 })
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-width / 2, y, z),
    new THREE.Vector3(-width / 4, y - 0.35, z),
    new THREE.Vector3(0, y - 0.5, z),
    new THREE.Vector3(width / 4, y - 0.35, z),
    new THREE.Vector3(width / 2, y, z)
  ])
  const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.01, 4, false), wireMat)
  parent.add(wire)
  const bulbs = []
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const p = curve.getPoint(t)
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat)
    b.position.copy(p)
    parent.add(b)
    bulbs.push(b)
  }
  return bulbs
}

function addTable(parent, x, z, r = 0.8, seed = 1) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  parent.add(g)
  const clothMat = new THREE.MeshStandardMaterial({
    map: grungeTexture('#d7cdb6', { seed, repeat: [1, 1] }), roughness: 0.96
  })
  const top = addBox(g, new THREE.CylinderGeometry(r, r, 0.07, 24), clothMat, [0, 0.78, 0])
  const cloth = addBox(g, new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.25, 24, 1, true), clothMat, [0, 0.66, 0])
  const leg = addBox(g, new THREE.CylinderGeometry(0.05, 0.08, 0.72, 10), new THREE.MeshStandardMaterial({ color: 0x24201c, metalness: 0.6, roughness: 0.5 }), [0, 0.36, 0])
  const plate = addBox(g, new THREE.CylinderGeometry(0.19, 0.19, 0.025, 20), new THREE.MeshStandardMaterial({ color: 0xe6ddc6, roughness: 0.3 }), [0.3, 0.82, 0.15])
  if (seed % 2 === 0) {
    addBox(g, new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x8a4a23, roughness: 0.8 }), [-0.28, 0.86, 0.1])
    addBox(g, new THREE.CylinderGeometry(0.13, 0.13, 0.035, 16), new THREE.MeshStandardMaterial({ color: 0xd9b04a, roughness: 0.7 }), [0.1, 0.82, -0.25])
  }
  // party hat on table
  if (seed % 3 === 0) {
    addBox(g, new THREE.ConeGeometry(0.12, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x9d2220, roughness: 0.7 }), [0.15, 0.96, -0.1], [0.2, 0, 0.1])
  }
  return { group: g, top }
}

function addChair(parent, x, z, rotY = 0) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = rotY
  parent.add(g)
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a2820, roughness: 0.7, metalness: 0.15 })
  addBox(g, new THREE.BoxGeometry(0.48, 0.06, 0.48), mat, [0, 0.46, 0])
  addBox(g, new THREE.BoxGeometry(0.48, 0.55, 0.06), mat, [0, 0.72, -0.21])
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(g, new THREE.BoxGeometry(0.045, 0.46, 0.045), new THREE.MeshStandardMaterial({ color: 0x2a221e, metalness: 0.6, roughness: 0.5 }), [sx * 0.2, 0.23, sz * 0.2])
  }
  return g
}

function addBalloon(parent, x, y, z, color) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.05 })
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), mat)
  balloon.position.set(x, y, z)
  balloon.scale.set(1, 1.18, 1)
  balloon.castShadow = true
  parent.add(balloon)
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, y - 0.2, 4), new THREE.MeshBasicMaterial({ color: 0xb9b09d }))
  str.position.set(x, (y - 0.2) / 2, z)
  parent.add(str)
}

function makeShell(group, { w, d, h, floorTex, wallTex, ceilColor = 0x2a2622, baseboard = true }) {
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 })
  const floor = addPlane(group, w, d, floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0])
  floor.receiveShadow = true
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.94 })
  const ceilMat = new THREE.MeshStandardMaterial({ color: ceilColor, roughness: 0.9 })
  const back = addBox(group, new THREE.BoxGeometry(w, h, 0.18), wallMat, [0, h / 2, -d / 2])
  for (const s of [-1, 1]) {
    addBox(group, new THREE.BoxGeometry(0.18, h, d), wallMat, [s * w / 2, h / 2, 0])
  }
  addBox(group, new THREE.BoxGeometry(w, 0.16, d), ceilMat, [0, h, 0], [0, 0, 0], false)
  if (baseboard) {
    const bm = new THREE.MeshStandardMaterial({ color: 0x2f2419, roughness: 0.8 })
    addBox(group, new THREE.BoxGeometry(w, 0.18, 0.08), bm, [0, 0.09, -d / 2 + 0.13])
    for (const s of [-1, 1]) addBox(group, new THREE.BoxGeometry(0.08, 0.18, d), bm, [s * (w / 2 - 0.13), 0.09, 0])
  }
  return { floor, back, wallMat, floorMat }
}

function addFluorescent(group, pos, color = 0xd8f7dc, intensity = 3.5, distance = 12, castShadow = false) {
  const fixture = new THREE.Group()
  fixture.position.set(...pos)
  group.add(fixture)
  const housing = addBox(fixture, new THREE.BoxGeometry(1.8, 0.08, 0.42), new THREE.MeshStandardMaterial({ color: 0x2a2a28, metalness: 0.5, roughness: 0.5 }), [0, 0, 0], [0, 0, 0], false)
  const panel = addBox(fixture, new THREE.BoxGeometry(1.6, 0.03, 0.3), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, roughness: 0.4 }), [0, -0.05, 0], [0, 0, 0], false)
  const light = new THREE.PointLight(color, intensity, distance, 2)
  light.position.set(0, -0.12, 0)
  light.castShadow = castShadow
  if (castShadow) {
    light.shadow.mapSize.set(1024, 1024)
    light.shadow.bias = -0.0015
    light.shadow.normalBias = 0.04
    light.shadow.camera.far = 20
  }
  fixture.add(light)
  return { fixture, light, panel }
}

function makeClockTexture() {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 256
  const ctx = c.getContext('2d')
  const draw = (hour = 0, minute = 0) => {
    ctx.fillStyle = '#d8cdb2'; ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 10; ctx.stroke()
    ctx.fillStyle = '#3a2a1c'
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      ctx.save(); ctx.translate(128, 128); ctx.rotate(a)
      ctx.fillRect(-4, -104, 8, 20)
      ctx.restore()
    }
    ctx.fillStyle = '#6b5940'
    ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText("ALFREDO'S", 128, 76)
    const hAng = ((hour % 12) + minute / 60) / 12 * Math.PI * 2 - Math.PI / 2
    const mAng = minute / 60 * Math.PI * 2 - Math.PI / 2
    ctx.strokeStyle = '#2a1c10'; ctx.lineCap = 'round'
    ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128 + Math.cos(hAng) * 54, 128 + Math.sin(hAng) * 54); ctx.stroke()
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128 + Math.cos(mAng) * 82, 128 + Math.sin(mAng) * 82); ctx.stroke()
    ctx.fillStyle = '#7a1d18'; ctx.beginPath(); ctx.arc(128, 128, 9, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(40,30,20,.18)'
    for (let i = 0; i < 18; i++) {
      ctx.beginPath(); ctx.moveTo(Math.random() * 256, Math.random() * 256)
      ctx.lineTo(Math.random() * 256, Math.random() * 256); ctx.stroke()
    }
  }
  draw(0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return { texture: tex, draw, hour: -1 }
}

function drawBoard() {
  const c = document.createElement('canvas')
  c.width = 768; c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#6f5236'; ctx.fillRect(0, 0, 768, 512)
  ctx.fillStyle = '#8b6b48'; ctx.fillRect(14, 14, 740, 484)
  const rand = mulberry32(501)
  const photos = []
  for (let i = 0; i < 7; i++) {
    const x = 40 + (i % 4) * 175 + rand() * 20
    const y = 40 + Math.floor(i / 4) * 190 + rand() * 15
    const w = 120 + rand() * 30, h = 90 + rand() * 25
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate((rand() - 0.5) * 0.16); ctx.translate(-w / 2, -h / 2)
    ctx.fillStyle = '#d6cbb2'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = i % 3 === 0 ? '#6e5b49' : '#3c3a38'; ctx.fillRect(8, 8, w - 16, h - 28)
    // silhouette
    ctx.fillStyle = 'rgba(12,10,8,.85)'
    ctx.beginPath(); ctx.arc(w / 2, h * 0.42, 12, 0, Math.PI * 2); ctx.fill()
    ctx.fillRect(w / 2 - 18, h * 0.52, 36, h * 0.32)
    if (i === 3) {
      ctx.fillStyle = '#c9b58a'; ctx.font = 'bold 10px monospace'; ctx.fillText('NO MIRES', 14, h - 12)
    }
    if (i === 5) {
      ctx.fillStyle = '#e8e0cc'; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, 9, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
    photos.push({ x, y, w, h })
  }
  // red string
  ctx.strokeStyle = 'rgba(150,20,20,.8)'; ctx.lineWidth = 3
  for (let i = 0; i < photos.length - 1; i++) {
    const a = photos[i], b = photos[i + 1]
    ctx.beginPath(); ctx.moveTo(a.x + a.w / 2, a.y + a.h / 2); ctx.lineTo(b.x + b.w / 2, b.y + b.h / 2); ctx.stroke()
  }
  ctx.fillStyle = '#4a2b1e'
  ctx.font = 'bold 26px "Courier New", monospace'
  ctx.fillText('TURNO NOCHE', 490, 470)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function addDust(parent, count = 260, area = [11, 4.2, 10]) {
  const geo = new THREE.BufferGeometry()
  const arr = new Float32Array(count * 3)
  const rand = mulberry32(611)
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (rand() - 0.5) * area[0]
    arr[i * 3 + 1] = rand() * area[1]
    arr[i * 3 + 2] = (rand() - 0.5) * area[2]
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  const mat = new THREE.PointsMaterial({
    color: 0xffd9a0, size: 0.018, transparent: true, opacity: 0.4,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  })
  const points = new THREE.Points(geo, mat)
  parent.add(points)
  return points
}

function buildOffice(scene) {
  const office = new THREE.Group()
  scene.add(office)
  const floorTex = grungeTexture('#443a2d', { seed: 601, repeat: [4, 4], scale: 0.5 })
  const wallTex = grungeTexture('#7e7156', { seed: 602, repeat: [3, 1.4], scale: 0.7 })
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.86, metalness: 0.05 })
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 })
  addPlane(office, 13, 12, floorMat, [0, 0, 0.5], [-Math.PI / 2, 0, 0])
  // back wall
  addBox(office, new THREE.BoxGeometry(13, 4.4, 0.2), wallMat, [0, 2.2, 6.1])
  // side walls with door openings
  const wallPiece = (x, z, len, rotY = 0) => addBox(office, new THREE.BoxGeometry(0.2, 4.4, len), wallMat, [x, 2.2, z], [0, rotY, 0])
  // left wall x=-6.5, opening z in [-0.3, 1.7]
  wallPiece(-6.5, -3.05, 5.5)
  wallPiece(-6.5, 3.85, 4.3)
  addBox(office, new THREE.BoxGeometry(0.2, 1.2, 2.2), wallMat, [-6.5, 3.8, 0.7])
  // right wall
  wallPiece(6.5, -3.05, 5.5)
  wallPiece(6.5, 3.85, 4.3)
  addBox(office, new THREE.BoxGeometry(0.2, 1.2, 2.2), wallMat, [6.5, 3.8, 0.7])
  // front wall with hall opening
  addBox(office, new THREE.BoxGeometry(4.2, 4.4, 0.2), wallMat, [-4.4, 2.2, -5])
  addBox(office, new THREE.BoxGeometry(4.2, 4.4, 0.2), wallMat, [4.4, 2.2, -5])
  addBox(office, new THREE.BoxGeometry(4.6, 1.2, 0.2), wallMat, [0, 3.8, -5])
  // ceiling
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x4b453a, roughness: 0.96 })
  addBox(office, new THREE.BoxGeometry(13, 0.16, 11.2), ceilMat, [0, 4.32, 0.5], [0, 0, 0], false)
  // baseboards
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x30261b, roughness: 0.8 })
  addBox(office, new THREE.BoxGeometry(13, 0.22, 0.1), baseMat, [0, 0.11, 5.99])
  for (const s of [-1, 1]) {
    addBox(office, new THREE.BoxGeometry(0.1, 0.22, 10.5), baseMat, [s * 6.4, 0.11, 0.6])
  }
  // floor grime / checkered rug at hall entrance
  const rugTex = checkerTexture(603, '#b8ab88', '#4e2b25', [2, 2])
  addPlane(office, 3.8, 4.2, new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.98 }), [0, 0.012, -2.5], [-Math.PI / 2, 0, 0])
  // floor safety arrow near desk
  const arrow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.MeshStandardMaterial({ map: floorArrowTexture(), transparent: true, roughness: 0.9, opacity: 0.55 })
  )
  arrow.rotation.x = -Math.PI / 2
  arrow.rotation.z = Math.PI
  arrow.position.set(-3.8, 0.015, -1.3)
  office.add(arrow)

  // ceiling light
  const ceilLight = addFluorescent(office, [0, 4.16, 0.7], 0xffd6a0, 22, 16, true)
  // desk lamp
  const lampGroup = new THREE.Group()
  lampGroup.position.set(-2.7, 1.06, 2.45)
  office.add(lampGroup)
  addBox(lampGroup, new THREE.CylinderGeometry(0.15, 0.18, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x2a221b, metalness: 0.6, roughness: 0.5 }), [0, 0, 0])
  addBox(lampGroup, new THREE.CylinderGeometry(0.018, 0.018, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x30241a, metalness: 0.7, roughness: 0.4 }), [0, 0.34, 0])
  const shade = addBox(lampGroup, new THREE.ConeGeometry(0.24, 0.26, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x7d2a1e, side: THREE.DoubleSide, roughness: 0.72 }), [0, 0.74, 0], [0.25, 0, 0.15])
  const deskLight = new THREE.PointLight(0xffaf62, 3.2, 5.5, 2)
  deskLight.position.set(-2.7, 1.78, 2.4)
  office.add(deskLight)

  // red door lamps
  const redLights = []
  for (const s of [-1, 1]) {
    const g = new THREE.Group()
    g.position.set(s * 6.25, 3.15, 0.7)
    office.add(g)
    addBox(g, new THREE.BoxGeometry(0.16, 0.34, 0.16), new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: 0.6 }), [0, 0, 0], [0, 0, 0], false)
    addBox(g, new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: 0xff2c1a, emissive: 0xff1a0e, emissiveIntensity: 2.5 }), [0, 0.12, 0], [0, 0, 0], false)
    const l = new THREE.PointLight(0xff2a14, 2.4, 3.2, 2)
    l.position.set(s * 5.9, 3.1, 0.7)
    office.add(l)
    redLights.push(l)
  }
  // hall exit sign
  addSign(office, 'SALIDA', 1.25, 0.36, [0, 3.52, -5.13], 0, { bg: '#0f2a17', color: '#b7ffcb', border: '#2f8a4c' })

  // === desk ===
  const desk = new THREE.Group()
  desk.position.set(0, 0, 2.35)
  office.add(desk)
  const deskWood = new THREE.MeshStandardMaterial({ map: woodTexture(604, '#4a2b16', [1, 1]), roughness: 0.65, metalness: 0.05 })
  addBox(desk, new THREE.BoxGeometry(5.1, 0.09, 1.5), deskWood, [0, 1.02, 0])
  addBox(desk, new THREE.BoxGeometry(5.1, 0.92, 0.09), deskWood, [0, 0.55, 0.72])
  for (const s of [-1, 1]) {
    addBox(desk, new THREE.BoxGeometry(0.08, 0.98, 1.4), new THREE.MeshStandardMaterial({ color: 0x211a14, roughness: 0.72, metalness: 0.2 }), [s * 2.45, 0.52, 0])
  }
  // desk edge trim
  addBox(desk, new THREE.BoxGeometry(5.12, 0.05, 0.08), new THREE.MeshStandardMaterial({ color: 0x2c1c0f, roughness: 0.6 }), [0, 0.99, 0.76])

  // CRT monitor
  const monitor = new THREE.Group()
  monitor.position.set(-1.5, 1.07, -0.15)
  monitor.rotation.y = 0.14
  desk.add(monitor)
  const plastic = new THREE.MeshStandardMaterial({ color: 0x8a806b, roughness: 0.55, metalness: 0.08 })
  addBox(monitor, new THREE.BoxGeometry(0.2, 0.08, 0.28), plastic, [0, 0.03, 0])
  addBox(monitor, new THREE.BoxGeometry(0.13, 0.24, 0.13), plastic, [0, 0.17, -0.02])
  const crt = addBox(monitor, new THREE.BoxGeometry(1.04, 0.78, 0.66), plastic, [0, 0.66, 0])
  const scrTex = screenTexture()
  const screenMat = new THREE.MeshStandardMaterial({
    map: scrTex, emissive: 0x7cffb0, emissiveMap: scrTex, emissiveIntensity: 0.62, roughness: 0.2
  })
  addPlane(monitor, 0.83, 0.6, screenMat, [0, 0.67, 0.337])
  addPlane(monitor, 0.89, 0.66, new THREE.MeshStandardMaterial({ color: 0x141410, roughness: 0.2, metalness: 0.1 }), [0, 0.67, 0.331], [0, 0, 0])
  // screen bezel glow
  const screenLight = new THREE.PointLight(0x6dffac, 1.2, 2.4, 2)
  screenLight.position.set(-1.5, 1.75, 2.7)
  office.add(screenLight)
  // keyboard
  const keyboard = new THREE.Group()
  keyboard.position.set(-1.2, 1.075, 0.72)
  desk.add(keyboard)
  addBox(keyboard, new THREE.BoxGeometry(0.8, 0.045, 0.3), new THREE.MeshStandardMaterial({ color: 0x3d3932, roughness: 0.7 }), [0, 0, 0])
  for (let i = 0; i < 15; i++) {
    addBox(keyboard, new THREE.BoxGeometry(0.04, 0.015, 0.045), new THREE.MeshStandardMaterial({ color: 0x6d675b, roughness: 0.6 }), [-0.34 + (i % 5) * 0.17, 0.03, -0.08 + Math.floor(i / 5) * 0.08], [0, 0, 0], false)
  }
  // mouse
  const mouse = new THREE.Group()
  mouse.position.set(-0.38, 1.075, 0.78)
  desk.add(mouse)
  addBox(mouse, new THREE.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3d3932, roughness: 0.6 }), [0, 0.02, 0], [Math.PI / 2, 0, 0], [1.15, 1.5, 0.6])
  // desk fan
  const fan = new THREE.Group()
  fan.position.set(1.72, 1.07, 0.05)
  desk.add(fan)
  addBox(fan, new THREE.CylinderGeometry(0.18, 0.22, 0.06, 18), new THREE.MeshStandardMaterial({ color: 0x3b3a34, metalness: 0.6, roughness: 0.4 }), [0, 0.03, 0])
  addBox(fan, new THREE.CylinderGeometry(0.025, 0.03, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0x4a4840, metalness: 0.7, roughness: 0.35 }), [0, 0.23, 0])
  const fanHead = new THREE.Group()
  fanHead.position.set(0, 0.48, 0)
  fanHead.rotation.y = -0.18
  fan.add(fanHead)
  addBox(fanHead, new THREE.CylinderGeometry(0.09, 0.1, 0.16, 14), new THREE.MeshStandardMaterial({ color: 0x3b3a34, metalness: 0.65, roughness: 0.35 }), [0, 0, -0.13], [Math.PI / 2, 0, 0])
  const blades = new THREE.Group()
  blades.position.z = 0.04
  fanHead.add(blades)
  for (let i = 0; i < 3; i++) {
    const blade = addBox(blades, new THREE.BoxGeometry(0.28, 0.1, 0.018), new THREE.MeshStandardMaterial({ color: 0x8f8877, metalness: 0.45, roughness: 0.4 }), [0, 0, 0], [0, 0, i * Math.PI * 2 / 3], [1, 1, 1])
    blade.position.set(Math.cos(i * Math.PI * 2 / 3) * 0.11, Math.sin(i * Math.PI * 2 / 3) * 0.11, 0)
  }
  const cageMat = new THREE.MeshStandardMaterial({ color: 0x6b675a, metalness: 0.65, roughness: 0.4, wireframe: true })
  for (const r of [0.3, 0.22]) {
    addBox(fanHead, new THREE.TorusGeometry(r, 0.006, 4, 28), cageMat, [0, 0, 0.07], [0, 0, 0], [1, 1, 1])
  }
  addBox(fanHead, new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), cageMat, [0, 0, 0.07], [0, 0, 0])
  addBox(fanHead, new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), cageMat, [0, 0, 0.07], [0, 0, Math.PI / 2])
  // phone
  const phone = new THREE.Group()
  phone.position.set(2.1, 1.06, 0.48)
  desk.add(phone)
  const phoneMat = new THREE.MeshStandardMaterial({ color: 0x2a2824, roughness: 0.55 })
  addBox(phone, new THREE.BoxGeometry(0.34, 0.12, 0.24), phoneMat, [0, 0.06, 0])
  addBox(phone, new THREE.BoxGeometry(0.36, 0.06, 0.1), phoneMat, [0, 0.16, -0.02])
  addBox(phone, new THREE.CylinderGeometry(0.11, 0.11, 0.05, 18), phoneMat, [0, 0.09, 0.01], [Math.PI / 2, 0, 0], [1, 1, 0.11])
  tube(office, [[2.1, 1.12, 2.83], [1.75, 0.6, 3.1], [1.4, 0.02, 2.9], [0.8, 0.02, 2.3]], 0.012, 0x2b2620)
  // papers & mug & pizza
  const papers = new THREE.Group()
  papers.position.set(0.38, 1.07, 0.58)
  desk.add(papers)
  for (let i = 0; i < 4; i++) {
    addBox(papers, new THREE.BoxGeometry(0.32, 0.004, 0.42), new THREE.MeshStandardMaterial({ color: 0xd9cfb7, roughness: 0.95 }), [i * 0.008, i * 0.006, 0], [0, (i - 1.5) * 0.08, 0], [1, 1, 1])
  }
  const mug = new THREE.Group()
  mug.position.set(0.75, 1.07, 0.38)
  desk.add(mug)
  addBox(mug, new THREE.CylinderGeometry(0.09, 0.08, 0.18, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xc9bd9f, roughness: 0.8, side: THREE.DoubleSide }), [0, 0.09, 0])
  addBox(mug, new THREE.TorusGeometry(0.07, 0.015, 6, 14), new THREE.MeshStandardMaterial({ color: 0xc9bd9f, roughness: 0.8 }), [0.09, 0.1, 0], [0, Math.PI / 2, 0])
  const pizza = new THREE.Group()
  pizza.position.set(2.4, 1.07, 0.7)
  desk.add(pizza)
  addBox(pizza, new THREE.BoxGeometry(0.56, 0.06, 0.56), new THREE.MeshStandardMaterial({ map: grungeTexture('#a5875d', { seed: 606, repeat: [1, 1] }), roughness: 0.9 }), [0, 0.03, 0])
  addBox(pizza, new THREE.CylinderGeometry(0.22, 0.22, 0.025, 18), new THREE.MeshStandardMaterial({ color: 0xc58a3c, roughness: 0.8 }), [0, 0.07, 0])
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2
    addBox(pizza, new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), new THREE.MeshStandardMaterial({ color: 0x8e1e18, roughness: 0.7 }), [Math.cos(a) * 0.12, 0.09, Math.sin(a) * 0.12], [0, 0, 0], false)
  }

  // cables
  tube(office, [[-1.6, 1.05, 2.7], [-1.7, 0.9, 3.2], [-1.2, 0.02, 3.6], [0.2, 0.02, 4.6]], 0.018, 0x1b1712)
  tube(office, [[1.9, 1.05, 2.7], [2.3, 0.5, 3.3], [3.2, 0.02, 3.5], [4.9, 0.02, 2.2]], 0.016, 0x211b15)
  tube(office, [[-3.3, 0.02, -4.2], [-3.8, 0.02, -2.2], [-3.2, 0.02, -0.4], [-2.4, 0.02, 0.3]], 0.017, 0x1c1710)
  tube(office, [[-5.9, 4.1, -4.6], [-4.2, 4.16, -2.8], [-2.6, 4.16, -1.4], [-1.2, 4.16, 0.2]], 0.022, 0x2a241c)
  // pipes on ceiling
  for (let i = 0; i < 2; i++) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 12.4, 10), new THREE.MeshStandardMaterial({ color: 0x3b3932, metalness: 0.7, roughness: 0.4 }))
    pipe.rotation.z = Math.PI / 2
    pipe.position.set(0, 4.12, -3.5 + i * 1.8)
    office.add(pipe)
  }

  // posters and drawings
  placePoster(office, posterTexture({
    title: "ALFREDO'S PIZZA", sub: '¡VEN A COMER CON TU TÍO!\nFELIZ CUMPLEAÑOS, CAMPEÓN', color: '#a3221c', bg: '#e4d6b4', seed: 607
  }), 1.45, 1.8, [-4.65, 2.55, -5.13], 0, 0.02)
  placePoster(office, posterTexture({
    title: 'NO TE QUEDES', sub: 'EL TURNO TERMINA A LAS 6:00', color: '#5b1512', bg: '#cbbd9e', seed: 608, creepy: true
  }), 1.15, 1.45, [4.7, 2.35, -5.13], 0, -0.03)
  placePoster(office, drawingTexture(609, 'MI TIO ME MIRA', '#a52520'), 0.9, 1.2, [-6.38, 1.85, -1.8], Math.PI / 2, 0.04)
  placePoster(office, drawingTexture(610, 'NO DORMIR', '#31528d'), 0.8, 1.05, [6.38, 1.7, -1.4], -Math.PI / 2, -0.04)
  placePoster(office, drawingTexture(611, 'EL SE LLAMA FRANCO', '#5d3d79'), 0.78, 1.02, [6.38, 1.75, 2.3], -Math.PI / 2, 0.02)
  // bulletin board
  const boardTex = drawBoard()
  placePoster(office, boardTex, 2.2, 1.46, [6.35, 2.55, 2.9], -Math.PI / 2, 0.01)
  // clock
  const clock = makeClockTexture()
  const clockMesh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshStandardMaterial({ map: clock.texture, roughness: 0.7 }))
  clockMesh.position.set(-6.36, 3.35, 2.9)
  clockMesh.rotation.y = Math.PI / 2
  office.add(clockMesh)

  // chair
  const chair = new THREE.Group()
  chair.position.set(4.9, 0, 4.7)
  chair.rotation.y = 0.55
  office.add(chair)
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x2e2a25, roughness: 0.8 })
  addBox(chair, new THREE.BoxGeometry(0.62, 0.12, 0.62), chairMat, [0, 0.54, 0])
  addBox(chair, new THREE.BoxGeometry(0.62, 0.9, 0.12), chairMat, [0, 1.05, -0.27])
  addBox(chair, new THREE.CylinderGeometry(0.05, 0.06, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0x1f1c18, metalness: 0.7, roughness: 0.4 }), [0, 0.28, 0])
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2
    const leg = addBox(chair, new THREE.BoxGeometry(0.04, 0.04, 0.42), new THREE.MeshStandardMaterial({ color: 0x1f1c18, metalness: 0.7, roughness: 0.4 }), [Math.cos(a) * 0.21, 0.06, Math.sin(a) * 0.21], [0, -a, 0])
  }

  // wall sconce near back
  addBox(office, new THREE.BoxGeometry(0.5, 0.04, 0.1), new THREE.MeshStandardMaterial({ color: 0x302820 }), [0, 3.6, 5.97])
  // mop bucket
  const bucket = new THREE.Group()
  bucket.position.set(5.35, 0, 4.9)
  office.add(bucket)
  addBox(bucket, new THREE.CylinderGeometry(0.22, 0.18, 0.35, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a7a3a, metalness: 0.3, roughness: 0.7, side: THREE.DoubleSide }), [0, 0.18, 0])
  addBox(bucket, new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0x5c4a2c, roughness: 0.9 }), [0.15, 0.85, 0], [0.2, 0, 0.2])
  addBox(bucket, new THREE.ConeGeometry(0.18, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x8a8770, roughness: 0.95 }), [0.2, 1.45, 0], [0.2, 0, 0.2], [1, 1, 0.3])

  // dust
  const dust = addDust(office, 300, [12, 4.1, 10])
  dust.position.set(0, 0, 1)

  // ambient
  const ambient = new THREE.AmbientLight(0x4a4030, 0.7)
  office.add(ambient)
  const hallGlow = new THREE.PointLight(0xff8a50, 3.5, 10, 2)
  hallGlow.position.set(0, 2.6, -8)
  office.add(hallGlow)

  return { office, fanBlades: blades, ceilingLight: ceilLight, deskLight, redLights, clock, dust, screenMat, fanHead }
}

function buildHall(scene) {
  const group = new THREE.Group()
  scene.add(group)
  const floorTex = checkerTexture(701, '#a89c7d', '#4b2a25', [2, 8])
  const wallTex = grungeTexture('#665b48', { seed: 702, repeat: [4, 1], scale: 0.7 })
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.92 })
  addPlane(group, 7.2, 18, floorMat, [0, 0, -14], [-Math.PI / 2, 0, 0])
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 })
  for (const s of [-1, 1]) {
    addBox(group, new THREE.BoxGeometry(0.18, 4.2, 18), wallMat, [s * 3.6, 2.1, -14])
    addBox(group, new THREE.BoxGeometry(0.11, 4.2, 0.11), new THREE.MeshStandardMaterial({ color: 0x2e2319 }), [s * 3.55, 2.1, -5.05])
  }
  addBox(group, new THREE.BoxGeometry(7.2, 0.16, 18), new THREE.MeshStandardMaterial({ color: 0x373229, roughness: 0.95 }), [0, 4.22, -14], [0, 0, 0], false)
  // ceiling lights
  const hallFluor = []
  for (const z of [-7.5, -13.5, -19]) {
    const f = addFluorescent(group, [0, 4.08, z], 0xffc98e, 6, 10, false)
    hallFluor.push(f)
  }
  // doors along hall
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = -8 - i * 3.5
      const door = addBox(group, new THREE.BoxGeometry(0.06, 2.5, 1.15), new THREE.MeshStandardMaterial({ map: woodTexture(703 + i, '#3f2415', [1, 1]), roughness: 0.75 }), [s * 3.52, 1.25, z])
      addBox(group, new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb49a55, metalness: 0.8, roughness: 0.3 }), [s * 3.46, 1.1, z + 0.4])
      addSign(group, i === 1 ? 'NO ENTRAR' : i === 0 ? 'ESCENARIO' : 'COCINA', 0.9, 0.2, [s * 3.45, 2.65, z], s * -Math.PI / 2, { bg: '#28211a', color: '#d8c79d', border: '#6d5c3d' })
    }
  }
  placePoster(group, posterTexture({ title: 'SONRÍE', sub: 'ESTÁS EN CASA', color: '#7b1a16', bg: '#c7b996', seed: 704, creepy: true }), 1.3, 1.6, [-3.48, 2.35, -16.2], Math.PI / 2, 0.02)
  placePoster(group, posterTexture({ title: 'FRANCO', sub: 'NO EXISTE — NO LO BUSQUES', color: '#4a2f63', bg: '#b7ac95', seed: 705, creepy: true }), 1.1, 1.4, [3.48, 2.3, -11.3], -Math.PI / 2, -0.02)
  // far end wall with exit
  addBox(group, new THREE.BoxGeometry(7.2, 4.2, 0.18), wallMat, [0, 2.1, -23])
  addSign(group, 'SALIDA', 1.5, 0.42, [0, 2.85, -22.9], 0, { bg: '#0d2a17', color: '#a8ffc2', border: '#2c934e' })
  // security camera in hall
  const camBody = addBox(group, new THREE.BoxGeometry(0.28, 0.2, 0.5), new THREE.MeshStandardMaterial({ color: 0x282724, metalness: 0.4, roughness: 0.5 }), [0, 3.82, -20.2], [0.22, 0, 0])
  addBox(group, new THREE.CylinderGeometry(0.06, 0.08, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0x161512 }), [0, 3.72, -20.02], [Math.PI / 2.4, 0, 0])
  addBox(group, new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), [0.1, 3.78, -20.0])
  // cart, chair, wires
  const cart = new THREE.Group()
  cart.position.set(-2.3, 0, -18.2)
  group.add(cart)
  addBox(cart, new THREE.BoxGeometry(0.9, 0.05, 0.6), new THREE.MeshStandardMaterial({ color: 0x5a5040, metalness: 0.4, roughness: 0.5 }), [0, 0.65, 0])
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(cart, new THREE.BoxGeometry(0.04, 0.65, 0.04), new THREE.MeshStandardMaterial({ color: 0x3c3830, metalness: 0.6 }), [sx * 0.38, 0.33, sz * 0.24])
  }
  addBox(cart, new THREE.BoxGeometry(0.4, 0.3, 0.3), new THREE.MeshStandardMaterial({ map: grungeTexture('#8a704b', { seed: 706, repeat: [1, 1] }) }), [0, 0.82, 0])
  tube(group, [[-3.4, 4.05, -7], [-2.2, 3.95, -9], [-1, 3.98, -11], [0.2, 4.05, -13]], 0.02, 0x1b1710)
  // floor arrow
  const arrow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: floorArrowTexture(), transparent: true, opacity: 0.4, roughness: 0.9 }))
  arrow.rotation.x = -Math.PI / 2
  arrow.rotation.z = Math.PI
  arrow.position.set(0, 0.012, -12)
  group.add(arrow)
  return { group, hallFluor, cameraBody: camBody }
}

function buildStage(scene, def) {
  const group = new THREE.Group()
  group.position.set(...def.offset)
  scene.add(group)
  const shell = makeShell(group, {
    w: 16, d: 13, h: 5.6,
    floorTex: checkerTexture(801, '#b2a57f', '#3f2721', [3, 2]),
    wallTex: grungeTexture('#6d5742', { seed: 802, repeat: [4, 1.2], scale: 0.8 }),
    ceilColor: 0x201a16
  })
  // stage platform
  const stage = new THREE.Group()
  stage.position.set(0, 0, -3.2)
  group.add(stage)
  const stageMat = new THREE.MeshStandardMaterial({ map: woodTexture(803, '#3a2112', [2, 1]), roughness: 0.7 })
  addBox(stage, new THREE.BoxGeometry(12, 0.5, 4.2), stageMat, [0, 0.25, 0])
  addBox(stage, new THREE.BoxGeometry(12, 0.12, 4.2), new THREE.MeshStandardMaterial({ color: 0x6d4a2a, roughness: 0.6 }), [0, 0.52, 0])
  // red curtain
  const curtainMat = new THREE.MeshStandardMaterial({ map: grungeTexture('#731a1d', { seed: 804, repeat: [2, 1], scale: 0.6 }), roughness: 0.98 })
  for (let i = 0; i < 16; i++) {
    const c = addBox(group, new THREE.CylinderGeometry(0.18, 0.24, 4.8, 8), curtainMat, [-7.2 + i * 0.95, 2.7, -5.4], [0, 0, 0], false)
    c.scale.x = 0.6
  }
  addBox(group, new THREE.BoxGeometry(15.2, 0.3, 0.38), new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.7 }), [0, 5.05, -5.2])
  // star sign
  addSign(group, "ALFREDO'S", 4.4, 0.9, [0, 4.35, -5.15], 0, { bg: '#5a1412', color: '#f0cd7a', border: '#d0a24b', w: 1200, h: 260 })
  // spotlights
  const spot = new THREE.SpotLight(0xffd9a0, 80, 22, 0.45, 0.55, 1.5)
  spot.position.set(4.5, 5.2, 4.5)
  spot.target.position.set(0, 1.3, -2.5)
  group.add(spot, spot.target)
  const spot2 = new THREE.SpotLight(0xff6a4a, 45, 18, 0.4, 0.6, 1.5)
  spot2.position.set(-5, 4.8, 4)
  spot2.target.position.set(-1.5, 1.4, -2)
  group.add(spot2, spot2.target)
  // drums, speakers, mic
  const speakerMat = new THREE.MeshStandardMaterial({ color: 0x1d1a16, roughness: 0.8 })
  for (const s of [-1, 1]) {
    const sp = addBox(group, new THREE.BoxGeometry(1.2, 1.7, 1), speakerMat, [s * 6.1, 1.35, -3.3], [0, s * 0.12, 0])
    addBox(group, new THREE.CylinderGeometry(0.33, 0.33, 0.04, 18), new THREE.MeshStandardMaterial({ color: 0x3e3a33, metalness: 0.2, roughness: 0.9 }), [s * 6.1, 1.55, -2.78], [Math.PI / 2, 0, 0])
    addBox(group, new THREE.CylinderGeometry(0.19, 0.19, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0x3e3a33, metalness: 0.2, roughness: 0.9 }), [s * 6.1, 1.12, -2.78], [Math.PI / 2, 0, 0])
  }
  const drum = addBox(group, new THREE.CylinderGeometry(0.65, 0.65, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xe0d6bf, roughness: 0.55 }), [3.6, 1.0, -2.3], [0, 0, 0], [1, 1, 1])
  addBox(group, new THREE.CylinderGeometry(0.66, 0.66, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0x8e1d1c, roughness: 0.7 }), [3.6, 1.27, -2.3])
  addBox(group, new THREE.CylinderGeometry(0.67, 0.67, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x8e1d1c, roughness: 0.7 }), [3.6, 1.01, -2.3])
  addBox(group, new THREE.CylinderGeometry(0.012, 0.012, 2.1, 6), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, metalness: 0.8, roughness: 0.3 }), [-3.4, 1.6, -1.6], [0.1, 0, 0])
  addBox(group, new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6 }), [-3.4, 2.7, -1.6])
  // tables in front
  addTable(group, -4.3, 1.8, 0.8, 2)
  addTable(group, 4.5, 2.1, 0.9, 3)
  // balloons
  addBalloon(group, -6.4, 3.4, 0.8, 0x9c1e1c)
  addBalloon(group, 6.3, 3.6, 1.4, 0xd8b34e)
  addStringLights(group, 4.3, 5.6, 13, 16, 0xffd27a)
  // confetti
  const rand = mulberry32(805)
  for (let i = 0; i < 50; i++) {
    const conf = addBox(group, new THREE.BoxGeometry(0.05, 0.012, 0.03), new THREE.MeshStandardMaterial({ color: rand() > 0.5 ? 0xc02a24 : 0xe0b948, roughness: 0.8 }), [(rand() - 0.5) * 13, 0.03, (rand() - 0.5) * 9], [0, rand() * Math.PI, 0], false)
  }
  return { group, shell, stage, spot, spot2 }
}

function buildDining(scene, def) {
  const group = new THREE.Group()
  group.position.set(...def.offset)
  scene.add(group)
  const shell = makeShell(group, {
    w: 17, d: 14, h: 5,
    floorTex: checkerTexture(901, '#c4b58d', '#542d26', [4, 4]),
    wallTex: grungeTexture('#77664e', { seed: 902, repeat: [4, 1.2], scale: 0.8 }),
    ceilColor: 0x241f1a
  })
  // tables
  const layout = [[-4.5, 2.2], [0, 2.7], [4.4, 2.1], [-3.8, -2.2], [1.1, -1.9], [5, -2.4], [-6.5, 0.2]]
  layout.forEach(([x, z], i) => {
    addTable(group, x, z, 0.78 + (i % 2) * 0.1, i + 2)
    addChair(group, x + 1.1, z, -Math.PI / 2)
    addChair(group, x - 1.1, z, Math.PI / 2)
    if (i % 2 === 0) addChair(group, x, z + 1.15, Math.PI)
  })
  // banner
  addSign(group, '¡FELIZ CUMPLEAÑOS!', 5.8, 0.9, [0, 3.95, -6.85], 0, { bg: '#7f1b18', color: '#f3d583', border: '#d8a84c', w: 1200, h: 240 })
  // murals / posters
  placePoster(group, posterTexture({ title: 'ALFREDO', sub: 'EL TÍO QUE SIEMPRE ESTÁ', color: '#98231d', bg: '#ddd0ad', seed: 903 }), 1.7, 2.1, [-8.38, 2.55, -1.6], Math.PI / 2, 0.02)
  placePoster(group, drawingTexture(904, 'MI FAMILIA', '#c0362a'), 1.1, 1.4, [8.38, 2.2, 0.7], -Math.PI / 2, -0.03)
  placePoster(group, drawingTexture(905, 'FRANCO NO ES REAL', '#4b2d70'), 1, 1.3, [8.38, 2.15, -2.9], -Math.PI / 2, 0.03)
  // string lights
  addStringLights(group, 4.25, -3.2, 13, 18, 0xffdd9a)
  addStringLights(group, 4.2, 3.8, 12, 16, 0xffc766)
  // balloons
  for (let i = 0; i < 8; i++) {
    addBalloon(group, -7 + i * 2, 2.7 + (i % 3) * 0.4, -5.4 + (i % 2) * 0.8, [0xa22620, 0xd9b64b, 0x7a4c8b][i % 3])
  }
  // cake on center table
  const cake = new THREE.Group()
  cake.position.set(0, 0.84, 2.7)
  group.add(cake)
  addBox(cake, new THREE.CylinderGeometry(0.3, 0.32, 0.28, 20), new THREE.MeshStandardMaterial({ color: 0xd9c7a2, roughness: 0.85 }), [0, 0.14, 0])
  addBox(cake, new THREE.CylinderGeometry(0.3, 0.3, 0.09, 20), new THREE.MeshStandardMaterial({ color: 0x8a1d1c, roughness: 0.8 }), [0, 0.3, 0])
  for (let i = 0; i < 3; i++) addBox(cake, new THREE.CylinderGeometry(0.012, 0.012, 0.17, 6), new THREE.MeshStandardMaterial({ color: 0xe7d7b1 }), [-0.1 + i * 0.1, 0.43, 0])
  // chandelier / hanging lights
  for (const [x, z] of [[-4, -1], [4, -1], [0, 4]]) {
    addHangingBulb(group, [x, 3.5, z], 0xffd18a, 0.08)
  }
  const light = new THREE.PointLight(0xffc98c, 11, 16, 2)
  light.position.set(0, 3.7, 1)
  group.add(light)
  const light2 = new THREE.PointLight(0xff8a5c, 6, 12, 2)
  light2.position.set(-6, 3.2, -4)
  group.add(light2)
  return { group, shell }
}

function buildKitchen(scene, def) {
  const group = new THREE.Group()
  group.position.set(...def.offset)
  scene.add(group)
  const shell = makeShell(group, {
    w: 13, d: 11, h: 4.5,
    floorTex: tileTexture(1001, '#8b8a7f', [4, 4]),
    wallTex: tileTexture(1002, '#a5a397', [3, 2]),
    ceilColor: 0x262420
  })
  // counters along left and back
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x6d6c63, metalness: 0.35, roughness: 0.55 })
  const topMat = new THREE.MeshStandardMaterial({ color: 0xb7b4a5, metalness: 0.55, roughness: 0.3 })
  addBox(group, new THREE.BoxGeometry(1.1, 1.0, 8.4), counterMat, [-5.4, 0.5, -0.2])
  addBox(group, new THREE.BoxGeometry(1.2, 0.1, 8.5), topMat, [-5.4, 1.05, -0.2])
  addBox(group, new THREE.BoxGeometry(8, 1.0, 1.1), counterMat, [0.4, 0.5, -4.8])
  addBox(group, new THREE.BoxGeometry(8.2, 0.1, 1.2), topMat, [0.4, 1.05, -4.8])
  // sink
  addBox(group, new THREE.BoxGeometry(0.8, 0.1, 0.7), new THREE.MeshStandardMaterial({ color: 0x5b5c58, metalness: 0.8, roughness: 0.3 }), [-5.35, 1.12, 0.8])
  addBox(group, new THREE.CylinderGeometry(0.028, 0.028, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0x9a9c95, metalness: 0.9, roughness: 0.2 }), [-5.35, 1.34, 0.8], [0, 0, 0.3])
  // stove and pots
  addBox(group, new THREE.BoxGeometry(2.1, 0.1, 1.0), new THREE.MeshStandardMaterial({ color: 0x2a2926, metalness: 0.7, roughness: 0.4 }), [2.8, 1.08, -4.8])
  for (let i = 0; i < 4; i++) {
    addBox(group, new THREE.CylinderGeometry(0.14, 0.16, 0.2, 14), new THREE.MeshStandardMaterial({ color: 0x4a4843, metalness: 0.8, roughness: 0.35 }), [2.1 + i * 0.46, 1.2, -4.8])
  }
  // hanging pots
  for (let i = 0; i < 5; i++) {
    const x = -3.5 + i * 1.1
    addBox(group, new THREE.CylinderGeometry(0.006, 0.006, 1.0, 4), new THREE.MeshStandardMaterial({ color: 0x24211c }), [x, 3.4, -2.5])
    addBox(group, new THREE.CylinderGeometry(0.15, 0.13, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0x55524b, metalness: 0.75, roughness: 0.35 }), [x, 2.8, -2.5], [0.1, 0, 0.1])
  }
  // fridge
  const fridge = addBox(group, new THREE.BoxGeometry(1.7, 2.6, 1.1), new THREE.MeshStandardMaterial({ map: metalTexture(1003, '#8b8d88', [1, 1]), metalness: 0.55, roughness: 0.45 }), [4.9, 1.3, -1.6])
  addBox(group, new THREE.BoxGeometry(0.06, 0.7, 0.08), new THREE.MeshStandardMaterial({ color: 0x24231f, metalness: 0.7 }), [3.98, 1.7, -1.3])
  addBox(group, new THREE.BoxGeometry(0.5, 0.7, 0.04), new THREE.MeshStandardMaterial({ color: 0x777a70, roughness: 0.8 }), [4.9, 1.9, -1.03])
  // boxes & cans
  for (let i = 0; i < 6; i++) {
    addBox(group, new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x8e3124 : 0x6d7652, roughness: 0.6 }), [-5.35, 1.22, -3.1 + i * 0.36], [0, 0, 0], false)
  }
  // "NO ENTRAR" sign
  addSign(group, 'NO ENTRAR', 1.7, 0.45, [-5.25, 2.55, -4.7], Math.PI / 2, { bg: '#6e1714', color: '#f0d99f', border: '#c99d4d' })
  // mousetraps / rats? just stains
  addPlane(group, 2.2, 1.4, new THREE.MeshStandardMaterial({ map: grungeTexture('#1d1a14', { seed: 1004, repeat: [1, 1] }), transparent: true, opacity: 0.6, roughness: 0.95 }), [0.5, 0.01, 2.4], [-Math.PI / 2, 0, 0])
  // flickering fluorescent
  const fluor = addFluorescent(group, [0, 4.25, -0.5], 0xe6fff0, 9, 14, false)
  const light2 = new THREE.PointLight(0xffcf8f, 4, 8, 2)
  light2.position.set(-4, 2.2, 2)
  group.add(light2)
  return { group, shell, fluor }
}

function buildStorage(scene, def) {
  const group = new THREE.Group()
  group.position.set(...def.offset)
  scene.add(group)
  const shell = makeShell(group, {
    w: 13, d: 11, h: 4.4,
    floorTex: grungeTexture('#4b4336', { seed: 1101, repeat: [4, 4], scale: 0.7 }),
    wallTex: grungeTexture('#635947', { seed: 1102, repeat: [3, 1.2], scale: 0.8 }),
    ceilColor: 0x1d1a16
  })
  // shelving
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x3a342b, metalness: 0.55, roughness: 0.55 })
  for (const [x, z, rotY] of [[-5.6, 0.4, Math.PI / 2], [5.6, -0.8, -Math.PI / 2]]) {
    const shelf = new THREE.Group()
    shelf.position.set(x, 0, z)
    shelf.rotation.y = rotY
    group.add(shelf)
    for (let i = 0; i < 3; i++) addBox(shelf, new THREE.BoxGeometry(4.8, 0.08, 0.8), shelfMat, [0, 0.5 + i * 0.9, 0])
    for (const sx of [-1, 1]) addBox(shelf, new THREE.BoxGeometry(0.08, 3, 0.8), shelfMat, [sx * 2.35, 1.5, 0])
    // boxes
    const rand = mulberry32(1103 + x)
    for (let i = 0; i < 8; i++) {
      const w = 0.3 + rand() * 0.35
      addBox(shelf, new THREE.BoxGeometry(w, 0.28 + rand() * 0.3, 0.45), new THREE.MeshStandardMaterial({ map: grungeTexture(rand() > 0.5 ? '#8a704a' : '#6f5a40', { seed: Math.floor(rand() * 1000), repeat: [1, 1] }), roughness: 0.92 }), [-2 + (i % 4) * 1.15, 0.78 + Math.floor(i / 4) * 0.9 + 0.15, 0.03])
    }
  }
  // spare animatronic parts
  const parts = new THREE.Group()
  parts.position.set(0, 0, -1.5)
  group.add(parts)
  const endoMat = new THREE.MeshStandardMaterial({ color: 0x6f716a, metalness: 0.75, roughness: 0.4 })
  addBox(parts, new THREE.CylinderGeometry(0.05, 0.06, 1.6, 8), endoMat, [0, 1.0, 0])
  addBox(parts, new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8), endoMat, [0, 1.9, 0], [0, 0, Math.PI / 2])
  addBox(parts, new THREE.SphereGeometry(0.18, 16, 12), endoMat, [0, 2.35, 0], [0, 0, 0], [1, 0.8, 0.9])
  addBox(parts, new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb257 }), [-0.07, 2.38, 0.16])
  addBox(parts, new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb257 }), [0.07, 2.38, 0.16])
  for (const s of [-1, 1]) addBox(parts, new THREE.CylinderGeometry(0.035, 0.04, 1.0, 6), endoMat, [s * 0.55, 1.45, 0], [0, 0, s * 1.0])
  // mannequin heads on shelf
  const headMat = new THREE.MeshStandardMaterial({ map: furTexture('#b09a7c', 1104), roughness: 0.8 })
  for (let i = 0; i < 3; i++) {
    addBox(group, new THREE.SphereGeometry(0.2, 16, 12), headMat, [2.9 + i * 0.55, 2.1, -4.7], [0, 0.2, 0], [1, 1.15, 0.9])
    addBox(group, new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x17130f }), [2.82 + i * 0.55, 2.16, -4.52])
    addBox(group, new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x17130f }), [3.03 + i * 0.55, 2.16, -4.52])
  }
  // big tarp pile
  const tarp = addBox(group, new THREE.BoxGeometry(2.2, 0.9, 2.6), new THREE.MeshStandardMaterial({ map: grungeTexture('#4c4a40', { seed: 1105, repeat: [2, 2], scale: 1.2 }), roughness: 0.98 }), [3.5, 0.45, 2.5], [0, 0.2, 0])
  // fuse box
  addBox(group, new THREE.BoxGeometry(0.7, 1, 0.25), new THREE.MeshStandardMaterial({ color: 0x5a5850, metalness: 0.45, roughness: 0.6 }), [0, 1.8, -5.35])
  addBox(group, new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3b1e }), [0.2, 2.05, -5.2])
  // bulb
  const bulb = addHangingBulb(group, [0.2, 3.6, 0.8], 0xffd18a, 0.09)
  const light = new THREE.PointLight(0xffb767, 7, 13, 2)
  light.position.set(0.2, 3.25, 0.8)
  group.add(light)
  const cold = new THREE.PointLight(0x6c8ca0, 2.4, 8, 2)
  cold.position.set(-4.5, 2.4, -4)
  group.add(cold)
  return { group, shell, light, bulb }
}

function buildBathroom(scene, def) {
  const group = new THREE.Group()
  group.position.set(...def.offset)
  scene.add(group)
  const shell = makeShell(group, {
    w: 13, d: 12, h: 4.4,
    floorTex: tileTexture(1201, '#77786f', [4, 4]),
    wallTex: tileTexture(1202, '#9b9c8f', [3, 2]),
    ceilColor: 0x24221e
  })
  // mirrors & sinks
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x6f7a78, metalness: 0.95, roughness: 0.12, envMapIntensity: 1.3 })
  for (let i = 0; i < 3; i++) {
    const x = -3.4 + i * 3.4
    addBox(group, new THREE.PlaneGeometry(2.2, 1.6), mirrorMat, [x, 2.35, -5.83], [0, 0, 0], [1, 1, 1])
    addBox(group, new THREE.BoxGeometry(2.3, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0x46423a, roughness: 0.5 }), [x, 1.3, -5.7])
    addBox(group, new THREE.CylinderGeometry(0.3, 0.3, 0.18, 18), new THREE.MeshStandardMaterial({ color: 0xc7c2b3, roughness: 0.3 }), [x, 1.22, -5.6])
    addBox(group, new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), new THREE.MeshStandardMaterial({ color: 0xa9aaa2, metalness: 0.9, roughness: 0.2 }), [x, 1.42, -5.55], [0.4, 0, 0])
  }
  // stalls
  for (let i = 0; i < 2; i++) {
    const x = 2.7 + i * 1.9
    addBox(group, new THREE.BoxGeometry(1.7, 2.1, 0.08), new THREE.MeshStandardMaterial({ color: 0x4a544d, roughness: 0.8 }), [x, 1.05, 4.8])
    addBox(group, new THREE.BoxGeometry(0.08, 2.1, 2.5), new THREE.MeshStandardMaterial({ color: 0x4a544d, roughness: 0.8 }), [x - 0.85, 1.05, 3.55])
  }
  // graffiti
  placePoster(group, posterTexture({ title: 'NO MIRES', sub: 'EN EL ESPEJO', color: '#711313', bg: '#b8b09a', seed: 1203, creepy: true }), 1.1, 1.4, [-6.35, 2.2, 2.2], Math.PI / 2, 0.02)
  // puddle
  addPlane(group, 2.8, 1.8, new THREE.MeshStandardMaterial({ color: 0x3d4a45, metalness: 0.7, roughness: 0.08, transparent: true, opacity: 0.6 }), [0.2, 0.012, 1.4], [-Math.PI / 2, 0, 0])
  // flickering light
  const fluor = addFluorescent(group, [0, 4.2, -0.5], 0xd8e8ff, 7, 12, false)
  const cold = new THREE.PointLight(0x8aa8b8, 2.5, 9, 2)
  cold.position.set(3, 2.8, 3)
  group.add(cold)
  return { group, shell, fluor }
}

export function createWorld(scene) {
  scene.fog = new THREE.FogExp2(0x070605, 0.019)
  const office = buildOffice(scene)
  const hall = buildHall(scene)
  const rooms = []
  const builders = [buildStage, buildDining, buildKitchen, buildStorage, buildBathroom]
  const defs = ROOM_DEFS.map((d, i) => ({ ...d }))
  for (let i = 0; i < 5; i++) {
    const built = builders[i](scene, defs[i])
    rooms.push({ def: defs[i], ...built })
  }
  rooms.push({ def: defs[5], ...hall })
  const clock = office.clock
  const flickers = [office.ceilingLight, office.deskLight, ...office.redLights]
  const dustBase = office.dust.geometry.attributes.position.array.slice()
  const roomLights = rooms.map(r => [r.light, r.fluor?.light].filter(Boolean)).flat()

  function update(dt, time, state = {}) {
    // fan
    office.fanBlades.rotation.z -= dt * 19
    office.fanHead.rotation.y = -0.18 + Math.sin(time * 0.5) * 0.05
    // ceiling light breathing + occasional dropout
    const flick = Math.sin(time * 7.1) * 0.04 + Math.sin(time * 13.7) * 0.03
    const dropout = Math.sin(time * 0.37) > 0.986 || (state.night >= 5 && Math.sin(time * 1.7) > 0.94)
    const base = state.menu ? 19 : 22
    office.ceilingLight.light.intensity = dropout ? base * 0.08 : base * (0.9 + flick)
    office.ceilingLight.panel.material.emissiveIntensity = dropout ? 0.15 : 1.6 + flick
    office.deskLight.intensity = 3.2 * (0.92 + Math.sin(time * 11.3) * 0.05)
    office.screenMat.emissiveIntensity = 0.55 + Math.sin(time * 16) * 0.06 + (Math.sin(time * 0.9) > 0.8 ? 0.15 : 0)
    hall.hallFluor[1].light.intensity = Math.sin(time * 0.7) > 0.95 ? 1 : 7
    // red lamps pulse
    office.redLights.forEach((l, i) => { l.intensity = (state.threat ? 4.2 : 2.4) + Math.sin(time * 3 + i) * 0.5 })
    if (state.franco) {
      const dying = Math.sin(time * 17) > 0.15 ? 1 : 0.06
      office.ceilingLight.light.intensity = 1.6 * dying
      office.ceilingLight.panel.material.emissiveIntensity = 0.1 * dying
      office.deskLight.intensity = 0.6 * dying
      office.redLights.forEach((l, i) => { l.intensity = 4.5 + Math.sin(time * (5 + i) + i) * 2 })
      office.screenMat.emissiveIntensity = 0.12
    }
    // dust
    const pos = office.dust.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3
      pos.array[ix] = dustBase[ix] + Math.sin(time * 0.07 + i) * 0.4
      pos.array[ix + 1] = (dustBase[ix + 1] + time * 0.015) % 4.1
      pos.array[ix + 2] = dustBase[ix + 2] + Math.cos(time * 0.05 + i * 0.5) * 0.4
    }
    pos.needsUpdate = true
    // room light flicker
    for (let i = 0; i < roomLights.length; i++) {
      const l = roomLights[i]
      if (!l.userData.base) l.userData.base = l.intensity
      const f = Math.sin(time * (4.7 + i * 0.3) + i) * 0.08 + Math.sin(time * 13 + i) * 0.03
      l.intensity = l.userData.base * (0.94 + f)
    }
    if (rooms[2].fluor) rooms[2].fluor.light.intensity = Math.sin(time * 0.53) > 0.9 ? 1.2 : rooms[2].fluor.light.userData.base * (0.9 + Math.sin(time * 30) * 0.1)
    if (rooms[4].fluor) rooms[4].fluor.light.intensity = Math.sin(time * 0.9) > 0.93 ? 0.5 : rooms[4].fluor.light.userData.base * 0.95
    // clock
    const hour = state.hour ?? 0
    if (clock.hour !== hour) {
      clock.hour = hour
      clock.draw(hour, 0)
      clock.texture.needsUpdate = true
    }
  }

  return {
    office: office.office,
    hall: hall.group,
    rooms,
    cameraFeedRooms: rooms,
    officeSpots: OFFICE_SPOTS,
    update,
    officeLights: office
  }
}

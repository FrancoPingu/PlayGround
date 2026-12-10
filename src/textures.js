import * as THREE from '../vendor/three.module.js'

export function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvasTexture(w, h, draw, { repeat = [1, 1], srgb = true, wrap = THREE.RepeatWrapping } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = wrap
  tex.repeat.set(repeat[0], repeat[1])
  tex.anisotropy = 4
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function speckle(ctx, w, h, rand, count, alpha = 0.15, light = true) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w, y = rand() * h
    const r = rand() * 2.2 + 0.4
    const v = Math.floor(rand() * 90)
    ctx.fillStyle = light
      ? `rgba(255,240,210,${alpha * rand()})`
      : `rgba(0,0,0,${alpha * rand()})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function grungeTexture(base = '#6b5f52', { seed = 1, repeat = [2, 2], dark = true, light = true, scale = 1 } = {}) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 70; i++) {
      const x = rand() * w, y = rand() * h, r = (rand() * 70 + 12) * scale
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const a = rand() * 0.11
      g.addColorStop(0, dark ? `rgba(20,14,9,${a})` : `rgba(255,255,255,${a})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 24; i++) {
      const x = rand() * w
      ctx.strokeStyle = dark ? `rgba(25,18,12,${rand() * 0.09})` : `rgba(255,255,255,${rand() * 0.06})`
      ctx.lineWidth = rand() * 3 + 0.5
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.bezierCurveTo(x + rand() * 20 - 10, h * 0.3, x + rand() * 30 - 15, h * 0.7, x + rand() * 10, h)
      ctx.stroke()
    }
    speckle(ctx, w, h, rand, 2500, 0.18, light)
    speckle(ctx, w, h, rand, 2000, 0.22, !dark)
  }, { repeat })
}

export function wallTexture(base = '#726652', seed = 2, repeat = [2, 2]) {
  const tex = grungeTexture(base, { seed, repeat, scale: 0.8 })
  return tex
}

export function furTexture(color = '#7b3f24', seed = 5, repeat = [1, 1]) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 9000; i++) {
      const x = rand() * w, y = rand() * h
      const len = rand() * 4 + 0.5
      const a = rand() * 0.16
      ctx.strokeStyle = rand() > 0.5 ? `rgba(255,225,190,${a})` : `rgba(10,5,2,${a})`
      ctx.lineWidth = rand() * 0.8 + 0.2
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + rand() * 1.5 - 0.75, y + len)
      ctx.stroke()
    }
  }, { repeat })
}

export function woodTexture(seed = 8, base = '#4a2c18', repeat = [1, 1]) {
  return canvasTexture(512, 256, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
      const y = rand() * h
      ctx.strokeStyle = `rgba(${20 + rand() * 30},${10 + rand() * 15},${4},${0.1 + rand() * 0.22})`
      ctx.lineWidth = rand() * 3 + 0.3
      ctx.beginPath()
      ctx.moveTo(0, y)
      for (let x = 0; x < w; x += 32) ctx.lineTo(x, y + Math.sin((x + i * 9) * 0.03) * (rand() * 3 + 1))
      ctx.stroke()
    }
    for (let i = 0; i < 5; i++) {
      const x = rand() * w, y = rand() * h
      ctx.strokeStyle = 'rgba(20,10,4,.16)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(x, y, 18 + rand() * 22, 5 + rand() * 6, rand(), 0, Math.PI * 2)
      ctx.stroke()
    }
    speckle(ctx, w, h, rand, 800, 0.1, false)
  }, { repeat })
}

export function metalTexture(seed = 9, base = '#5a5f60', repeat = [1, 1]) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 2) {
      const v = rand() * 20 - 10
      ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`
      ctx.fillRect(0, y, w, 1)
    }
    speckle(ctx, w, h, rand, 500, 0.12, true)
    speckle(ctx, w, h, rand, 500, 0.18, false)
  }, { repeat })
}

export function checkerTexture(seed = 11, c1 = '#c9b98e', c2 = '#5a2c24', repeat = [4, 4]) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rand = mulberry32(seed)
    const s = 64
    for (let y = 0; y < h / s; y++) {
      for (let x = 0; x < w / s; x++) {
        ctx.fillStyle = (x + y) % 2 ? c2 : c1
        ctx.fillRect(x * s, y * s, s, s)
      }
    }
    for (let i = 0; i < 30; i++) {
      const x = rand() * w, y = rand() * h, r = rand() * 80 + 10
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(30,20,10,${rand() * 0.16})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    speckle(ctx, w, h, rand, 1000, 0.09, false)
  }, { repeat })
}

export function tileTexture(seed = 13, base = '#b7b3a3', repeat = [4, 4]) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = '#514d45'
    ctx.fillRect(0, 0, w, h)
    const s = 64, gap = 4
    for (let y = 0; y < h / s; y++) {
      for (let x = 0; x < w / s; x++) {
        ctx.fillStyle = base
        ctx.fillRect(x * s + gap / 2, y * s + gap / 2, s - gap, s - gap)
        if (rand() > 0.7) {
          ctx.fillStyle = `rgba(60,55,40,${rand() * 0.12})`
          ctx.fillRect(x * s + gap / 2, y * s + gap / 2, s - gap, s - gap)
        }
      }
    }
    speckle(ctx, w, h, rand, 2000, 0.08, false)
  }, { repeat })
}

export function posterTexture({ title = 'ALFREDO\'S PIZZA', sub = '', color = '#c9a23c', bg = '#e9dfc2', seed = 21, creepy = false } = {}) {
  return canvasTexture(512, 640, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(255,255,255,.12)')
    g.addColorStop(1, 'rgba(70,40,20,.25)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = color
    ctx.lineWidth = 14
    ctx.strokeRect(18, 18, w - 36, h - 36)
    if (!creepy) {
      // simple smiling bear mascot
      ctx.fillStyle = color
      ctx.beginPath(); ctx.arc(w / 2, 300, 92, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(w / 2 - 74, 228, 34, 0, Math.PI * 2); ctx.arc(w / 2 + 74, 228, 34, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2a1b12'
      ctx.beginPath(); ctx.arc(w / 2 - 32, 282, 12, 0, Math.PI * 2); ctx.arc(w / 2 + 32, 282, 12, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#f5e8c9'
      ctx.beginPath(); ctx.ellipse(w / 2, 336, 42, 28, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2a1b12'
      ctx.beginPath(); ctx.arc(w / 2, 326, 10, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#2a1b12'; ctx.lineWidth = 6
      ctx.beginPath(); ctx.arc(w / 2, 338, 22, 0.15, Math.PI - 0.15); ctx.stroke()
      ctx.fillStyle = '#8d1f1c'
      ctx.beginPath(); ctx.moveTo(w / 2 - 20, 390); ctx.lineTo(w / 2 + 20, 390); ctx.lineTo(w / 2, 430); ctx.closePath(); ctx.fill()
    } else {
      ctx.fillStyle = '#231b17'
      for (let i = 0; i < 8; i++) {
        const x = 80 + rand() * (w - 160), y = 150 + rand() * 300
        ctx.beginPath(); ctx.ellipse(x, y, 30 + rand() * 40, 16 + rand() * 30, rand(), 0, Math.PI * 2); ctx.fill()
      }
      ctx.fillStyle = '#8f1a18'
      ctx.font = 'bold 90px Impact, Georgia, serif'
      ctx.textAlign = 'center'
      ctx.fillText('?', w / 2, 340)
    }
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.font = 'bold 54px Impact, "Arial Black", sans-serif'
    ctx.fillText(title, w / 2, 92)
    ctx.fillStyle = '#4a2b1e'
    ctx.font = 'bold 25px "Courier New", monospace'
    const lines = sub.split('\n')
    lines.forEach((line, i) => ctx.fillText(line, w / 2, 520 + i * 34))
    ctx.strokeStyle = 'rgba(50,30,20,.22)'
    ctx.lineWidth = 3
    ctx.strokeRect(5, 5, w - 10, h - 10)
  }, { wrap: THREE.ClampToEdgeWrapping })
}

export function drawingTexture(seed = 31, text = 'MI TIO', color = '#a22') {
  return canvasTexture(420, 560, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = '#f1ead8'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#8a8271'; ctx.lineWidth = 2
    for (let y = 70; y < h; y += 46) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
    ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.lineCap = 'round'
    // house
    ctx.beginPath(); ctx.moveTo(70, 310); ctx.lineTo(190, 210); ctx.lineTo(330, 310); ctx.stroke()
    ctx.strokeRect(100, 310, 220, 160)
    ctx.fillStyle = color
    ctx.font = 'bold 46px "Comic Sans MS", "Bradley Hand", cursive'
    ctx.save(); ctx.translate(40, 520); ctx.rotate(-0.04)
    ctx.fillText(text, 0, 0); ctx.restore()
    // stick figures
    ctx.strokeStyle = '#243b6b'; ctx.lineWidth = 7
    for (let i = 0; i < 3; i++) {
      const x = 90 + i * 95, y = 120
      ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.lineTo(x, y + 80); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x, y + 35); ctx.lineTo(x - 25, y + 60); ctx.moveTo(x, y + 35); ctx.lineTo(x + 25, y + 60); ctx.stroke()
    }
    speckle(ctx, w, h, rand, 250, 0.08, false)
  }, { wrap: THREE.ClampToEdgeWrapping })
}

export function screenTexture(seed = 41) {
  return canvasTexture(512, 384, (ctx, w, h) => {
    const rand = mulberry32(seed)
    ctx.fillStyle = '#07110c'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#7cf0b0'
    ctx.font = 'bold 30px "Courier New", monospace'
    ctx.fillText('ALFREDO CAM', 30, 60)
    ctx.fillStyle = '#3c8f68'
    ctx.font = '20px "Courier New", monospace'
    ctx.fillText('SISTEMA DE SEGURIDAD', 30, 95)
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#12241b'
      ctx.fillRect(30 + (i % 3) * 150, 135 + Math.floor(i / 3) * 105, 130, 85)
      ctx.strokeStyle = '#3ea179'
      ctx.lineWidth = 2
      ctx.strokeRect(30 + (i % 3) * 150, 135 + Math.floor(i / 3) * 105, 130, 85)
      // fake feed
      for (let j = 0; j < 12; j++) {
        ctx.fillStyle = `rgba(90,220,150,${rand() * 0.2})`
        ctx.fillRect(36 + (i % 3) * 150 + rand() * 110, 141 + Math.floor(i / 3) * 105 + rand() * 68, rand() * 18, 2)
      }
    }
    ctx.fillStyle = '#e8433f'
    ctx.beginPath(); ctx.arc(w - 55, 40, 9, 0, Math.PI * 2); ctx.fill()
    ctx.font = 'bold 22px "Courier New", monospace'
    ctx.fillText('REC', w - 112, 48)
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = `rgba(0,0,0,${0.12 + rand() * 0.08})`
      ctx.fillRect(0, y, w, 1)
    }
  }, { wrap: THREE.ClampToEdgeWrapping })
}

export function signTexture(text, { color = '#f1dfb4', bg = '#641b16', border = '#e8b75e', w = 1024, h = 256 } = {}) {
  return canvasTexture(w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, bg); g.addColorStop(1, '#2b0d0b')
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.fillStyle = color
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `bold ${Math.min(110, (w / text.length) * 1.6)}px Impact, "Arial Black", sans-serif`
    ctx.fillText(text, w / 2, h / 2 + 4)
    ctx.globalAlpha = 0.16
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = '#000'
      ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 80, Math.random() * 6)
    }
    ctx.globalAlpha = 1
  }, { wrap: THREE.ClampToEdgeWrapping })
}

export function floorArrowTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#d6b45c'
    ctx.globalAlpha = 0.9
    ctx.beginPath()
    ctx.moveTo(256, 70); ctx.lineTo(410, 260); ctx.lineTo(320, 260); ctx.lineTo(320, 430)
    ctx.lineTo(192, 430); ctx.lineTo(192, 260); ctx.lineTo(102, 260); ctx.closePath(); ctx.fill()
    ctx.globalAlpha = 0.2
    ctx.fillStyle = '#000'
    for (let i = 0; i < 80; i++) ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 40, Math.random() * 3)
  }, { wrap: THREE.ClampToEdgeWrapping })
}

export function environmentTexture() {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const rand = mulberry32(77)
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#151412'); g.addColorStop(0.45, '#3a2f24'); g.addColorStop(0.52, '#1b1a17'); g.addColorStop(1, '#080807')
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    // warm ceiling lights
    for (let i = 0; i < 7; i++) {
      const x = rand() * w, y = 60 + rand() * 90, r = 25 + rand() * 40
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 3)
      rg.addColorStop(0, 'rgba(255,205,130,.95)')
      rg.addColorStop(0.25, 'rgba(255,150,70,.28)')
      rg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = rg; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6)
    }
    // cool door glow
    const rg = ctx.createRadialGradient(w * 0.55, h * 0.62, 0, w * 0.55, h * 0.62, 160)
    rg.addColorStop(0, 'rgba(70,120,160,.4)'); rg.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h)
  }, { wrap: THREE.ClampToEdgeWrapping })
}

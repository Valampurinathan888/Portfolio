import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (k) => 1 - Math.pow(1 - k, 3)

// Building layout: 5 x 4 column grid, 6 storeys, central core
const F = 6, H = 1.5, SX = 2.6, NX = 5, NZ = 4, W = (NX - 1) * SX, D = (NZ - 1) * SX
const COLS = []
for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
  const x = i * SX, z = j * SX
  if (Math.abs(x - W / 2) < 1.6 && z > 2.3 && z < 5.5) continue // core footprint
  COLS.push([x, z])
}

// instanced-mesh helpers; item = [x,y,z, rx,ry,rz, sx,sy,sz]
const _o = new THREE.Object3D()
const inst = (geo, mat, items) => {
  const m = new THREE.InstancedMesh(geo, mat, items.length)
  items.forEach((a, i) => {
    _o.position.set(a[0], a[1], a[2]); _o.rotation.set(a[3] || 0, a[4] || 0, a[5] || 0); _o.scale.set(a[6] ?? 1, a[7] ?? 1, a[8] ?? 1)
    _o.updateMatrix(); m.setMatrixAt(i, _o.matrix)
  })
  m.instanceMatrix.needsUpdate = true; m.frustumCulled = false
  return m
}
const vbar = (x, y, z, l, r) => [x, y, z, 0, 0, 0, r, l, r]
const xbar = (x, y, z, l, r) => [x, y, z, 0, 0, Math.PI / 2, r, l, r]
const zbar = (x, y, z, l, r) => [x, y, z, Math.PI / 2, 0, 0, r, l, r]
const boxEdges = (o, cx, cy, cz, w, h, d) => {
  const c = []
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) c.push([cx + sx * w / 2, cy + sy * h / 2, cz + sz * d / 2])
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
    const diff = (a ^ b); if (diff === 1 || diff === 2 || diff === 4) o.push(...c[a], ...c[b])
  }
}

export default function Scene() {
  const host = useRef(null)
  useEffect(() => {
    const el = host.current
    const small = innerWidth < 800
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1
    const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2))
    renderer.setSize(innerWidth, innerHeight)
    renderer.domElement.style.opacity = small ? '.75' : '1'
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x070c1a, 0.011)
    const cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, 200)
    scene.add(new THREE.AmbientLight(0x6f86a8, 1.1))
    const sun = new THREE.DirectionalLight(0xbcd0ea, 1.2); sun.position.set(-8, 14, 10); scene.add(sun)
    const key = new THREE.PointLight(0xff5a1f, 700, 80, 2); key.position.set(14, 10, 10)
    const rim = new THREE.PointLight(0x7890a8, 700, 80, 2); rim.position.set(-14, 6, -12)
    scene.add(key, rim)

    const grid = new THREE.GridHelper(120, 80, 0x4a607a, 0x16233a)
    grid.position.y = -2.4; grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid)

    // shared geometry
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 6)
    const ring = new THREE.TorusGeometry(0.2, 0.012, 3, 4); ring.rotateZ(Math.PI / 4); ring.rotateX(Math.PI / 2)
    const box = new THREE.BoxGeometry(1, 1, 1)
    const ghostMat = (o) => new THREE.MeshBasicMaterial({ color: 0x4a607a, transparent: true, opacity: o, depthWrite: false })

    const root = new THREE.Group(); root.rotation.y = -0.3; scene.add(root)
    const bld = new THREE.Group(); bld.position.set(-W / 2, 0, -D / 2); root.add(bld)
    const groups = []
    const mk = (idx, y0) => {
      const g = new THREE.Group(); g.position.y = y0; bld.add(g)
      const sm = new THREE.MeshStandardMaterial({ color: 0x6d849e, metalness: 0.6, roughness: 0.4, emissive: 0xff5a1f, emissiveIntensity: 0 })
      const hm = new THREE.MeshStandardMaterial({ color: 0xff5a1f, metalness: 0.3, roughness: 0.5, emissive: 0xff5a1f, emissiveIntensity: 0.5 })
      const lm = new THREE.LineBasicMaterial({ color: 0x7890a8, transparent: true, opacity: 0.35 })
      const o = { g, sm, hm, lm, idx, y0 }; groups.push(o); return o
    }
    const lines = (o, pts) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
      o.g.add(new THREE.LineSegments(geo, o.lm))
    }
    const beams = (y, r) => {
      const b = []
      for (let j = 0; j < NZ; j++) for (const dz of [-0.1, 0.1]) b.push(xbar(W / 2, y, j * SX + dz, W, r))
      for (let i = 0; i < NX; i++) for (const dx of [-0.1, 0.1]) b.push(zbar(i * SX + dx, y, D / 2, D, r))
      return b
    }

    // Foundation: piles, pile caps, mat + tie beams
    {
      const o = mk(0, 0); const edges = []
      COLS.forEach(([x, z]) => boxEdges(edges, x, -0.3, z, 0.9, 0.5, 0.9))
      lines(o, edges)
      o.g.add(inst(box, ghostMat(0.16), COLS.map(([x, z]) => [x, -0.3, z, 0, 0, 0, 0.9, 0.5, 0.9])))
      o.g.add(inst(cyl, ghostMat(0.12), COLS.map(([x, z]) => vbar(x, -1.6, z, 2.2, 0.17))))
      const mat = []
      for (let k = 0; k <= 12; k++) mat.push(xbar(W / 2, -0.52, k * 0.65, W + 1.2, 0.022))
      for (let k = 0; k <= 16; k++) mat.push(zbar(k * 0.65, -0.46, D / 2, D + 1.2, 0.022))
      o.g.add(inst(cyl, o.sm, [...mat, ...beams(-0.25, 0.035)]))
      COLS.forEach(([x, z]) => { o.g.add(inst(ring, o.hm, [[x, -0.3, z, 0, 0, 0, 2, 1, 2]])) })
    }
    // Storeys
    for (let f = 0; f < F; f++) {
      const o = mk(f + 1, f * H); const edges = []
      const v = [], s = [], gc = [], sl = [], core = [], cr = []
      COLS.forEach(([x, z]) => {
        for (const dx of [-0.14, 0.14]) for (const dz of [-0.14, 0.14]) v.push(vbar(x + dx, H / 2, z + dz, H, 0.03))
        for (const y of [0.3, 0.75, 1.2]) s.push([x, y, z, 0, 0, 0, 1, 1, 1])
        gc.push([x, H / 2, z, 0, 0, 0, 0.4, H, 0.4]); boxEdges(edges, x, H / 2, z, 0.4, H, 0.4)
      })
      // central core: perimeter bars + rings + ghost
      const cx = W / 2, cz = D / 2
      for (let i = 0; i < 8; i++) { const p = -1.6 + i * 0.4 + 0.2; core.push(vbar(cx + p, H / 2, cz - 1.6, H, 0.025), vbar(cx + p, H / 2, cz + 1.6, H, 0.025)) }
      for (let i = 0; i < 6; i++) { const p = -1.0 + i * 0.4; core.push(vbar(cx - 1.6, H / 2, cz + p, H, 0.025), vbar(cx + 1.6, H / 2, cz + p, H, 0.025)) }
      for (const y of [0.3, 0.75, 1.2]) cr.push(xbar(cx, y, cz - 1.6, 3.2, 0.02), xbar(cx, y, cz + 1.6, 3.2, 0.02), zbar(cx - 1.6, y, cz, 3.2, 0.02), zbar(cx + 1.6, y, cz, 3.2, 0.02))
      boxEdges(edges, cx, H / 2, cz, 3.2, H, 3.2)
      gc.push([cx, H / 2, cz, 0, 0, 0, 3.2, H, 3.2])
      // slab mesh (two layers)
      for (let k = 0; k <= 12; k++) sl.push(xbar(W / 2, H - 0.03, k * 0.65, W + 0.4, 0.02))
      for (let k = 0; k <= 16; k++) sl.push(zbar(k * 0.65, H - 0.09, D / 2, D + 0.4, 0.02))
      boxEdges(edges, W / 2, H, D / 2, W + 0.5, 0.1, D + 0.5)
      lines(o, edges)
      o.g.add(inst(cyl, o.sm, [...v, ...sl, ...core, ...beams(H - 0.14, 0.035)]))
      o.g.add(inst(ring, o.hm, s)); o.g.add(inst(cyl, o.hm, cr))
      o.g.add(inst(box, ghostMat(0.07), gc))
      const slab = new THREE.Mesh(box, ghostMat(0.1)); slab.scale.set(W + 0.5, 0.1, D + 0.5); slab.position.set(W / 2, H, D / 2); o.g.add(slab)
    }

    // Glowing detailing pulses travelling along rebar lines
    const paths = []
    COLS.forEach(([x, z]) => paths.push([[x + 0.14, -0.3, z + 0.14], [x + 0.14, F * H, z + 0.14]]))
    for (let f = 0; f < F; f++) {
      const y = f * H + H - 0.14
      for (let j = 0; j < NZ; j++) paths.push([[0, y, j * SX], [W, y, j * SX]])
      for (let i = 0; i < NX; i++) paths.push([[i * SX, y, 0], [i * SX, y, D]])
    }
    const NP = small ? 60 : 110
    const pulses = Array.from({ length: NP }, () => ({ p: paths[(Math.random() * paths.length) | 0], sp: 0.12 + Math.random() * 0.25, off: Math.random(), rev: Math.random() > 0.5 }))
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3))
    const cv = document.createElement('canvas'); cv.width = cv.height = 64
    const cx2 = cv.getContext('2d'), gr = cx2.createRadialGradient(32, 32, 0, 32, 32, 32)
    gr.addColorStop(0, 'rgba(255,200,150,1)'); gr.addColorStop(0.25, 'rgba(255,90,31,.8)'); gr.addColorStop(1, 'rgba(255,90,31,0)')
    cx2.fillStyle = gr; cx2.fillRect(0, 0, 64, 64)
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 0.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    pts.frustumCulled = false; bld.add(pts)

    // distant dust
    const dg = new THREE.BufferGeometry()
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 600 }, () => (Math.random() - 0.5) * 70)), 3))
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x7890a8, size: 0.06, transparent: true, opacity: 0.5 }))
    scene.add(dust)

    let mx = 0, my = 0, smx = 0, smy = 0, sp = 0, raf
    const onMove = (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2 }
    const onResize = () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight }
    addEventListener('pointermove', onMove, { passive: true }); addEventListener('resize', onResize)
    const clock = new THREE.Clock(); const tgt = new THREE.Vector3(0, 4, 0)
    const pa = pg.attributes.position

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime(), m = rm
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
      sp += (clamp(scrollY / max) - sp) * 0.05
      smx += (mx - smx) * 0.04; smy += (my - smy) * 0.04

      // construction wave rippling up the floors + breathing
      const front = ((t * 0.9 * m) % (F + 4)) - 1.5
      groups.forEach((o) => {
        const k = ease(clamp((t - o.idx * 0.22) / 1.4))
        o.g.visible = k > 0
        const glow = Math.exp(-Math.pow(o.idx - front, 2) / 0.8) * m
        o.sm.emissiveIntensity = glow * 0.9
        o.hm.emissiveIntensity = 0.45 + glow * 1.3 + 0.15 * Math.sin(t * 2 + o.idx)
        o.lm.opacity = 0.28 + glow * 0.55
        const br = 1 + Math.sin(t * 1.1 - o.idx * 0.7) * 0.004 * m
        o.g.scale.set(br, 1, br)
        o.g.position.y = o.y0 + (1 - k) * 7 + Math.sin(t * 1.3 - o.idx * 0.8) * 0.035 * m * k
      })
      // data pulses
      for (let i = 0; i < NP; i++) {
        const q = pulses[i]; let u = (t * q.sp * m + q.off) % 1; if (q.rev) u = 1 - u
        pa.setXYZ(i, q.p[0][0] + (q.p[1][0] - q.p[0][0]) * u, q.p[0][1] + (q.p[1][1] - q.p[0][1]) * u, q.p[0][2] + (q.p[1][2] - q.p[0][2]) * u)
      }
      pa.needsUpdate = true
      dust.rotation.y = t * 0.01 * m

      // slow infinite sway + damped cursor parallax + scroll depth
      const ang = -0.55 + Math.sin(t * 0.13) * 0.3 * m + smx * 0.2 + sp * 0.9
      const r = 30 - sp * 7, hgt = 7 + Math.sin(t * 0.21) * 0.8 * m - smy * 2 + sp * 5
      cam.position.set(Math.sin(ang) * r, hgt, Math.cos(ang) * r)
      cam.lookAt(tgt)
      const shift = 1 - clamp(sp * 3)
      if (innerWidth > 900) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.2 * shift, 0, innerWidth, innerHeight)
      else cam.setViewOffset(innerWidth, innerHeight, 0, -innerHeight * 0.14 * shift, innerWidth, innerHeight)
      renderer.render(scene, cam)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', onMove); removeEventListener('resize', onResize)
      scene.traverse((o) => { o.geometry?.dispose?.(); const mt = o.material; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => { x.map?.dispose?.(); x.dispose() }) })
      renderer.dispose(); el.removeChild(renderer.domElement)
    }
  }, [])
  return (
    <>
      <div ref={host} aria-hidden className="fixed inset-0 z-0 pointer-events-none" />
      <div aria-hidden className="fixed inset-0 z-[1] pointer-events-none" style={{ background: 'radial-gradient(ellipse 58% 70% at 22% 48%, rgba(5,8,17,.8), rgba(5,8,17,0) 72%), radial-gradient(ellipse at center, transparent 55%, rgba(5,8,17,.65) 100%)' }} />
    </>
  )
}

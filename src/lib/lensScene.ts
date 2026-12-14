/**
 * 두께 시뮬레이터의 WebGL(Three.js) 무대.
 *
 * - 창문 격자 스튜디오(배경 판) 위에 좌·우 렌즈를 세우고, 굴절률·설계·도수로 계산한
 *   실제 곡률(앞면 사지타 + 뒷면 사지타 + 가장자리)로 메쉬를 만듭니다.
 * - 투명 유리(MeshPhysicalMaterial transmission) + 푸른 테두리 + 적색 광축.
 * - 드래그로 두 렌즈를 함께 돌리고, 보기(정면/입체/단면)마다 초기 각도를 잡습니다.
 *
 * three 는 이 파일에서만 쓰입니다(동적 import 로 코드 스플릿).
 */

import * as THREE from 'three'
import { H_SEMI, lensReport, meridianAt, sectionProfile, surfaceZ, thicknessAt, type LensSpec } from './lens3d'

export type ViewName = 'front' | 'tilt' | 'section'
export type Screen = { x: number; y: number; show: boolean }
export type SceneState = { specL: LensSpec; specR: LensSpec; view: ViewName }

const DEG = Math.PI / 180
const GAP = 67 // mm — 렌즈 중심 간 거리(±)
const RINGS = 46
/** 단면 컷은 화면에서 조금 크게 보여 줍니다 */
const SECTION_ZOOM = 1.5
const SEGS = 140

const VIEW_ANGLES: Record<ViewName, { yaw: number; pitch: number }> = {
  front: { yaw: 0, pitch: 0 },
  tilt: { yaw: -12 * DEG, pitch: -68 * DEG },
  section: { yaw: 26 * DEG, pitch: 12 * DEG },
}

/* ------------------------------- 지오메트리 ------------------------------- */

function fixNormals(geo: THREE.BufferGeometry, fallback: THREE.Vector3) {
  const n = geo.getAttribute('normal') as THREE.BufferAttribute | undefined
  if (!n) return
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i)
    const y = n.getY(i)
    const z = n.getZ(i)
    if (Math.hypot(x, y, z) < 0.5) n.setXYZ(i, fallback.x, fallback.y, fallback.z)
  }
  n.needsUpdate = true
}

function radialSurface(spec: LensSpec, which: 'front' | 'back'): THREE.BufferGeometry {
  const positions = new Float32Array((RINGS + 1) * (SEGS + 1) * 3)
  const indices: number[] = []
  let k = 0
  for (let i = 0; i <= RINGS; i++) {
    const r = H_SEMI * Math.pow(i / RINGS, 0.92)
    for (let j = 0; j <= SEGS; j++) {
      const th = (j / SEGS) * Math.PI * 2
      const z = which === 'front' ? surfaceZ(spec, th, r).front : surfaceZ(spec, th, r).back
      positions[k++] = Math.cos(th) * r
      positions[k++] = Math.sin(th) * r
      positions[k++] = z
    }
  }
  const row = SEGS + 1
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SEGS; j++) {
      const a = i * row + j
      const b = a + 1
      const d = a + row
      const c = d + 1
      if (which === 'front') indices.push(a, b, d, b, c, d)
      else indices.push(a, d, b, b, d, c)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  fixNormals(geo, new THREE.Vector3(0, 0, which === 'front' ? -1 : 1))
  return geo
}

/** 가장자리 옆면 — 두께가 그대로 보이는 부분 */
function rimSurface(spec: LensSpec): THREE.BufferGeometry {
  const positions = new Float32Array((SEGS + 1) * 2 * 3)
  const indices: number[] = []
  let k = 0
  for (let j = 0; j <= SEGS; j++) {
    const th = (j / SEGS) * Math.PI * 2
    const z = surfaceZ(spec, th, H_SEMI)
    const c = Math.cos(th) * H_SEMI
    const s = Math.sin(th) * H_SEMI
    positions[k++] = c
    positions[k++] = s
    positions[k++] = z.front
    positions[k++] = c
    positions[k++] = s
    positions[k++] = z.back
  }
  for (let j = 0; j < SEGS; j++) {
    const a = j * 2 // 앞면 가장자리
    const d = a + 1 // 뒷면 가장자리
    const b = a + 2 // 다음 각도의 앞면
    const c = a + 3 // 다음 각도의 뒷면
    indices.push(a, b, d, b, c, d)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  fixNormals(geo, new THREE.Vector3(1, 0, 0))
  return geo
}

/* --------------------------------- 재질 --------------------------------- */

function glassMaterial(spec: LensSpec, report: number) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    metalness: 0,
    roughness: 0.03,
    transmission: 1,
    thickness: Math.max(1.5, report * 0.55),
    ior: spec.n,
    transparent: true,
    opacity: 1,
    clearcoat: 0.6,
    clearcoatRoughness: 0.05,
    attenuationColor: new THREE.Color(0xd6e8fa),
    attenuationDistance: 900,
    specularIntensity: 1,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
}

function rimMaterial(spec: LensSpec) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    metalness: 0,
    roughness: 0.06,
    transmission: 0.92,
    thickness: 4,
    ior: spec.n,
    transparent: true,
    opacity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    attenuationColor: new THREE.Color(0x2a7fd4),
    attenuationDistance: 20,
    envMapIntensity: 2.4,
    emissive: new THREE.Color(0x2a6fbe),
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
}

/* ------------------------------ 창문 격자 배경 ------------------------------ */

function backdropTexture(): THREE.CanvasTexture {
  const W = 1600
  const H = 400
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const grd = g.createLinearGradient(0, 0, 0, H)
  grd.addColorStop(0, '#5a6572')
  grd.addColorStop(0.3, '#49545f')
  grd.addColorStop(0.72, '#333c46')
  grd.addColorStop(1, '#1d232b')
  g.fillStyle = grd
  g.fillRect(0, 0, W, H)

  // 유리창 반사 — 은은한 세로 광택
  for (let i = 0; i < 5; i++) {
    const x = (i + 0.5) * (W / 5)
    const lg = g.createLinearGradient(x - 150, 0, x + 150, H)
    lg.addColorStop(0, 'rgba(200,220,240,0)')
    lg.addColorStop(0.5, `rgba(200,220,240,${0.07 + (i % 2) * 0.04})`)
    lg.addColorStop(1, 'rgba(200,220,240,0)')
    g.fillStyle = lg
    g.fillRect(x - 150, 0, 300, H)
  }

  // 창틀 격자
  const cols = 6
  const rows = 2
  for (let i = 1; i < cols; i++) {
    const x = (i * W) / cols
    g.strokeStyle = 'rgba(226,238,250,0.26)'
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x, H)
    g.stroke()
    g.strokeStyle = 'rgba(6,9,13,0.5)'
    g.lineWidth = 4
    g.beginPath()
    g.moveTo(x + 6, 0)
    g.lineTo(x + 6, H)
    g.stroke()
  }
  for (let i = 1; i <= rows; i++) {
    const y = 26 + (i * (H - 26)) / rows
    g.strokeStyle = 'rgba(226,238,250,0.24)'
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(W, y)
    g.stroke()
    g.strokeStyle = 'rgba(6,9,13,0.5)'
    g.lineWidth = 4
    g.beginPath()
    g.moveTo(0, y + 6)
    g.lineTo(W, y + 6)
    g.stroke()
  }

  // 천장 조명 줄 — 화면 맨 위
  for (let i = 0; i < 18; i++) {
    const x = (i + 0.5) * (W / 18)
    const y = 16
    const rg = g.createRadialGradient(x, y, 1, x, y, 34)
    rg.addColorStop(0, 'rgba(255,253,245,1)')
    rg.addColorStop(0.3, 'rgba(255,248,230,0.5)')
    rg.addColorStop(1, 'rgba(255,245,225,0)')
    g.fillStyle = rg
    g.beginPath()
    g.arc(x, y, 34, 0, Math.PI * 2)
    g.fill()
  }

  // 렌즈 뒤 스튜디오 광원 — 렌즈 안쪽이 밝게 비칩니다
  for (const [cx, cy, r, a] of [
    [W * 0.31, H * 0.5, 210, 0.16],
    [W * 0.69, H * 0.5, 210, 0.16],
    [W * 0.12, H * 0.66, 90, 0.08],
    [W * 0.9, H * 0.58, 80, 0.07],
  ] as [number, number, number, number][]) {
    const rg = g.createRadialGradient(cx, cy, 2, cx, cy, r)
    rg.addColorStop(0, `rgba(226,240,255,${a})`)
    rg.addColorStop(1, 'rgba(226,240,255,0)')
    g.fillStyle = rg
    g.beginPath()
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.fill()
  }

  // 위아래 비네트
  const vg = g.createLinearGradient(0, 0, 0, H)
  vg.addColorStop(0, 'rgba(0,0,0,0.22)')
  vg.addColorStop(0.18, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(0,0,0,0.42)')
  g.fillStyle = vg
  g.fillRect(0, 0, W, H)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** 반사용 환경 — 천장 조명 띠가 유리에 맺히도록 */
function envTexture(): THREE.CanvasTexture {
  const W = 512
  const H = 256
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const grd = g.createLinearGradient(0, 0, 0, H)
  grd.addColorStop(0, '#ffffff')
  grd.addColorStop(0.1, '#8fa2b6')
  grd.addColorStop(0.24, '#323b45')
  grd.addColorStop(0.6, '#12171d')
  grd.addColorStop(1, '#04060a')
  g.fillStyle = grd
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 9; i++) {
    const x = (i + 0.5) * (W / 9)
    const rg = g.createRadialGradient(x, 14, 2, x, 14, 40)
    rg.addColorStop(0, 'rgba(255,255,255,1)')
    rg.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = rg
    g.beginPath()
    g.arc(x, 14, 40, 0, Math.PI * 2)
    g.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* --------------------------------- 무대 --------------------------------- */

export class LensScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private host: HTMLElement
  private groupL = new THREE.Group()
  private groupR = new THREE.Group()
  private sideL = new THREE.Group()
  private sideR = new THREE.Group()
  private backdrop: THREE.Mesh
  private pmrem?: THREE.PMREMGenerator
  private cur = { yaw: 0, pitch: 0 }
  private tgt = { yaw: 0, pitch: 0 }
  private view: ViewName = 'front'
  private specs: { L: LensSpec; R: LensSpec } | null = null
  /** 슬라이더를 빠르게 움직일 때 프레임당 한 번만 다시 만듭니다 */
  private pendingSpecs: { L: LensSpec; R: LensSpec } | null = null
  private raf = 0
  private dirty = true
  private disposed = false
  private ro?: ResizeObserver
  onLabels?: (l: Screen, r: Screen) => void
  onFail?: () => void
  onRestore?: () => void

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    this.host = host
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.NoToneMapping

    this.camera = new THREE.PerspectiveCamera(30, 1, 5, 4000)
    this.camera.position.set(0, 0, 210)

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.onFail?.()
    })
    // iPad 가 앱을 백그라운드로 보냈다 오면 컨텍스트가 되살아납니다 — 그때 3D 로 돌아옵니다.
    canvas.addEventListener('webglcontextrestored', () => {
      // 텍스처는 직접 다시 올려야 배경이 검게 남지 않습니다.
      this.paintBackdrop()
      this.buildEnv()
      this.dirty = true
      this.onRestore?.()
    })

    // 배경 — 창문 격자
    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
    )
    this.backdrop.position.set(0, 0, -160)
    this.scene.add(this.backdrop)
    this.paintBackdrop()
    this.buildEnv()

    this.scene.add(new THREE.HemisphereLight(0xbfd7f2, 0x0c1218, 1.1))

    const key = new THREE.DirectionalLight(0xffffff, 3.2)
    key.position.set(-120, 150, 190)
    this.scene.add(key)

    const rimLight = new THREE.DirectionalLight(0x9cccff, 3.6)
    rimLight.position.set(110, -60, -170)
    this.scene.add(rimLight)

    const top = new THREE.DirectionalLight(0xdfe9f5, 1.6)
    top.position.set(20, 220, 40)
    this.scene.add(top)

    this.groupL.position.x = -GAP
    this.groupR.position.x = GAP
    this.groupL.add(this.sideL)
    this.groupR.add(this.sideR)
    this.scene.add(this.groupL, this.groupR)

    this.fit()
    this.ro = new ResizeObserver(() => {
      this.fit()
      this.dirty = true
    })
    this.ro.observe(host)

    this.tick()
  }

  /** 배경 텍스처(컨텍스트가 되살아나면 다시 올립니다) */
  private paintBackdrop() {
    const mat = this.backdrop.material as THREE.MeshBasicMaterial
    mat.map?.dispose()
    mat.map = backdropTexture()
    mat.needsUpdate = true
  }

  private buildEnv() {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer)
      this.scene.environment = pmrem.fromEquirectangular(envTexture()).texture
      this.pmrem?.dispose()
      this.pmrem = pmrem
    } catch {
      /* 환경 반사는 없어도 동작합니다 */
    }
  }

  /* --------------------------------- 상태 --------------------------------- */

  setState(next: SceneState) {
    const specChanged =
      !this.specs ||
      JSON.stringify(this.specs.L) !== JSON.stringify(next.specL) ||
      JSON.stringify(this.specs.R) !== JSON.stringify(next.specR)
    if (specChanged) {
      this.specs = { L: next.specL, R: next.specR }
      this.pendingSpecs = { L: next.specL, R: next.specR }
    }
    if (this.view !== next.view) {
      this.view = next.view
      const a = VIEW_ANGLES[next.view]
      this.tgt = { ...a }
      if (next.view === 'front') this.cur = { ...a }
    }
    this.dirty = true
  }

  /** 보기 버튼을 눌렀을 때 초기 각도로 */
  setView(view: ViewName) {
    this.view = view
    this.tgt = { ...VIEW_ANGLES[view] }
    this.dirty = true
  }

  /** 더블탭 — 지금 보기의 기준 각도로 되돌립니다 */
  resetAngle() {
    this.tgt = { ...VIEW_ANGLES[this.view] }
    this.dirty = true
  }

  rotate(dxPx: number, dyPx: number) {
    const k = 0.0062
    this.tgt.yaw += dxPx * k
    this.tgt.pitch = Math.max(-89 * DEG, Math.min(89 * DEG, this.tgt.pitch + dyPx * k))
    this.dirty = true
  }

  /* --------------------------------- 재구성 -------------------------------- */

  private clearGroup(g: THREE.Group) {
    for (const child of [...g.children]) {
      g.remove(child)
      child.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        const mat = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose()
      })
    }
  }

  private build(host: THREE.Group, spec: LensSpec) {
    this.clearGroup(host)
    const report = lensReport(spec).mm

    const body = new THREE.Group()
    const glass = new THREE.Mesh(radialSurface(spec, 'front'), glassMaterial(spec, report))
    const back = new THREE.Mesh(radialSurface(spec, 'back'), glassMaterial(spec, report))
    const rim = new THREE.Mesh(rimSurface(spec), rimMaterial(spec))
    body.add(glass, back, rim)

    // 광축(적색) — 프레임(010)처럼 가운데를 가로지르는 선
    const axisLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, H_SEMI * 2, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff3b3b, toneMapped: false, transparent: true, opacity: 0.55 }),
    )
    axisLine.rotation.z = Math.PI / 2
    axisLine.position.z = meridianAt(spec, 0).center + 0.6
    body.add(axisLine)

    // 렌즈 표면의 옅은 등고 링
    for (const k of [0.34, 0.6, 0.84]) {
      const r = H_SEMI * k
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.12, 6, 96),
        new THREE.MeshBasicMaterial({
          color: 0xa8d2ff,
          transparent: true,
          opacity: 0.17,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        }),
      )
      ring.position.z = surfaceZ(spec, 0, r).front + 0.05
      body.add(ring)
    }

    host.add(body)

    // 단면 컷 — 렌즈를 수평으로 잘라 두께 윤곽을 그대로 보여 줍니다 (두께는 1.9배 과장)
    const prof = sectionProfile(spec)
    const EX = 1.25
    const shape = new THREE.Shape()
    prof.forEach((p, i) => {
      const y = (p.t * EX) / 2
      if (i === 0) shape.moveTo(p.x, y)
      else shape.lineTo(p.x, y)
    })
    for (let i = prof.length - 1; i >= 0; i--) shape.lineTo(prof[i].x, (-prof[i].t * EX) / 2)

    const slab = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 8,
        bevelEnabled: true,
        bevelSize: 0.5,
        bevelThickness: 0.5,
        bevelSegments: 2,
        curveSegments: 1,
      }),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xffffff),
        metalness: 0,
        roughness: 0.04,
        transmission: 0.78,
        thickness: 2,
        ior: spec.n,
        transparent: true,
        opacity: 1,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        attenuationColor: new THREE.Color(0x3f8ad8),
        attenuationDistance: 14,
        envMapIntensity: 2.4,
        emissive: new THREE.Color(0x1b4b7a),
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )
    slab.position.z = -4
    const cut = new THREE.Group()
    cut.scale.set(SECTION_ZOOM, SECTION_ZOOM, SECTION_ZOOM)
    cut.add(slab)
    const cutAxis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, H_SEMI * 2, 6, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff3b3b, toneMapped: false, transparent: true, opacity: 0.55 }),
    )
    cutAxis.rotation.z = Math.PI / 2
    cutAxis.position.z = 6
    cut.add(cutAxis)
    host.add(cut)

    body.visible = this.view !== 'section'
    cut.visible = this.view === 'section'
    host.userData.body = body
    host.userData.cut = cut

    this.dirty = true
  }

  private syncViewVisibility() {
    for (const g of [this.sideL, this.sideR]) {
      const body = g.userData.body as THREE.Object3D | undefined
      const cut = g.userData.cut as THREE.Object3D | undefined
      if (body) body.visible = this.view !== 'section'
      if (cut) cut.visible = this.view === 'section'
    }
  }

  private fit() {
    const w = this.host.clientWidth || 1000
    const h = this.host.clientHeight || 330
    const aspect = w / Math.max(1, h)
    const tan = Math.tan((15 * Math.PI) / 180)
    const needW = 310
    const needH = 116
    const d = Math.max(needH / 2 / tan, needW / 2 / (tan * aspect))
    this.camera.aspect = aspect
    this.camera.position.z = d
    this.camera.updateProjectionMatrix()
    const backD = d + 160
    const visH = 2 * backD * tan
    const visW = visH * aspect
    this.backdrop.scale.set(visW, visH, 1)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(w, h, false)
    this.dirty = true
  }

  /* --------------------------------- 렌더 --------------------------------- */

  private project(obj: THREE.Object3D, yLocal: number): Screen {
    const v = new THREE.Vector3(0, yLocal, 0)
    obj.localToWorld(v)
    v.project(this.camera)
    return { x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100, show: v.z < 1 }
  }

  private labelAnchors() {
    // 라벨은 렌즈 위쪽에 붙입니다(아래쪽은 추천 배지 자리).
    const semi = this.view === 'tilt' ? H_SEMI * Math.abs(Math.cos(this.cur.pitch)) + 5 : H_SEMI + 6
    if (this.view === 'section') {
      return [this.project(this.sideL, 15), this.project(this.sideR, 15)] as const
    }
    return [this.project(this.sideL, semi), this.project(this.sideR, semi)] as const
  }

  private tick = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.tick)
    const dy = this.tgt.yaw - this.cur.yaw
    const dp = this.tgt.pitch - this.cur.pitch
    if (Math.abs(dy) > 0.0004 || Math.abs(dp) > 0.0004) {
      this.cur.yaw += dy * 0.2
      this.cur.pitch += dp * 0.2
      this.dirty = true
    }
    if (!this.dirty) return
    this.dirty = false
    if (this.pendingSpecs) {
      const { L, R } = this.pendingSpecs
      this.pendingSpecs = null
      this.build(this.sideL, L)
      this.build(this.sideR, R)
    }
    this.syncViewVisibility()
    this.groupL.rotation.set(this.cur.pitch, this.cur.yaw, 0)
    this.groupR.rotation.set(this.cur.pitch, this.cur.yaw, 0)
    this.renderer.render(this.scene, this.camera)
    const [l, r] = this.labelAnchors()
    this.onLabels?.(l, r)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.ro?.disconnect()
    this.clearGroup(this.sideL)
    this.clearGroup(this.sideR)
    this.pmrem?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}

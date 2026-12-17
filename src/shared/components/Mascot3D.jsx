import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import AnimatedJsonMascot from './AnimatedJsonMascot'

function readCssColor(varName, fallbackHex) {
  if (typeof window === 'undefined') return new THREE.Color(fallbackHex)
  const raw = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim()
  if (!raw) return new THREE.Color(fallbackHex)
  try {
    return new THREE.Color(raw)
  } catch {
    return new THREE.Color(fallbackHex)
  }
}

function createRoundedRectShape(width, height, radius) {
  const w = width / 2
  const h = height / 2
  const r = Math.min(radius, w, h)
  const shape = new THREE.Shape()
  shape.moveTo(-w + r, -h)
  shape.lineTo(w - r, -h)
  shape.quadraticCurveTo(w, -h, w, -h + r)
  shape.lineTo(w, h - r)
  shape.quadraticCurveTo(w, h, w - r, h)
  shape.lineTo(-w + r, h)
  shape.quadraticCurveTo(-w, h, -w, h - r)
  shape.lineTo(-w, -h + r)
  shape.quadraticCurveTo(-w, -h, -w + r, -h)
  return shape
}

function createBraceMesh(side, radius, material) {
  const dir = side === 'left' ? 1 : -1
  // Mirrors SVG curly brace coordinates cleanly into 3D space
  const pts = [
    new THREE.Vector3(0.24 * dir, 0.72, 0),
    new THREE.Vector3(0.02 * dir, 0.68, 0),
    new THREE.Vector3(-0.02 * dir, 0.42, 0),
    new THREE.Vector3(-0.03 * dir, 0.16, 0),
    new THREE.Vector3(-0.22 * dir, 0.0, 0),
    new THREE.Vector3(-0.03 * dir, -0.16, 0),
    new THREE.Vector3(-0.02 * dir, -0.42, 0),
    new THREE.Vector3(0.02 * dir, -0.68, 0),
    new THREE.Vector3(0.24 * dir, -0.72, 0),
  ]
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.42)
  const tubeGeo = new THREE.TubeGeometry(curve, 52, radius, 14, false)
  const capGeo = new THREE.SphereGeometry(radius, 12, 12)

  const group = new THREE.Group()
  const tubeMesh = new THREE.Mesh(tubeGeo, material)
  const topCap = new THREE.Mesh(capGeo, material)
  topCap.position.copy(pts[0])
  const botCap = new THREE.Mesh(capGeo, material)
  botCap.position.copy(pts[pts.length - 1])
  group.add(tubeMesh, topCap, botCap)
  group.userData.disposables = [tubeGeo, capGeo]
  return group
}

/**
 * Interactive Three.js 3D version of the JsonDev curly-brace mascot:
 * - Tracks the mouse pointer across the viewport (tilt + eyes look toward cursor)
 * - Supports click-and-drag 360° spinning with spring momentum
 * - Click / tap performs a cheerful 360° spin + bounce + wink
 * - Live-syncs with Light/Dark and all 50 custom CSS theme palettes
 */
function Mascot3D() {
  const hostRef = useRef(null)
  const [fallbackSvg, setFallbackSvg] = useState(() => {
    if (typeof window === 'undefined') return false
    return Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,
    )
  })
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host || fallbackSvg) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setFallbackSvg(true)
      return undefined
    }

    if (!renderer || !renderer.getContext()) {
      setFallbackSvg(true)
      return undefined
    }

    const width = Math.max(200, host.clientWidth || 240)
    const height = Math.max(150, host.clientHeight || 168)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.className = 'mascot-3d-canvas'
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40)
    camera.position.set(0, 0.05, 6.2)

    // Soft studio lighting so beveled body and curly braces look sculpted
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcfd6d8, 1.35)
    scene.add(hemiLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15)
    keyLight.position.set(3.2, 4.4, 5.2)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.55)
    rimLight.position.set(-4.0, -2.5, -3.5)
    scene.add(rimLight)

    // Theme-linked materials
    const shellMat = new THREE.MeshStandardMaterial({
      roughness: 0.48,
      metalness: 0.06,
    })
    const faceMat = new THREE.MeshStandardMaterial({
      roughness: 0.42,
      metalness: 0.02,
    })
    const screenMat = new THREE.MeshStandardMaterial({
      roughness: 0.52,
      metalness: 0.01,
    })
    const eyeMat = new THREE.MeshStandardMaterial({
      roughness: 0.18,
      metalness: 0.14,
    })
    const leftBraceMat = new THREE.MeshStandardMaterial({
      roughness: 0.32,
      metalness: 0.08,
    })
    const rightBraceMat = new THREE.MeshStandardMaterial({
      roughness: 0.32,
      metalness: 0.08,
    })
    const smileMat = new THREE.MeshStandardMaterial({
      roughness: 0.28,
      metalness: 0.08,
    })
    const cheekMat = new THREE.MeshStandardMaterial({
      roughness: 0.5,
      metalness: 0.02,
      transparent: true,
      opacity: 0.52,
    })
    const shadowMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })

    const syncThemeColors = () => {
      shellMat.color.copy(readCssColor('--text-primary', '#232323'))
      faceMat.color.copy(readCssColor('--bg-surface', '#fffffe'))
      screenMat.color.copy(readCssColor('--bg-subtle', '#f8f5f2'))
      eyeMat.color.copy(readCssColor('--text-primary', '#232323'))
      leftBraceMat.color.copy(readCssColor('--highlight', '#078080'))
      rightBraceMat.color.copy(readCssColor('--secondary', '#f45d48'))
      smileMat.color.copy(readCssColor('--highlight', '#078080'))
      cheekMat.color.copy(readCssColor('--secondary', '#f45d48'))
      shadowMat.color.copy(readCssColor('--border-strong', '#cfc7bc'))
    }
    syncThemeColors()

    const disposables = []

    // Root mascot pivot & float group
    const mascotRoot = new THREE.Group()
    scene.add(mascotRoot)

    // Sculpted outer rounded shell (dark outline visible from front, sides & back)
    const shellShape = createRoundedRectShape(1.74, 1.74, 0.48)
    const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.13,
      bevelSize: 0.11,
      bevelSegments: 5,
      curveSegments: 24,
    })
    shellGeo.center()
    disposables.push(shellGeo)
    mascotRoot.add(new THREE.Mesh(shellGeo, shellMat))

    // Raised front + back surface plates
    const plateShape = createRoundedRectShape(1.6, 1.6, 0.42)
    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 4,
      curveSegments: 24,
    })
    plateGeo.center()
    disposables.push(plateGeo)
    mascotRoot.add(new THREE.Mesh(plateGeo, faceMat))

    // Subtle recessed inner face panel (front + back symmetry)
    const innerShape = createRoundedRectShape(1.36, 1.36, 0.34)
    const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 20,
    })
    innerGeo.center()
    disposables.push(innerGeo)
    mascotRoot.add(new THREE.Mesh(innerGeo, screenMat))

    // Eyes group (shifts subtly toward cursor!)
    const eyesGroup = new THREE.Group()
    eyesGroup.position.set(0, 0.14, 0.39)
    mascotRoot.add(eyesGroup)

    const eyeGeo = new THREE.SphereGeometry(0.115, 22, 22)
    disposables.push(eyeGeo)
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
    leftEye.position.set(-0.32, 0, 0)
    leftEye.scale.set(1, 1.08, 0.62)

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
    rightEye.position.set(0.32, 0, 0)
    rightEye.scale.set(1, 1.08, 0.62)
    eyesGroup.add(leftEye, rightEye)

    // Rosy cheeks
    const cheekGeo = new THREE.SphereGeometry(0.095, 18, 18)
    disposables.push(cheekGeo)
    const leftCheek = new THREE.Mesh(cheekGeo, cheekMat)
    leftCheek.position.set(-0.5, -0.1, 0.38)
    leftCheek.scale.set(1.2, 0.85, 0.35)

    const rightCheek = new THREE.Mesh(cheekGeo, cheekMat)
    rightCheek.position.set(0.5, -0.1, 0.38)
    rightCheek.scale.set(1.2, 0.85, 0.35)
    mascotRoot.add(leftCheek, rightCheek)

    // Smiling curve
    const smileCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.27, -0.18, 0.39),
      new THREE.Vector3(0, -0.35, 0.4),
      new THREE.Vector3(0.27, -0.18, 0.39),
    )
    const smileGeo = new THREE.TubeGeometry(smileCurve, 28, 0.052, 12, false)
    const smileCapGeo = new THREE.SphereGeometry(0.052, 10, 10)
    disposables.push(smileGeo, smileCapGeo)
    const smileMesh = new THREE.Mesh(smileGeo, smileMat)
    const smileCapL = new THREE.Mesh(smileCapGeo, smileMat)
    smileCapL.position.set(-0.27, -0.18, 0.39)
    const smileCapR = new THREE.Mesh(smileCapGeo, smileMat)
    smileCapR.position.set(0.27, -0.18, 0.39)
    mascotRoot.add(smileMesh, smileCapL, smileCapR)

    // Back cute braces emblem ("{}") so spinning 180deg reveals a clean back design too!
    const backSmileCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.2, 0, -0.39),
      new THREE.Vector3(0, -0.09, -0.4),
      new THREE.Vector3(0.2, 0, -0.39),
    )
    const backGeo = new THREE.TubeGeometry(backSmileCurve, 20, 0.04, 10, false)
    disposables.push(backGeo)
    mascotRoot.add(new THREE.Mesh(backGeo, smileMat))

    // Left `{` & Right `}` independent 3D brace groups
    const leftBrace = createBraceMesh('left', 0.088, leftBraceMat)
    leftBrace.position.set(-1.32, 0, 0.04)
    disposables.push(...leftBrace.userData.disposables)

    const rightBrace = createBraceMesh('right', 0.088, rightBraceMat)
    rightBrace.position.set(1.32, 0, 0.04)
    disposables.push(...rightBrace.userData.disposables)

    mascotRoot.add(leftBrace, rightBrace)

    // Soft floating ground shadow ellipse
    const shadowGeo = new THREE.CircleGeometry(0.95, 32)
    disposables.push(shadowGeo)
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat)
    shadowMesh.rotation.x = -Math.PI / 2
    shadowMesh.scale.set(1.15, 0.42, 1)
    shadowMesh.position.set(0, -1.24, -0.1)
    scene.add(shadowMesh)

    // Pointer + Drag Physics State
    const pointer = { nx: 0, ny: 0, active: false, hovering: false }
    const drag = {
      down: false,
      moved: 0,
      lastX: 0,
      lastY: 0,
      spinY: 0,
      spinX: 0,
      velY: 0,
      velX: 0,
    }
    let clickAnim = 0 // 0..1 cheerful jump + spin pulse
    let nextBlinkAt = performance.now() + 2600

    const canvasEl = renderer.domElement

    const onWindowPointerMove = (e) => {
      const rect = canvasEl.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = (e.clientX - cx) / Math.max(window.innerWidth * 0.42, 260)
      const dy = (e.clientY - cy) / Math.max(window.innerHeight * 0.42, 220)
      pointer.nx = THREE.MathUtils.clamp(dx, -1.2, 1.2)
      pointer.ny = THREE.MathUtils.clamp(dy, -1.2, 1.2)
      pointer.active = true
    }

    const onPointerEnter = () => {
      pointer.hovering = true
    }

    const onPointerLeave = () => {
      pointer.hovering = false
    }

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      drag.down = true
      drag.moved = 0
      drag.lastX = e.clientX
      drag.lastY = e.clientY
      drag.velX = 0
      drag.velY = 0
      setIsDragging(true)
      try {
        canvasEl.setPointerCapture(e.pointerId)
      } catch {
        // Ignore capture unsupported.
      }
    }

    const onPointerMove = (e) => {
      if (!drag.down) return
      const dx = e.clientX - drag.lastX
      const dy = e.clientY - drag.lastY
      drag.lastX = e.clientX
      drag.lastY = e.clientY
      drag.moved += Math.hypot(dx, dy)
      drag.velY = dx * 0.013
      drag.velX = dy * 0.01
      drag.spinY += drag.velY
      drag.spinX = THREE.MathUtils.clamp(drag.spinX + drag.velX, -0.75, 0.75)
    }

    const onPointerUp = (e) => {
      if (!drag.down) return
      drag.down = false
      setIsDragging(false)
      try {
        canvasEl.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore release errors.
      }
      if (drag.moved < 6) {
        // Playful spin + hop on click!
        clickAnim = 1
      }
    }

    window.addEventListener('pointermove', onWindowPointerMove, { passive: true })
    canvasEl.addEventListener('pointerenter', onPointerEnter)
    canvasEl.addEventListener('pointerleave', onPointerLeave)
    canvasEl.addEventListener('pointerdown', onPointerDown)
    canvasEl.addEventListener('pointermove', onPointerMove)
    canvasEl.addEventListener('pointerup', onPointerUp)
    canvasEl.addEventListener('pointercancel', onPointerUp)

    const resizeObs = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const w = Math.max(180, Math.round(entry.contentRect.width))
      const h = Math.max(140, Math.round(entry.contentRect.height))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObs.observe(host)

    const themeObs = new MutationObserver(() => syncThemeColors())
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'data-theme', 'class'],
    })

    let rafId = 0
    let prevTime = performance.now()
    let currentRotY = 0
    let currentRotX = 0

    const animate = (now) => {
      rafId = window.requestAnimationFrame(animate)
      const dt = THREE.MathUtils.clamp((now - prevTime) / 1000, 0, 0.05)
      prevTime = now

      const t = now * 0.001
      const floatY = Math.sin(t * 2.1) * 0.075

      // Drag inertia + gentle return spring when not dragging
      if (!drag.down) {
        drag.spinY += drag.velY
        drag.spinX = THREE.MathUtils.clamp(drag.spinX + drag.velX, -0.8, 0.8)
        drag.velY *= Math.pow(0.08, dt)
        drag.velX *= Math.pow(0.08, dt)

        // Wrap full turns cleanly before damping back toward pointer pose
        if (Math.abs(drag.velY) < 0.015) {
          drag.spinY = ((drag.spinY + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI
          drag.spinY *= Math.pow(0.18, dt)
          drag.spinX *= Math.pow(0.18, dt)
        }
      }

      // Click celebration arc
      let bonusSpinY = 0
      let hopY = 0
      if (clickAnim > 0) {
        const progress = 1 - clickAnim
        bonusSpinY = Math.sin(progress * Math.PI * 0.5) * Math.PI * 2
        hopY = Math.sin(progress * Math.PI) * 0.28
        clickAnim = Math.max(0, clickAnim - dt * 1.45)
      }

      const lookYaw = pointer.active ? pointer.nx * 0.44 : Math.sin(t * 0.9) * 0.08
      const lookPitch = pointer.active ? pointer.ny * 0.28 : Math.cos(t * 0.8) * 0.04

      const targetRotY = lookYaw + drag.spinY + bonusSpinY
      const targetRotX = lookPitch + drag.spinX

      const smooth = 1 - Math.exp(-10 * dt)
      currentRotY += (targetRotY - currentRotY) * smooth
      currentRotX += (targetRotX - currentRotX) * smooth

      mascotRoot.rotation.y = currentRotY
      mascotRoot.rotation.x = currentRotX
      mascotRoot.position.y = floatY + hopY

      // Subtle eye tracking + periodic blink
      const eyeTargetX = pointer.active ? THREE.MathUtils.clamp(pointer.nx * 0.075, -0.08, 0.08) : 0
      const eyeTargetY = pointer.active ? THREE.MathUtils.clamp(-pointer.ny * 0.06, -0.065, 0.065) : 0
      eyesGroup.position.x += (eyeTargetX - eyesGroup.position.x) * smooth
      eyesGroup.position.y += (0.14 + eyeTargetY - eyesGroup.position.y) * smooth

      let eyeScaleY = 1.08
      if (now >= nextBlinkAt) {
        const elapsed = now - nextBlinkAt
        if (elapsed < 150) {
          eyeScaleY = 0.14
        } else {
          nextBlinkAt = now + 3000 + Math.random() * 2400
        }
      } else if (clickAnim > 0.55) {
        // Cheerful wink right eye on click
        rightEye.scale.y = 0.2
      }
      leftEye.scale.y += (eyeScaleY - leftEye.scale.y) * Math.min(1, dt * 28)
      if (clickAnim <= 0.55) {
        rightEye.scale.y += (eyeScaleY - rightEye.scale.y) * Math.min(1, dt * 28)
      }

      // Secondary spring motion on `{` and `}` braces
      const spread = pointer.hovering || drag.down ? 1.44 : 1.32
      leftBrace.position.x += (-spread - leftBrace.position.x) * smooth
      rightBrace.position.x += (spread - rightBrace.position.x) * smooth
      leftBrace.position.y = Math.sin(t * 2.1 - 0.55) * 0.045
      rightBrace.position.y = Math.sin(t * 2.1 - 0.95) * 0.045
      leftBrace.rotation.z = -pointer.nx * 0.06 + Math.sin(t * 1.4) * 0.03
      rightBrace.rotation.z = -pointer.nx * 0.06 - Math.sin(t * 1.4) * 0.03

      // Shadow subtly compresses as mascot rises
      const liftFactor = Math.max(0.72, 1 - (floatY + hopY) * 0.45)
      shadowMesh.scale.set(1.15 * liftFactor, 0.42 * liftFactor, 1)
      shadowMat.opacity = 0.2 * liftFactor

      renderer.render(scene, camera)
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onWindowPointerMove)
      canvasEl.removeEventListener('pointerenter', onPointerEnter)
      canvasEl.removeEventListener('pointerleave', onPointerLeave)
      canvasEl.removeEventListener('pointerdown', onPointerDown)
      canvasEl.removeEventListener('pointermove', onPointerMove)
      canvasEl.removeEventListener('pointerup', onPointerUp)
      canvasEl.removeEventListener('pointercancel', onPointerUp)
      resizeObs.disconnect()
      themeObs.disconnect()
      disposables.forEach((d) => d.dispose())
      ;[
        shellMat,
        faceMat,
        screenMat,
        eyeMat,
        leftBraceMat,
        rightBraceMat,
        smileMat,
        cheekMat,
        shadowMat,
      ].forEach((m) => m.dispose())
      renderer.dispose()
      if (canvasEl.parentNode === host) {
        host.removeChild(canvasEl)
      }
    }
  }, [fallbackSvg])

  if (fallbackSvg) {
    return <AnimatedJsonMascot mode="logo" size="lg" disable3d />
  }

  return (
    <div className="mascot-3d-wrap">
      <div
        ref={hostRef}
        className={`mascot-3d-host ${isDragging ? 'is-dragging' : ''}`}
        role="img"
        aria-label="Interactive 3D JsonDev curly-brace mascot — move pointer to look, click or drag to spin"
      />
      <span className="mascot-3d-hint">Move pointer · Click or drag to spin</span>
    </div>
  )
}

export default Mascot3D

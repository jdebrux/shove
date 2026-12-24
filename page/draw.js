// Draws straight to the screen, so the graphics card smooths every edge at full resolution.
import * as T from 'three'
import { U, skyMat } from './looks.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const phone = matchMedia('(pointer: coarse)').matches
const SHADOW = phone ? 2048 : 4096, SX = 36, SY = 30

export class Screen {
  constructor(canvas) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.scene = new T.Scene()
    const sky = new T.Mesh(new T.PlaneGeometry(2, 2), skyMat); sky.frustumCulled = false; sky.renderOrder = -1; this.scene.add(sky)
    this.sun = new T.OrthographicCamera(-SX, SX, SY, -SY, 1, 150); this.sun.layers.set(1)
    this.shade = new T.WebGLRenderTarget(SHADOW, SHADOW, { format: T.RedFormat, depthTexture: new T.DepthTexture(SHADOW, SHADOW, T.UnsignedIntType) })
    Object.assign(this.shade.depthTexture, { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter })
    this.depth = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 })
    U.uTexel.value = 1 / SHADOW
    this.full = Math.min(Math.max(devicePixelRatio || 1, 1.5), phone ? 2 : 2.5)
    this.scale = this.full; this.pace = 1 / 60; this.frames = 0; this.held = 0; this.drops = 0
    this.a = new T.Vector3(); this.x = new T.Vector3(); this.y = new T.Vector3()
  }

  resize(lens) {
    this.gl.setSize(Math.max(2, Math.round(innerWidth * this.scale)), Math.max(2, Math.round(innerHeight * this.scale)), false)
    U.uPx.value = this.scale * clamp(innerHeight / 860, 0.8, 1.4); lens.aspect = innerWidth / innerHeight
  }

  /** Trades resolution for speed. Never goes under one image pixel per CSS pixel, and climbs back when it can. */
  tune(dt, now, lens) {
    if (++this.frames < 60 || dt > 0.2) return
    this.pace += (dt - this.pace) * 0.03
    if (now < this.held) return
    if (this.pace > 0.0225 && this.scale > 1) { this.scale = Math.max(1, this.scale * 0.85); this.drops++; this.held = now + 2500 }
    else if (this.pace < 0.0172 && this.scale < this.full && this.drops < 4) { this.scale = Math.min(this.full, this.scale / 0.85); this.held = now + 6000 }
    else return
    this.resize(lens)
  }

  /** `x` and `z` are where shadows matter most. `me` is the player, who is kept in view. */
  draw(lens, x, z, me, time) {
    const { gl, scene, sun, shade, a, x: X, y: Y } = this, L = U.L.value
    // The shadow camera moves in whole pixels, or shadow edges would crawl.
    a.set(x, 0, z); X.set(0, 1, 0).cross(L).normalize(); Y.copy(L).cross(X)
    const w = 2 * SX / SHADOW, h = 2 * SY / SHADOW, u = a.dot(X), v = a.dot(Y)
    a.addScaledVector(X, Math.round(u / w) * w - u).addScaledVector(Y, Math.round(v / h) * h - v)
    sun.position.copy(a).addScaledVector(L, 70); sun.lookAt(a); sun.updateMatrixWorld()
    U.uSM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse)
    lens.updateMatrixWorld(); U.eye.value.copy(lens.position); me ? U.uMe.value.set(me.x, me.y + 0.95, me.z) : U.uMe.value.copy(lens.position).setY(-9999); U.uInv.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse).invert(); U.uT.value = time
    U.tS.value = null; scene.overrideMaterial = this.depth; gl.setRenderTarget(shade); gl.render(scene, sun)
    scene.overrideMaterial = null; U.tS.value = shade.depthTexture; gl.setRenderTarget(null); gl.render(scene, lens)
  }
}

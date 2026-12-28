import { lightPixels } from './lighting.js'
import * as T from 'three'

// Software-only three-dimensional fallback. Keep the original scene graph and camera.
export function needsCPU() {
  if (typeof OffscreenCanvas === 'undefined') return false
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2')
  if (!gl) return true
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(name)
}

// Rasterize pixel centres using screen-space gradients for reciprocal depth and lighting.
function surface(width, height, rgba) {
  const depth = new Float32Array(width * height)
  const pixels = new Uint32Array(rgba.buffer, rgba.byteOffset, width * height)
  let v = new Float32Array(8192)
  function reserve(count) {
    if (v.length < count * 4) v = new Float32Array(count * 8)
    return v
  }
  function triangle(i, j, k, palette, both) {
    const area = (v[j] - v[i]) * (v[k + 1] - v[i + 1]) - (v[k] - v[i]) * (v[j + 1] - v[i + 1])
    if ((!both && area >= 0) || Math.abs(area) < 0.001) return
    if (v[i + 1] > v[j + 1]) {
      const t = i
      i = j
      j = t
    }
    if (v[j + 1] > v[k + 1]) {
      const t = j
      j = k
      k = t
    }
    if (v[i + 1] > v[j + 1]) {
      const t = i
      i = j
      j = t
    }
    const x = v[i],
      y = v[i + 1],
      xb = v[j],
      yb = v[j + 1],
      xc = v[k],
      yc = v[k + 1]
    const from = Math.max(0, Math.ceil(y)),
      to = Math.min(height, Math.ceil(yc))
    if (from >= to || Math.max(x, xb, xc) < 0 || Math.min(x, xb, xc) >= width) return
    const ab = yb - y,
      ac = yc - y
    const edge = (xc - x) / ac,
      upper = ab ? (xb - x) / ab : 0,
      lower = yc > yb ? (xc - xb) / (yc - yb) : 0
    const inv = 1 / ((xb - x) * ac - (xc - x) * ab)
    const z = v[i + 2],
      l = v[i + 3]
    const dz = ((v[j + 2] - z) * ac - (v[k + 2] - z) * ab) * inv
    const dl = ((v[j + 3] - l) * ac - (v[k + 3] - l) * ab) * inv
    const vz = (v[k + 2] - z) / ac,
      vl = (v[k + 3] - l) / ac
    for (let row = from; row < to; row++) {
      const a = x + edge * (row - y),
        b = row < yb ? x + upper * (row - y) : xb + lower * (row - yb)
      const left = Math.max(0, Math.ceil(Math.min(a, b))),
        right = Math.min(width, Math.ceil(Math.max(a, b)))
      let d = z + vz * (row - y) + dz * (left - a),
        light = l + vl * (row - y) + dl * (left - a)
      const end = row * width + right
      for (let p = row * width + left; p < end; p++, d += dz, light += dl) {
        if (d > depth[p]) {
          if (palette) {
            depth[p] = d
            pixels[p] = palette[light | 0]
          } else {
            const f = 256 - (light | 0),
              old = pixels[p]
            pixels[p] =
              0xff000000 |
              ((((old & 0xff00ff) * f) >>> 8) & 0xff00ff) |
              ((((old & 0xff00) * f) >>> 8) & 0xff00)
          }
        }
      }
    }
  }
  return { pixels, depth, reserve, triangle }
}

const shadowPatch = new T.PlaneGeometry(1, 1, 8, 8)
const smallBall = new T.SphereGeometry(1, 5, 4)
const tinyBall = new T.SphereGeometry(1, 4, 3)
const thinRod = new T.CylinderGeometry(1, 1, 1, 5)
const palettes = new Map()
function ramp(color) {
  // Limit the palette of transient facial tints and cane grain.
  const key = color.getHex() & 0xfefefe
  let palette = palettes.get(key)
  if (palette) return palette
  palette = new Uint32Array(256)
  const r = key >> 16,
    g = (key >> 8) & 255,
    b = key & 255
  for (let i = 0; i < 256; i++) {
    const s = i / 176,
      h = Math.max(0, i - 206) * 1.5
    palette[i] =
      0xff000000 |
      Math.min(255, r * s + h) |
      (Math.min(255, g * s * 0.96 + h) << 8) |
      (Math.min(255, b * s * 0.94 + h) << 16)
  }
  palettes.set(key, palette)
  return palette
}

export function rasterizer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!ctx) throw Error('软件绘制初始化失败')
  const normal = new T.Matrix3(),
    clip = new T.Matrix4(),
    instance = new T.Matrix4(),
    project = new T.Matrix4()
  const color = new T.Color(),
    last = new T.Matrix4(),
    vertex = new T.Color(),
    frustum = new T.Frustum()
  let focal = 0,
    near = 0.07
  const info = { render: { calls: 0, triangles: 0 } }
  let scale = 1,
    width,
    height,
    image,
    target,
    savedPixels,
    savedDepth,
    cached = false
  function setSize(w, h) {
    width = canvas.width = Math.max(1, Math.round(w * scale))
    height = canvas.height = Math.max(1, Math.round(h * scale))
    image = ctx.createImageData(width, height)
    target = surface(width, height, image.data)
    savedPixels = new Uint32Array(width * height)
    savedDepth = new Float32Array(width * height)
    cached = false
  }
  // Clip the few triangles crossing the camera's near plane before projection.
  function clipped(v, i, j, k, scratch, palette, both) {
    let n = 0
    for (const [a, b] of [
      [k, i],
      [i, j],
      [j, k],
    ]) {
      const wa = v[a + 2],
        wb = v[b + 2]
      const fromInside = wa >= near,
        toInside = wb >= near
      if (fromInside !== toInside) {
        const t = (near - wa) / (wb - wa),
          o = scratch + n++ * 4
        const fa = fromInside ? wa : 1,
          fb = toInside ? wb : 1
        for (let q = 0; q < 2; q++) {
          const base = (q ? height : width) * 0.5 - 0.5
          const x = (v[a + q] - base) * fa,
            y = (v[b + q] - base) * fb
          v[o + q] = base + (x + (y - x) * t) / near
        }
        v[o + 2] = 1 / near
        v[o + 3] = v[a + 3] + t * (v[b + 3] - v[a + 3])
      }
      if (toInside) {
        const o = scratch + n++ * 4
        v[o] = v[b]
        v[o + 1] = v[b + 1]
        v[o + 2] = 1 / wb
        v[o + 3] = v[b + 3]
      }
    }
    for (let q = 2; q < n; q++)
      target.triangle(scratch, scratch + 4 * (q - 1), scratch + 4 * q, palette, both)
  }
  function mesh(g, m, c, mat) {
    const e = clip.multiplyMatrices(project, m).elements
    if (g.type === 'SphereGeometry' || g.type === 'CylinderGeometry') {
      const a = m.elements
      const radius =
        (focal * Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])) / Math.max(near, e[15])
      if (g.type === 'SphereGeometry') {
        if (radius < 0.36) return
        if (radius < 3) g = tinyBall
        else if (radius < 7) g = smallBall
      } else if (radius < 3 && g.parameters.radiusTop === 1 && g.parameters.radiusBottom === 1)
        g = thinRod
    }
    if (mat.transparent) g = shadowPatch
    const n = normal.getNormalMatrix(m).elements
    const p = g.attributes.position.array,
      ns = g.attributes.normal.array,
      indices = g.index?.array
    const count = p.length / 3,
      scratch = count * 4,
      v = target.reserve(count + 4)
    let palette = mat.transparent ? null : ramp(c)
    const both = mat.side === T.DoubleSide,
      colors = g.attributes.color
    const cx = width * 0.5 - 0.5,
      cy = height * 0.5 - 0.5
    let visible = 0,
      inside = 0
    for (let j = 0, i = 0; j < p.length; j += 3, i += 4) {
      const x = p[j],
        y = p[j + 1],
        z = p[j + 2]
      const w = e[3] * x + e[7] * y + e[11] * z + e[15]
      const inv = w >= near ? 1 / w : 1
      v[i] = cx + width * 0.5 * (e[0] * x + e[4] * y + e[8] * z + e[12]) * inv
      v[i + 1] = cy - height * 0.5 * (e[1] * x + e[5] * y + e[9] * z + e[13]) * inv
      v[i + 2] = w >= near ? inv : w - near
      if (w >= near) inside++
      if (mat.transparent) {
        v[i + 3] = Math.max(0, 1 - 2 * Math.sqrt(x * x + y * y)) ** 2 * 164
        continue
      }
      const a = ns[j],
        b = ns[j + 1],
        d = ns[j + 2]
      const u = n[0] * a + n[3] * b + n[6] * d,
        t = n[1] * a + n[4] * b + n[7] * d,
        r = n[2] * a + n[5] * b + n[8] * d
      const len = 1 / Math.sqrt(u * u + t * t + r * r || 1)
      const main = Math.max(0, (0.31 * u + 0.81 * t + 0.5 * r) * len)
      const rim = Math.max(0, (-0.66 * u + 0.55 * t - 0.51 * r) * len)
      const glow = mat.shininess > 30 ? 52 * main ** 12 : 0
      v[i + 3] = mat.isMeshBasicMaterial
        ? 176
        : Math.min(255, 97 + 21 * t * len + 67 * main + 41 * rim + glow)
    }
    if (!inside) return
    const total = indices ? indices.length : count
    for (let q = 0; q < total; q += 3) {
      const a = (indices ? indices[q] : q) * 4,
        b = (indices ? indices[q + 1] : q + 1) * 4,
        d = (indices ? indices[q + 2] : q + 2) * 4
      if (colors) {
        const data = colors.array,
          vi = (a / 4) * 3,
          vj = (b / 4) * 3,
          vk = (d / 4) * 3
        vertex.setRGB(
          (data[vi] + data[vj] + data[vk]) / 3,
          (data[vi + 1] + data[vj + 1] + data[vk + 1]) / 3,
          (data[vi + 2] + data[vj + 2] + data[vk + 2]) / 3,
        )
        palette = ramp(vertex)
      }
      if (inside !== count) {
        const x = v[a + 2],
          y = v[b + 2],
          z = v[d + 2]
        // Only vertices behind the near plane were stored with nonpositive depth.
        if (x <= 0 || y <= 0 || z <= 0) {
          const ids = [a, b, d]
          for (const i of ids) v[i + 2] = v[i + 2] > 0 ? 1 / v[i + 2] : v[i + 2] + near
          clipped(v, a, b, d, scratch, palette, both)
          v[a + 2] = x
          v[b + 2] = y
          v[d + 2] = z
          continue
        }
      }
      target.triangle(a, b, d, palette, both)
      visible++
    }
    info.render.triangles += visible
  }
  function draw(o) {
    if (!o.isMesh || (!o.isInstancedMesh && !frustum.intersectsObject(o))) return
    info.render.calls++
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, instance)
        o.getColorAt(i, color)
        mesh(o.geometry, instance.premultiply(o.matrixWorld), color, o.material)
      }
    } else mesh(o.geometry, o.matrixWorld, o.material.color, o.material)
  }
  function render(scene, camera) {
    info.render.calls = info.render.triangles = 0
    scene.updateMatrixWorld()
    project.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(project)
    near = camera.near
    focal = height * 0.5 * camera.projectionMatrix.elements[5]
    if (!cached || !last.equals(project)) {
      target.depth.fill(0)
      target.pixels.fill(0xff1e101d)
      for (const o of scene.children) if (o.userData.architecture) o.traverseVisible(draw)
      savedDepth.set(target.depth)
      savedPixels.set(target.pixels)
      last.copy(project)
      cached = true
    } else {
      target.depth.set(savedDepth)
      target.pixels.set(savedPixels)
    }
    for (const o of scene.children) if (!o.userData.architecture) o.traverseVisible(draw)
    lightPixels(target, width, height, camera, focal, scene.userData.performance)
    ctx.putImageData(image, 0, 0)
  }
  return {
    info,
    setPixelRatio: (s) => {
      scale = s
    },
    setSize,
    render,
  }
}

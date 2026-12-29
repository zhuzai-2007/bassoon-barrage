import { liftModels } from './gallery.js'
import { byVoice } from './seating.js'
import { boardwalk } from './pier.js'
import { stroke, curtainCall } from './conducting.js'
import { stageShader } from './lighting.js'
import { ear } from './house.js'
import { nearbyPlayer } from './tuning.js'
import { keywork, palms } from './keywork.js'
import { foyer, waterfront } from './foyer.js'
import { rasterizer, needsCPU } from './raster.js'
import { reedCase } from './cane.js'
import * as T from 'three'
import { musician, bassoon, trombone } from '../../public/stage.js'
import { brass, floor, elbowLocal, contactPoints } from './world.js'
import { batch, hall, partition, stands } from './hall.js'
import { cast } from './players.js'

export function renderer(canvas, backend = 'auto') {
  const cpu = backend === 'cpu' || (backend === 'auto' && needsCPU())
  const engine = cpu
    ? rasterizer(canvas)
    : new T.WebGLRenderer({ canvas, antialias: false, alpha: false })
  const gl = engine instanceof T.WebGLRenderer ? engine.getContext() : null
  const ext = gl?.getExtension('WEBGL_debug_renderer_info')
  const software =
    cpu || !!(ext && /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.07, 65)
  scene.background = new T.Color(0x1d101e)
  scene.fog = new T.FogExp2(0x321326, 0.026)
  scene.add(new T.HemisphereLight(0xffefde, 0x8e627a, 1.46))
  for (const [x, y, z, c, i] of [
    [3, 8, 5, 0xffdeb5, 2.12],
    [-6, 5, -5, 0xffb87b, 1.1],
    [-1, 3, 11, 0xb1c7ff, 0.56],
  ]) {
    const l = new T.DirectionalLight(c, i)
    l.position.set(x, y, z)
    scene.add(l)
  }
  const illuminate = cpu ? null : stageShader()
  const architecture = new T.Group()
  architecture.userData.architecture = true
  scene.add(architecture)
  const wall = new T.Group()
  architecture.add(wall)
  const drawWall = partition(wall, software)
  const pier = new T.Group()
  architecture.add(pier)
  const planks = batch(pier, software)
  boardwalk(planks.put, planks.line)
  const drawPier = planks.freeze()
  const drapes = batch(scene, software)
  const racks = new T.Group()
  architecture.add(racks)
  const drawStands = stands(racks, software)
  const drawHall = hall(architecture, software)
  const drawFoyer = foyer(architecture, software),
    drawBoat = waterfront(scene, software)
  const caseModels = reedCase(scene)
  const draw = cast(scene, software),
    b = musician(scene, 1, 0, 0, false),
    t = musician(scene, 0, brass.x, brass.z, false),
    c = musician(scene, 2, 0, 6.2, false)
  const instrument = bassoon(b.upper, true),
    horn = trombone(t.upper),
    V = T.Vector3
  b.hands.forEach((hand) => (hand.visible = false))
  const playKeys = keywork(instrument, software)
  for (const m of [b, t, c]) m.grin.visible = false
  t.p.rotation.y = -Math.PI / 2
  t.head.position.set(0, 1.288, 0)
  horn.g.position.set(0.398, 1.069, 0.215)
  c.p.rotation.y = Math.PI + 0.78
  c.p.position.y = 0.24
  c.upper.position.y = 1.19
  c.head.position.set(0, 1.128, 0)
  const baton = new T.Mesh(
    new T.CylinderGeometry(0.009, 0.013, 0.79, 8),
    new T.MeshBasicMaterial({ color: 0xffefda }),
  )
  c.upper.add(baton)
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  let width, height
  return ({
    w,
    yaw,
    elevation,
    zoom,
    size,
    bench,
    selected,
    audition,
    replay,
    contact,
    host,
    shot = 0,
  }) => {
    const start = performance.now()
    if (width !== size[0] || height !== size[1]) {
      ;[width, height] = size
      engine.setPixelRatio(Math.min(size[2], software ? Math.min(850 / width, 850 / height) : 1.5))
      engine.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    b.p.position.set(w.x, w.y, w.z)
    b.p.rotation.y = w.yaw
    b.upper.position.y = 0.78 + 0.53 * w.stand
    const d = w.duck,
      by = 1.086 - 0.68 * d
    b.head.position.set(0.55 * d, by, 0.24 * d)
    b.head.rotation.set(0.6 * d, 1, -0.34 * d)
    b.body.rotation.z = -1.05 * d
    const { flow, inhale, keys } = w.breath
    const away = (1 - Math.min(1, flow * 2)) * (1 - d) * (0.056 + 0.088 * inhale)
    b.body.scale.z = 1 + inhale * 0.078 - 0.022 * flow
    instrument.rotation.set(-0.5 * (1 - d), 1.46 * d, -0.31 + 1.2 * d + 0.037 * inhale)
    instrument.position
      .set(
        0.382 + 0.728 * d + away,
        by - 0.218 + 0.1 * d - away * 0.47,
        0.238 + 0.532 * d + away * 0.48,
      )
      .sub(new V(-0.648, 0.039, 0).applyQuaternion(instrument.quaternion))
    const support = (x, z) =>
      w.voyage || w.gallery || w.elevator
        ? 0
        : floor(
            w.z - x * Math.sin(w.yaw) + z * Math.cos(w.yaw),
            w.x + x * Math.cos(w.yaw) + z * Math.sin(w.yaw),
          ) - w.y
    for (let j = 0; j < 2; j++) {
      const grip = new V(...palms[j])
        .applyQuaternion(instrument.quaternion)
        .add(instrument.position)
      b.limbs[1 - j](grip.toArray(), w.stand, d, w.walk ? Math.sin(w.stride) : 0, support)
    }
    b.skin.color.copy(b.base).lerp(new T.Color(0xff6036), w.shock)
    playKeys(keys, b.skin.color.getHex())
    // The two players and conductor react to current contact and sounding voices.
    const flinch = w.shock / 0.45
    for (const [i, actor] of [b, t, c].entries()) {
      const blink = (w.time + i * 0.74) % (3.6 + i * 0.46) < 0.104
      actor.eyes.forEach(({ g, pupil }, side) => {
        g.scale.y = blink
          ? 0.09
          : i === 0 && flinch > 0.7
            ? 0.12
            : 1 + flinch * (i === 2 ? 0.36 : 0.22)
        pupil.position.x =
          i === 0
            ? w.warn
              ? 0.056
              : 0.013 + flinch * 0.04
            : i === 1
              ? -0.04 * (w.tuck + flinch)
              : -0.032
        pupil.position.y = i === 1 ? -0.042 * flinch : i === 0 ? 0.042 * flinch : 0
        actor.brows[side].rotation.z = (side ? 1 : -1) * (0.045 + flinch * (i === 2 ? 0.6 : -0.32))
        actor.brows[side].position.y = 0.18 + (i === 2 ? -0.035 : 0.055) * flinch
      })
      actor.mouth.scale.y =
        i === 0
          ? 0.036 + flinch * 0.131 + 0.041 * inhale - 0.008 * flow
          : i === 2
            ? 0.036 + flinch * 0.08
            : 0.036
    }
    t.head.rotation.y = 1.08 - (w.time < w.careful ? 0.18 : 0)
    horn.slide.position.x = 1.134 * w.slide
    t.limbs[0](
      [0.542 + horn.slide.position.x, 1.011, 0.258],
      0,
      0,
      0,
      null,
      elbowLocal(w.slide, w.tuck),
    )
    t.limbs[1]([0.595, 1.087, 0.055], 0)
    const { x, y, phase: p, position: beat } = stroke(w.beat)
    const { turn, bow, lower, stride } = curtainCall(w)
    c.p.rotation.y = Math.PI * (1 - turn) + 0.78
    c.upper.rotation.x = 0.28 * bow
    c.upper.rotation.z = 0.27 * bow
    // Convert the conductor's upstage-facing gesture into the rig's diagonal torso frame.
    const axis = new V(0, 1, 0)
    const amplitude = (0.35 + 0.65 * w.gesture) * (1 - 0.95 * lower)
    const hand = new V(
      -0.44 + 0.29 * x * amplitude,
      0.88 + y * 0.32 * amplitude - 0.49 * lower,
      0.57 + 0.1 * Math.sin(Math.PI * p),
    ).applyAxisAngle(axis, -0.78)
    c.limbs[0](hand.toArray(), 0.88, 0, stride)
    const lift = w.signal ? Math.min(1, Math.max(0, (beat - 1.5) * 3), (4 - beat) * 3) : 0
    const glance = T.MathUtils.clamp(w.cueAngle, -1.04, 1.04)
    const lead = w.invite * (1 - lift) * (1 - lower)
    const point = lead * Math.sin(w.leadYaw)
    c.head.rotation.set(
      0.08 - lead * w.leadPitch + 0.27 * bow + 0.04 * Math.cos(beat * Math.PI * 2),
      -0.78 + lift * glance + lead * w.leadYaw,
      0,
    )
    const cue = new V(
      0.38 + 0.33 * Math.sin(glance) * lift + 0.34 * point,
      0.57 +
        lead * (0.26 + w.leadPitch * 0.63) -
        0.22 * lower +
        lift * amplitude * (w.signal >= 3 ? 0.58 : 0.35),
      0.36 + 0.21 * lift + 0.21 * lead,
    ).applyAxisAngle(axis, -0.78)
    c.limbs[1](cue.toArray(), 0.88, 0, stride)
    const direction = new V(
      0.21 + x * 0.42 * amplitude,
      0.68 + 0.24 * y - 0.9 * lower,
      0.65 - 0.2 * y,
    )
      .normalize()
      .applyAxisAngle(axis, -0.78)
    baton.quaternion.setFromUnitVectors(axis, direction)
    baton.position.copy(hand).addScaledVector(direction, 0.36)
    const close = replay ? 1 : w.sharing && w.sit ? 1 - w.stand : 0
    zoom *= 1 - 0.47 * close
    yaw += 0.29 * close
    elevation += 0.25 * close
    elevation -= 0.17 * T.MathUtils.smoothstep(w.z, 16, 20)
    const h = zoom * Math.cos(elevation)
    let cz = T.MathUtils.clamp(w.z + Math.cos(yaw) * h, -13.45, w.z > 29.35 ? 43.4 : 29.56)
    if (w.z < -7.5 && cz > -7.58) cz = Math.max(-13.5, w.z - Math.abs(Math.cos(yaw) * h))
    if (w.z > -7 && cz < -6.84) cz = -6.84
    camera.position.set(
      T.MathUtils.clamp(w.x + Math.sin(yaw) * h, -11.4, 11.4),
      Math.min(9.4, w.y + 1.48 + zoom * Math.sin(elevation)),
      cz,
    )
    camera.lookAt(w.x + 0.2 * close, w.y + 1.45 + 0.26 * close, w.z - 0.24 * close)
    if (!shot && w.z > 29.35) {
      const behind = Math.max(0, Math.min(1, (w.z - 28) / 3))
      const distance = Math.min(h, 5.7)
      camera.position.set(
        w.x + Math.sin(yaw) * distance,
        w.y + 1.6 + Math.sin(elevation + 0.12) * distance,
        Math.min(43.4, w.z + Math.cos(yaw) * distance),
      )
      if (w.z < 35 && camera.position.z < 30)
        camera.position.x = 2 + (camera.position.x - 2) * (1 - behind)
      camera.lookAt(w.x, w.y + 1.48, w.z)
    }
    const upper = !shot && (w.gallery || w.elevator)
    const lane = !shot && !upper && Math.abs(w.x) > 9.24 && w.z < 6.4 && w.z > -7.45 && !w.tuning
    const wide = upper && !w.lookout
    const fov = w.scope && w.listen != null ? 23.4 : wide ? 68 : 45
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    if (lane) {
      const side = Math.sign(w.x)
      camera.position.set(side * 5.47, 3.18, Math.min(5.93, w.z + 2.08))
      camera.lookAt(w.x, 1.41, w.z)
    }
    if (upper) {
      const side = w.gallery || w.elevator.side
      const a = side * (yaw - 0.49)
      if (w.lookout) {
        camera.position.set(side * 9.7, 6.22, w.z)
        camera.lookAt(0, 1.44 + 3 * (elevation - 0.38), 0.45 + 4 * Math.sin(a))
      } else {
        const gap = Math.min(4, zoom * 0.52, w.z + 6.92)
        camera.position.set(
          side * (11.2 - 0.46 * Math.sin(a)),
          Math.min(9, w.y + 1.55 + elevation * 1.57),
          w.z - gap,
        )
        camera.lookAt(w.x - side * 0.16, w.y + 1.48, w.z)
      }
    }
    if (!shot && w.voyage) {
      const mix = T.MathUtils.smoothstep(Math.min(w.voyage.time, 24 - w.voyage.time), 0.05, 1.28)
      const distance = Math.max(4, Math.min(10, zoom * 1.16))
      const ride = new V(
        w.x + Math.sin(yaw) * distance,
        3.74 + (elevation - 0.38) * distance,
        T.MathUtils.clamp(w.z + Math.cos(yaw) * distance, 30.46, 42.73),
      )
      camera.position.lerp(ride, mix)
      camera.lookAt(w.x - mix * 0.84, w.y + 1.48 + mix * 0.63, w.z)
    }
    if (!shot && w.tuning?.still > 0.22 && !w.tuning.manual) {
      const s = nearbyPlayer(w)
      const x = (w.x + s.x) / 2,
        z = (w.z + s.z) / 2
      const radius = 4.35
      camera.position.set(
        x + radius * Math.sin(yaw),
        w.y + 2.26,
        T.MathUtils.clamp(z + radius * Math.cos(yaw), -13.4, 29.55),
      )
      camera.lookAt(x, w.y + 1.65, z)
    }
    caseModels.forEach((m, i) => {
      m.visible = w.z < -6
      m.position.y = 1.03 + (bench && i === selected ? 0.085 : 0)
    })
    b.p.visible = !bench && shot !== 2
    if (shot === 1) {
      camera.position.set(6.25, 6.6, 16.2)
      camera.lookAt(0, 1.74, -0.7)
    } else if (shot === 2) {
      camera.position.set(-0.38, 2.46, 2.83)
      camera.lookAt(0, 2.08, 6.2)
    } else if (shot === 3) {
      camera.position.set(0.08, 4.45, -1.84)
      camera.lookAt(0, 2.09, -5.4)
    } else if (shot === 4) {
      camera.position.set(3.6, 3.28, 5.21)
      camera.lookAt(0.46, 1.35, 10.26)
    }
    if (shot === 4 && w.finale) {
      camera.position.set(0, 4.7, 1.17)
      camera.lookAt(0, 1.93, 11.48)
    }
    if (shot === 5) {
      const local = (x, y, z) => new V(x, y, z).applyQuaternion(b.p.quaternion).add(b.p.position)
      camera.position.copy(local(1.13, 1.86 + 0.53 * w.stand, 3.08))
      camera.lookAt(local(0.53, 1.18 + 0.53 * w.stand, 0.34))
    }
    if (shot === 7) {
      const drift = 0.14 * Math.sin(w.time * 0.32)
      camera.position.set(2.46 + drift, 2.63, 7.33 - drift)
      camera.lookAt(-0.97, 1.41, 3.77)
    }
    if (audition != null && !host && !bench) {
      const { x, y: base, z, name } = byVoice[audition]
      const a = byVoice[audition].bearing
      const flute = name === 'flute' || name === 'piccolo'
      const place = (u, y, v) =>
        new V(
          x + u * Math.cos(a) + v * Math.sin(a),
          base + y,
          z + v * Math.cos(a) - u * Math.sin(a),
        )
      const drum = name === 'percussion'
      const slide = name.toLowerCase().includes('trombone')
      camera.position.copy(
        drum ? place(-1.67, 2.45, 2.55) : place(flute ? 0.69 : -0.84, 2.12, 1.85),
      )
      camera.lookAt(place(flute ? -0.33 : 0.02, flute ? 1.52 : 1.34, 0.42))
      if (slide) {
        if (audition === 6) {
          camera.position.set(x + 2.83, 2.53, z + 1.9)
          camera.lookAt(x - 0.2, 1.55, z + 1.08 + 0.59 * w.slide)
        } else {
          camera.position.copy(place(2.63, 3.48, 2.44))
          camera.lookAt(place(0, 1.52, 1.1 + 0.59 * w.slides[audition]))
        }
      }
    }
    const seat = ear(w)
    if (seat) {
      camera.position.set(seat.x, seat.y, seat.z)
      if (seat.gaze) camera.lookAt(seat.gaze.x, seat.gaze.y, seat.gaze.z)
      else camera.lookAt(0, 1.7, 1.6)
    }
    if (host) {
      b.p.visible = false
      camera.position.set(host.x * 0.74, 3.08, host.z - 3.1)
      camera.lookAt(host.x - (width > 900 ? 0.61 : 0), 2.68, host.z)
    }
    if (bench) {
      const focus = -7 + (width > 900 ? 0.64 : 0)
      camera.position.set(focus - 0.27, 2.18, -9.52)
      camera.lookAt(focus, 1.26, -11.7)
    }
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    // Cut away the auditorium divider only while following across its thickness.
    wall.visible =
      !!(host || shot || bench) ||
      (w.z < 17.8 && camera.position.z < 17.45) ||
      (w.z > 18.4 && camera.position.z > 18.55)
    if (wall.visible) drawWall(frustum)
    pier.visible = !(w.voyage && w.z > 35.85 && camera.position.z < 35.8)
    if (pier.visible) drawPier(frustum)
    racks.visible = audition == null
    if (racks.visible) drawStands(frustum)
    drawHall(frustum)
    drapes.begin()
    liftModels(w, drapes.put)
    if (w.drape > 0) {
      const height = 5.84 * w.drape
      for (const x of [-8, -4, 0, 4, 8]) {
        for (let j = -6; j <= 6; j++)
          drapes.put(
            'box',
            j % 2 ? 0x59172b : 0x882443,
            x + j * 0.254,
            8.04 - height / 2,
            -6.29 + (j % 2 ? 0.05 : 0),
            0.255,
            height,
            0.095,
          )
        for (const h of [0.03, 0.115])
          drapes.put('box', 0xe6b65b, x, 8.04 - height + h, -6.215, 3.31, 0.034, 0.05)
      }
    }
    drapes.end()
    drawFoyer(frustum)
    drawBoat(w)
    draw(w, frustum, camera.position, replay ? 6 : audition)
    if (illuminate) illuminate(scene, w)
    else scene.userData.performance = w
    const prepared = performance.now()
    engine.render(scene, camera)
    const submitted = performance.now()
    if (software && gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    let markers
    if (contact != null) {
      const points = contactPoints(w)
      markers = [points[0], points[contact + 1]].map((p) => {
        const v = new T.Vector3(...p).project(camera)
        return [(1 + v.x) * 50, (1 - v.y) * 50]
      })
    }
    return {
      markers,
      software,
      cpu,
      prepare: prepared - start,
      submit: submitted - prepared,
      wait: performance.now() - submitted,
      calls: engine.info.render.calls,
      triangles: engine.info.render.triangles,
    }
  }
}

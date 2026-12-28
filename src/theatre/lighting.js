import { byVoice } from './seating.js'

// Lamps follow sounding positions, including changes of section and moving soloist.
// Keep the crossfades on musical simulation time, independent of frame rate.
export function lights() {
  return { fade: 0, lead: 0, answer: 0, x: 0, z: 0 }
}
export function cueLights(w, run, dt) {
  const l = w.lights
  let strength = 0,
    x = 0,
    z = 0
  if (run)
    for (let i = 1; i < w.voices.length; i++) {
      const n = w.voices[i]
      if (!n) continue
      const weight = n.v ?? 1
      strength += weight
      x += byVoice[i].x * weight
      z += byVoice[i].z * weight
    }
  if (strength) {
    const blend = l.answer < 0.02 ? 1 : Math.min(1, dt * 6)
    l.x += (x / strength - l.x) * blend
    l.z += (z / strength - l.z) * blend
  }
  const level = run ? 1 : w.applause ? Math.min(1, Math.max(0, w.applause - w.time) / 2) : 0
  l.fade += Math.max(-dt * 0.9, Math.min(dt * 0.68, level - l.fade))
  l.answer += ((strength ? 1 : 0) - l.answer) * dt * (strength ? 7 : 3.8)
  l.lead += ((run && w.voices[0] ? 1 : 0) - l.lead) * dt * 5
}

// Reconstruct each visible surface from reciprocal camera depth. Lighting runs
// after restoring the static buffer so even an unmoving stage can crossfade.
export function lightPixels(target, width, height, camera, focal, w) {
  const l = w?.lights
  if (!l?.fade) return
  const { pixels, depth } = target,
    e = camera.matrixWorld.elements
  const dx = e[0] / focal,
    dz = e[2] / focal
  const red = l.fade * -0.49,
    green = l.fade * -0.46,
    blue = l.fade * -0.21
  const lead = l.fade * (0.49 + 0.18 * l.lead),
    answer = l.fade * (0.21 + 0.38 * l.answer)
  for (let row = 0, p = 0; row < height; row++) {
    const y = (height * 0.5 - 0.5 - row) / focal
    let rx = e[4] * y - e[8] - (width * 0.5 - 0.5) * dx,
      rz = e[6] * y - e[10] - (width * 0.5 - 0.5) * dz
    for (let col = 0; col < width; col++, p++, rx += dx, rz += dz) {
      if (!depth[p]) continue
      const d = 1 / depth[p],
        x = e[12] + rx * d,
        z = e[14] + rz * d
      const sx = x - w.x,
        sz = z - w.z,
        ax = x - l.x,
        az = z - l.z
      const solo = Math.max(0, 1 - (sx * sx + sz * sz) / 11)
      const band = Math.max(0, 1 - ((ax * ax) / 114 + (az * az) / 49))
      const baton = Math.max(0, 1 - (x * x + (z - 6.1) * (z - 6.1)) / 7)
      const warm = lead * solo * solo + l.fade * 0.28 * baton * baton
      const fill = answer * band
      const c = pixels[p]
      pixels[p] =
        0xff000000 |
        Math.min(255, (c & 255) * (1 + red + warm + fill)) |
        (Math.min(255, ((c >> 8) & 255) * (1 + green + 0.89 * warm + 0.94 * fill)) << 8) |
        (Math.min(255, ((c >> 16) & 255) * (1 + blue + 0.44 * warm + 0.46 * fill)) << 16)
    }
  }
}

// Apply the same pools in display space after WebGL lighting and fog. Derive
// world coordinates from the final vertex so instance transforms are included.
export function stageShader() {
  const focus = { value: [0, 0, 0, 0] },
    cast = { value: [0, 0, 0] }
  const materials = new WeakSet()
  function install(shader) {
    shader.uniforms.uFocus = focus
    shader.uniforms.uCast = cast
    shader.vertexShader =
      'varying vec2 vStage;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vStage = cameraPosition.xz+vec2(dot(viewMatrix[0].xyz,mvPosition.xyz),dot(viewMatrix[2].xyz,mvPosition.xyz));
    `,
      )
    shader.fragmentShader =
      'varying vec2 vStage; uniform vec4 uFocus; uniform vec3 uCast;\n' +
      shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
      #include <fog_fragment>
      vec2 solo = vStage-uFocus.xy, band=vStage-uCast.xy, baton=vStage-vec2(0.,6.1);
      float a=max(0.,1.-dot(solo,solo)/11.), b=max(0.,1.-dot(band,band/vec2(114.,49.))), c=max(0.,1.-dot(baton,baton)/7.);
      float warm=(.49+.18*uFocus.w)*a*a+.28*c*c;
      float fill=(.21+.38*uCast.z)*b;
      gl_FragColor.rgb*=1.+uFocus.z*(vec3(-.49,-.46,-.21)+warm*vec3(1.,.89,.44)+fill*vec3(1.,.94,.46));
    `,
      )
  }
  return (scene, w) => {
    const l = w.lights
    focus.value = [w.x, w.z, l.fade, l.lead]
    cast.value = [l.x, l.z, l.answer]
    scene.traverseVisible((o) => {
      const m = o.material
      if (!m || materials.has(m) || m.transparent || Array.isArray(m)) return
      materials.add(m)
      m.onBeforeCompile = install
      m.needsUpdate = true
    })
  }
}

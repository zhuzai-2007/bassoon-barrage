import { glowPoints } from './return.js'
const centres = new Float32Array(96 * 4)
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
  if (!l) return
  const night = glowPoints(w, centres)
  if (!l.fade && !night) return
  const { pixels, depth } = target,
    e = camera.matrixWorld.elements
  const dx = e[0] / focal,
    dz = e[2] / focal,
    dy = e[1] / focal
  const red = l.fade * -0.49,
    green = l.fade * -0.46,
    blue = l.fade * -0.21
  const lead = l.fade * (0.49 + 0.18 * l.lead),
    answer = l.fade * (0.24 + 0.49 * l.answer)
  for (let row = 0, p = 0; row < height; row++) {
    const y = (height * 0.5 - 0.5 - row) / focal
    let ry = e[5] * y - e[9] - (width * 0.5 - 0.5) * dy,
      rx = e[4] * y - e[8] - (width * 0.5 - 0.5) * dx,
      rz = e[6] * y - e[10] - (width * 0.5 - 0.5) * dz
    for (let col = 0; col < width; col++, p++, rx += dx, ry += dy, rz += dz) {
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
      // The pipe mouths and sconce banks have their own amber footlights.
      let amber = 0,
        cool = 0
      if (z < -6.22 && z > -7.04 && Math.abs(x) < 9.75) {
        const h = e[13] + ry * d
        const offset = x - 4 * Math.round(x / 4)
        const v = h - 2.34
        amber =
          Math.min(1, Math.max(0, h - 0.5)) *
          l.fade *
          (0.09 + 0.51 / (1 + v * v * 0.47)) *
          (1 - offset * offset * 0.11)
        cool = 0.59 * l.fade * Math.max(0, 1 - Math.abs(h - 5.6) * 0.285)
      } else if (Math.abs(x) > 11.45 && z > -6 && z < 17.5) {
        const h = e[13] + ry * d - 4,
          u = z + 4.5 - 3.4 * Math.round((z + 4.5) / 3.4)
        amber = (l.fade * 2.1) / (1 + 5 * u * u + 1.5 * h * h)
      }
      let lamp = 0
      if (night && z > 8.25 && z < 14.1 && Math.abs(x) < 7) {
        const col = Math.max(
          0,
          Math.min(15, Math.round((x + 0.196 - (x < -0.19 ? -0.5 : 0.5)) / 0.75 + 7.5)),
        )
        const row = Math.max(0, Math.min(5, Math.round((z - 8.744) / 0.95)))
        const k = 4 * (row * 16 + col)
        const dist =
          (x - centres[k]) ** 2 + (e[13] + ry * d - centres[k + 1]) ** 2 + (z - centres[k + 2]) ** 2
        lamp = (night * centres[k + 3] * 2.52) / (1 + 26 * dist)
      }
      const c = pixels[p]
      pixels[p] =
        0xff000000 |
        Math.min(
          255,
          (c & 255) * (1 + red + warm + fill + amber - night * 0.7 + lamp) + amber * 10,
        ) |
        (Math.min(
          255,
          ((c >> 8) & 255) *
            (1 +
              green -
              night * 0.65 +
              lamp +
              0.89 * warm +
              0.94 * fill +
              amber * 0.77 +
              cool * 0.54) +
            10 * cool,
        ) <<
          8) |
        (Math.min(
          255,
          ((c >> 16) & 255) *
            (1 +
              blue -
              night * 0.41 +
              lamp +
              0.44 * warm +
              0.46 * fill +
              amber * 0.19 +
              cool * 0.6) +
            18 * cool,
        ) <<
          16)
    }
  }
}

// Apply the same pools in display space after WebGL lighting and fog. Derive
// world coordinates from the final vertex so instance transforms are included.
export function stageShader() {
  const focus = { value: [0, 0, 0, 0] },
    cast = { value: [0, 0, 0] }
  const lights = { value: new Float32Array(384) },
    night = { value: 0 }
  const materials = new WeakSet()
  function install(shader) {
    shader.uniforms.uLamps = lights
    shader.uniforms.uNight = night
    shader.uniforms.uFocus = focus
    shader.uniforms.uCast = cast
    shader.vertexShader =
      'varying vec3 vStage;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vStage = cameraPosition+mvPosition.xyz*mat3(viewMatrix);
    `,
      )
    shader.fragmentShader =
      'varying vec3 vStage; uniform vec4 uFocus; uniform vec3 uCast; uniform vec4 uLamps[96]; uniform float uNight;\n' +
      shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
      #include <fog_fragment>
      vec2 solo = vStage.xz-uFocus.xy, band=vStage.xz-uCast.xy, baton=vStage.xz-vec2(0.,6.1);
      float a=max(0.,1.-dot(solo,solo)/11.), b=max(0.,1.-dot(band,band/vec2(114.,49.))), c=max(0.,1.-dot(baton,baton)/7.);
      float warm=(.49+.18*uFocus.w)*a*a+.28*c*c;
      float fill=(.24+.49*uCast.z)*b;
      float amber=0., cool=0.;
      if(vStage.z< -6.22 && vStage.z> -7.04 && abs(vStage.x)<9.75){
        float u=mod(vStage.x+2.,4.)-2., v=vStage.y-2.34;
        amber=clamp(vStage.y-.5,0.,1.)*(.09+.51/(1.+v*v*.47))*(1.-u*u*.11);
        cool=.59*max(0.,1.-abs(vStage.y-5.6)*.285);
      }else if(abs(vStage.x)>11.45 && vStage.z> -6. && vStage.z<17.5){
        float u=mod(vStage.z+6.2,3.4)-1.7, v=vStage.y-4.;
        amber=2.1/(1.+5.*u*u+1.5*v*v);
      }
      gl_FragColor.rgb*=1.+uFocus.z*(vec3(-.49,-.46,-.21)+warm*vec3(1.,.89,.44)+fill*vec3(1.,.94,.46)+amber*vec3(1.,.77,.19)+cool*vec3(0.,.54,.6));
      gl_FragColor.rgb+=uFocus.z*vec3(10.*amber,10.*cool,18.*cool)/255.;
      if(uNight>0.){
        float glow=0.;
        if(vStage.z>8.25 && vStage.z<14.1 && abs(vStage.x)<7.){
          int col=int(clamp(floor((vStage.x+.196-(vStage.x<-.19?-.5:.5))/.75+8.),0.,15.));
          int row=int(clamp(floor((vStage.z-8.744)/.95+.5),0.,5.));
          vec4 lamp=uLamps[row*16+col];
          vec3 delta=vStage-lamp.xyz;
          glow=lamp.w*2.52/(1.+26.*dot(delta,delta));
        }
        gl_FragColor.rgb*=1.+uNight*(glow-vec3(.7,.65,.41));
      }
    `,
      )
  }
  return (scene, w) => {
    night.value = glowPoints(w, lights.value)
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

import * as T from 'three'
import fragment from './planet.frag?raw'

function noiseField() {
  const pixels = new Uint8Array(256 * 256 * 2)
  let seed = 87472
  for (let i = 0; i < pixels.length; i += 2) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    pixels[i] = seed >>> 24
  }
  for (let i = 0; i < 65536; i++) {
    const adjacent = ((i + 37) & 255) + (((i >> 8) + 17) & 255) * 256
    pixels[2 * i + 1] = pixels[2 * adjacent]!
  }
  return pixels
}

export function createPlanet() {
  const field = new T.DataTexture(noiseField(), 256, 256, T.RGFormat)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = field.minFilter = T.LinearFilter
  field.needsUpdate = true
  const uniforms = {
    field: { value: field },
    time: { value: 0 },
    longitude: { value: 0 },
    globeToLocal: { value: new T.Matrix4() },
  }
  const planet = new T.Mesh(
    new T.SphereGeometry(1, 80, 48),
    new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms,
      fragmentShader: fragment,
      vertexShader: `out vec3 surface;
      void main(){
        surface = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    }),
  )
  const air = new T.Mesh(
    new T.SphereGeometry(1.24, 64, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 facing;
      void main(){ facing = normalMatrix * normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 facing;
      void main(){
        vec3 n = normalize(facing);
        vec3 glow=mix(vec3(.28,.38,1.),vec3(1.,.59,.21),smoothstep(-.4,.66,n.y-n.x));
        gl_FragColor=vec4(glow, .81*pow(clamp(abs(n.z)*1.74,0.,1.),7.));
      }`,
    }),
  )
  planet.add(air)
  return { planet, uniforms, field }
}

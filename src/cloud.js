import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, PerspectiveCamera,
  Points, Scene, ShaderMaterial, WebGLRenderer,
} from 'three'

const cameraDistance = 76

export function makeCloud(canvas, context) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(40, 1, 1, 150)
  camera.position.z = cameraDistance

  const material = new ShaderMaterial({
    uniforms: {
      pixelScale: { value: 1 },
      cameraDistance: { value: cameraDistance },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 tone;
      attribute float diameter;
      uniform float pixelScale;
      uniform float cameraDistance;
      varying vec4 shade;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        float perspective = cameraDistance / -eye.z;
        shade = tone;
        shade.a *= clamp(perspective, .65, 1.15);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = max(3., diameter * 3.5 * pixelScale * perspective);
      }`,
    fragmentShader: `
      varying vec4 shade;
      void main() {
        float r = length(gl_PointCoord - .5) * 7.;
        float aa = min(.85, fwidth(r) * .52);
        float core = 1. - smoothstep(1. - aa, 1. + aa, r);
        float halo = .15 * exp(-.36 * r * r);
        gl_FragColor = vec4(shade.rgb, min(1., shade.a * (core + halo)));
      }`,
  })
  const cloud = new Points(new BufferGeometry(), material)
  cloud.frustumCulled = false
  scene.add(cloud)
  let positions, colors

  return {
    allocate(particles) {
      const geometry = new BufferGeometry()
      const count = particles.length
      positions = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage)
      colors = new BufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage)
      const sizes = Float32Array.from(particles, particle => particle.size)
      geometry.setAttribute('position', positions)
      geometry.setAttribute('tone', colors)
      geometry.setAttribute('diameter', new BufferAttribute(sizes, 1))
      cloud.geometry.dispose()
      cloud.geometry = geometry
    },

    resize(width, height, scale) {
      const dpr = Math.min(devicePixelRatio, 2)
      renderer.setPixelRatio(dpr)
      renderer.setSize(width, height, false)
      material.uniforms.pixelScale.value = dpr * Math.min(1.12, Math.max(.82, scale / 13))
      // Match the 32-unit drawing grid at z=0 regardless of viewport aspect ratio.
      camera.aspect = width / height
      camera.fov = 2 * Math.atan(height / (2 * scale * cameraDistance)) * 180 / Math.PI
      camera.updateProjectionMatrix()
    },

    set(index, particle, red, green, blue, opacity) {
      positions.setXYZ(index, particle.x, -particle.y, particle.z)
      colors.setXYZW(index, red / 255, green / 255, blue / 255, opacity)
    },

    draw(offsetX, offsetY, pitch, yaw) {
      cloud.position.set(offsetX, -offsetY, 0)
      cloud.rotation.set(pitch, yaw, 0)
      positions.needsUpdate = colors.needsUpdate = true
      renderer.render(scene, camera)
    },
  }
}

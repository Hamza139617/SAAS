import { AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderer } from 'three'

export function makeCloud(canvas,context) {
  const renderer = new WebGLRenderer({canvas,context,alpha:true,premultipliedAlpha:false})
  const scene = new Scene()
  const camera = new OrthographicCamera(-1,1,1,-1,.1,50)
  camera.position.z = 10
  const material = new ShaderMaterial({
    uniforms:{ dpr:{value:1} },
    transparent:true, blending:AdditiveBlending, depthWrite:false,
    vertexShader:`
      attribute vec4 tone;
      attribute float diameter;
      uniform float dpr;
      varying vec4 shade;
      void main() {
        shade = tone;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_PointSize = diameter * 5. * dpr;
      }`,
    fragmentShader:`
      varying vec4 shade;
      void main() {
        float r = length(gl_PointCoord - .5) * 10.;
        float glow = .34 * exp(-r*r*.16);
        float core = 1. - smoothstep(.6,1.25,r);
        gl_FragColor = vec4(shade.rgb,shade.a*(core+glow));
      }`,
  })
  const cloud = new Points(new BufferGeometry(),material)
  cloud.frustumCulled = false
  scene.add(cloud)
  let xyz,tone,diameter
  const attribute = (n,d) => new BufferAttribute(new Float32Array(n*d),d).setUsage(DynamicDrawUsage)
  return {
    allocate(n) {
      cloud.geometry.dispose()
      cloud.geometry = new BufferGeometry()
      // Each moving point carries a small cluster of finer flecks.
      n *= 4
      xyz = attribute(n,3)
      tone = attribute(n,4)
      diameter = attribute(n,1)
      cloud.geometry.setAttribute('position',xyz)
      cloud.geometry.setAttribute('tone',tone)
      cloud.geometry.setAttribute('diameter',diameter)
    },
    resize(w,h) {
      const dpr = Math.min(devicePixelRatio,2)
      material.uniforms.dpr.value = dpr
      renderer.setPixelRatio(dpr)
      renderer.setSize(w,h,false)
      Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
      camera.updateProjectionMatrix()
    },
    set(i,x,y,z,size,light,r,g,b,flecks) {
      for (let k=0;k<4;k++) {
        const j = i*4+k
        xyz.setXYZ(j,x+flecks[k*2],y+flecks[k*2+1],z)
        tone.setXYZW(j,r/255,g/255,b/255,k ? light*.82 : light)
        diameter.setX(j,k ? 1.12+size*.24 : size)
      }
    },
    draw() {
      xyz.needsUpdate = tone.needsUpdate = diameter.needsUpdate = true
      renderer.render(scene,camera)
    },
  }
}

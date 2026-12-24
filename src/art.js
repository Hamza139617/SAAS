import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
const tau = Math.PI * 2
const mix = (a,b,t) => a + (b-a)*t
const clamp = v => Math.max(0,Math.min(1,v))
const ease = t => t*t*(3-2*t)
function generator(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

// Sample strips around the same center lines as the 32-unit brand mark.
function logo(t, v) {
  if (t < .3) return [5.75+v*2.75, mix(30,2,t/.3)]
  if (t < .43) return [mix(8.5,17.5,(t-.3)/.13),4.75+v*2.75]
  if (t < .69) {
    const angle = Math.PI*((t-.43)/.26-.5)
    return [17.5+Math.cos(angle)*(6+v*2.75),10.75+Math.sin(angle)*(6+v*2.75)]
  }
  if (t < .8) return [mix(17.5,11,(t-.69)/.11),16.75+v*2.75]
  return [17.75+3.75*v+7.5*(t-.8)/.2,21.5+8.5*(t-.8)/.2]
}

function stroke(path,t,width,v) {
  const lengths = path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]))
  let s = t*lengths.reduce((a,b)=>a+b)
  for (let i=0; i<lengths.length; i++) {
    const n = lengths[i]
    if (s<=n || i===lengths.length-1) {
      const [x,y] = path[i], [a,b] = path[i+1]
      return [mix(x,a,s/n)-(b-y)*width*v/n,mix(y,b,s/n)+(a-x)*width*v/n]
    }
    s -= n
  }
}

function shape(index,t,v) {
  if (!index) return logo(t,v)
  if (index===1) {
    if (t<.7) return stroke([[6,29],[6,3],[19,3],[26,10],[26,29],[6,29]],t/.7,.72,v)
    if (t<.79) return stroke([[19,3],[19,10],[26,10]],(t-.7)/.09,.65,v)
    const line = (t-.79)/.07
    return [10.5+(line%1)*(line>2?7:11),14.5+Math.floor(line)*4+v*.62]
  }
  if (index===2) {
    if (t<.25) return stroke([[10,6],[10,3],[29,3],[29,20],[26,20]],t*4,.67,v)
    if (t<.5) return stroke([[6,10],[6,7],[25,7],[25,24],[22,24]],(t-.25)*4,.67,v)
    return stroke([[2,11],[9,11],[11,13],[21,13],[21,28],[2,28],[2,11]],(t-.5)*2,.78,v)
  }
  if (index===3) {
    const a = t*5.45+.03
    return [16+Math.cos(a)*(12+1.35*v),16+Math.sin(a)*(12+1.35*v)]
  }
  // Extend both edges to the same miter at the checkmark's corner.
  const d = v*1.58
  return stroke([[3-d,15+d],[12,24+2*d],[29+d,7+d]],t,0,0)
}

// Paint the distant star field once, then translate it as a separate layer.
function drawSky(el,mobile) {
  const canvas = document.createElement('canvas')
  const w = 1060, h = 800
  canvas.width = w*1.5
  canvas.height = h*1.5
  const ctx = canvas.getContext('2d')
  ctx.scale(1.5,1.5)
  const rand = generator(272)
  for (let i=0; i<(mobile?4400:12500); i++) {
    const x = rand()*w
    const wave = i%3
    const spread = (rand()+rand()+rand()-1.5)
    const y = i%5===0 ? h*rand() : 438 - .26*(x-510) + Math.sin(x/90+wave*.62)*65 + spread*(24+rand()**2*175)
    const opacity = Math.min(1,(x-150)/260,(w-x)/180,y/160,(h-y)/160)
    if (opacity<=0) continue
    const size = .45+rand()**6*1.85
    ctx.fillStyle = rand()>.28 && (x>530 || y>520) ? '#9185ff' : '#5cffdd'
    ctx.globalAlpha = opacity * (.16+rand()**2*.75)
    ctx.beginPath()
    ctx.arc(x,y,size/2,0,tau)
    ctx.fill()
  }
  el.replaceChildren(canvas)
}

function generate(count) {
  const random = generator(89)
  const particles = []
  const frames = Array.from({ length: 5 }, () => [])
  for (let i = 0; i < count; i++) {
    const t = (i + random()) / count
    const edge = random() < .13
    const v = (random() < .5 ? -1 : 1) * (edge ? .93 + random() * .07 : random())
    const phase = random() * tau
    const depth = random() * 2 - 1
    const scatter = random() ** 9
    const radius = scatter * 7
    const dx = Math.cos(phase) * radius
    const dy = Math.sin(phase) * radius
    const size = 1.2 + random() ** 1.7 * 2.15 + (random() > .965 ? 1.15 : 0)
    const light = (.52 + random() * .48) * (1 - scatter * .6)
    const z = depth * (2.2 - Math.abs(v) + scatter * 11)
    particles.push({
      t, phase, size, light, scatter,
      speed: .7 + random() * 1.25,
      frequency: 14 + random() * 9 - scatter * 4,
      x: (random() - .5) * 54, y: (random() - .5) * 50, z: depth * 13,
      vx: 0, vy: 0, vz: 0,
    })

    frames.forEach((frame, index) => {
      const [x, y] = shape(index, t, v)
      let violet = clamp((y + x - 24) / 30)
      let layer = z * .6
      if (index === 0) {
        violet = ease(clamp((x * .48 + y * .84 - depth * 3 - 16) / 12))
        layer = z
      } else if (index === 2) {
        // Each sheet occupies its own plane, with the front edge closest to the camera.
        violet = t < .25 ? 1 : t < .5 ? .55 : 0
        layer += t < .25 ? -3 : t < .5 ? 0 : 3
      } else if (index === 4) {
        violet = 0
      }
      const color = [mix(55, 145, violet), mix(255, 123, violet), mix(200, 255, violet)]
      const shine = clamp((size - 2.9) * .42)
      frame.push([x - 16 + dx, y - 16 + dy, layer, ...color.map(c => mix(c, 255, shine))])
    })
  }
  return { frames, particles }
}

function drawStill(slot, width, height, scale, particles, frame) {
  const still = document.createElement('canvas')
  still.width = width * 2
  still.height = height * 2
  const ctx = still.getContext('2d')
  ctx.scale(2, 2)
  frame.forEach(([x, y, , r, g, b], i) => {
    const { size, light } = particles[i]
    ctx.fillStyle = `rgba(${r},${g},${b},${light})`
    ctx.beginPath()
    ctx.arc(width / 2 + x * scale, height / 2 + y * scale, size * .55, 0, tau)
    ctx.fill()
  })
  slot.replaceChildren(still)
}

// Integrate a damped spring in small steps so the response is stable at low frame rates.
function advance(p, x, y, z, dt, steps) {
  const stiffness = p.frequency * p.frequency
  const drag = p.frequency * 1.38
  for (let i = 0; i < steps; i++) {
    p.vx += ((x - p.x) * stiffness - p.vx * drag) * dt
    p.vy += ((y - p.y) * stiffness - p.vy * drag) * dt
    p.vz += ((z - p.z) * stiffness - p.vz * drag) * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.z += p.vz * dt
  }
}

function simulate(gpu, data, position, time, delta, intro, cursor, snap) {
  const index = Math.floor(position)
  const amount = position - index
  const source = data.frames[index]
  const target = data.frames[Math.min(index + 1, 4)]
  const steps = Math.max(1, Math.ceil(delta * 100))

  for (let i = 0; i < data.particles.length; i++) {
    const p = data.particles[i]
    const from = source[i]
    const to = target[i]
    const f = ease(clamp(amount * 1.22 - p.t * .22))
    const arc = Math.sin(f * Math.PI)
    const phase = time * p.speed + p.phase
    const drift = .15 + p.scatter * 1.65
    let x = mix(from[0], to[0], f) + Math.cos(phase) * drift
    let y = mix(from[1], to[1], f) + Math.sin(phase * 1.23) * drift
    let z = mix(from[2], to[2], f) + Math.sin(phase) * drift
    // A slow current moves neighboring points together beneath the individual drift.
    x += Math.sin(y * .33 + time * 1.6) * .18
    y += Math.cos(x * .28 - time * 1.35) * .16
    // Open the silhouette in depth as well as across the screen during a morph.
    x += arc * Math.cos(p.phase) * 4
    y -= arc * (Math.sin(p.t * Math.PI) * 5 + Math.sin(p.phase) * 3)
    z += arc * Math.sin(p.phase * 2) * 10

    // A local vortex pushes points outward and sideways. The spring pulls them back.
    const dx = x - cursor.x
    const dy = y - cursor.y
    const distanceSq = dx * dx + dy * dy
    let force = 0
    if (cursor.strength > 0 && distanceSq < 36) {
      force = cursor.strength * (1 - distanceSq / 36) ** 2
      const push = force * 3 / Math.sqrt(distanceSq + .45)
      x += (dx - dy * .65) * push
      y += (dy + dx * .65) * push
      z += force * 3.5
    }

    const arrival = clamp((intro - p.t * .56) * 5)
    if (snap) {
      p.x = x
      p.y = y
      p.z = z
      p.vx = p.vy = p.vz = 0
    } else if (arrival > 0) {
      advance(p, x, y, z, delta / steps, steps)
    }
    const shimmer = .95 + .14 * Math.sin(phase * 1.7) + .16 * Math.cos(phase * .8)
    const opacity = p.light * (shimmer + force * .45) * (.28 + .82 * arrival)
    gpu.set(i, p, mix(from[3], to[3], f), mix(from[4], to[4], f), mix(from[5], to[5], f), opacity)
  }
}

export async function setupArt() {
  const hero = document.querySelector('.hero-art')
  const walk = document.querySelector('.walk-art')
  const steps = [...document.querySelectorAll('.steps article')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const small = matchMedia('(max-width: 760px)')
  const slots = [hero, walk].map(el => el.querySelector('.art-slot'))
  const skies = [hero, walk].map(el => el.querySelector('.nebula'))
  const canvas = document.createElement('canvas')
  const pointer = { x: 0, y: 0, active: false, movedAt: 0 }
  const cursor = { x: 0, y: 0, strength: 0 }
  const scroll = { step: 0 }
  let gpu, data, region, raf, marker
  let width, height, scale
  let mouseX = 0, mouseY = 0, travel = 0, elapsed = 0, lastTime = 0
  const staticMode = () => !gpu || reduced.matches

  async function loadRenderer() {
    if (gpu || reduced.matches) return
    const context = canvas.getContext('webgl2', { alpha: true })
    if (!context) return
    try {
      const { makeCloud } = await import('./cloud.js')
      gpu = makeCloud(canvas, context)
      if (data) gpu.allocate(data.particles)
    } catch (err) {
      console.warn('Using static artwork', err)
    }
  }

  function resize() {
    const count = small.matches ? 1500 : 5600
    if (data?.particles.length !== count) {
      data = generate(count)
      gpu?.allocate(data.particles)
      skies.forEach(sky => drawSky(sky, small.matches))
    }
    region = null
    render()
  }

  function render() {
    cancelAnimationFrame(raf)
    const a = hero.getBoundingClientRect()
    const b = walk.getBoundingClientRect()
    const inHero = a.bottom > 0 && a.top < innerHeight
    const inWalk = b.bottom > 0 && b.top < innerHeight
    if (document.hidden || (!inHero && !inWalk)) {
      lastTime = 0
      return
    }
    const which = inHero ? 0 : 1
    const position = inHero ? 0 : clamp(scroll.step / 4) * 4
    const nextMarker = staticMode() ? Math.round(position) : -1
    const changed = region !== which || marker !== nextMarker
    if (changed) {
      const slot = slots[which]
      width = slot.clientWidth
      height = slot.clientHeight
      if (!width || !height) return
      region = which
      marker = nextMarker
      scale = Math.min(width / 42, height / 44)
      if (staticMode()) {
        skies.forEach(sky => sky.style.removeProperty('transform'))
        drawStill(slot, width, height, scale, data.particles, data.frames[marker])
      } else {
        gpu.resize(width, height, scale)
        slot.replaceChildren(canvas)
      }
    }
    if (staticMode()) return

    const now = performance.now()
    const delta = lastTime ? Math.min(.065, (now - lastTime) / 1000) : 0
    lastTime = now
    elapsed += delta
    const follow = 1 - Math.exp(-delta * 8)
    const rect = inHero ? a : b
    const localX = pointer.x - rect.left - width / 2
    const localY = pointer.y - rect.top - height / 2
    const aimX = pointer.active ? Math.tanh(localX / width * 3) : 0
    const aimY = pointer.active ? Math.tanh(localY / height * 3) : 0
    mouseX += (aimX - mouseX) * follow
    mouseY += (aimY - mouseY) * follow

    // The sticky walkthrough needs an independent scroll reference. Its own
    // bounding box stops moving as soon as it reaches the top of the panel.
    let scrollTarget
    if (inHero) {
      const distance = small.matches ? (innerHeight - height) / 2 - a.top : window.scrollY
      scrollTarget = Math.tanh(distance / height * 1.35)
    } else {
      const firstTop = steps[0].getBoundingClientRect().top
      scrollTarget = Math.tanh(-firstTop / innerHeight - .55)
    }
    const scrollFollow = changed || !delta ? 1 : 1 - Math.exp(-delta * 14)
    travel += (scrollTarget - travel) * scrollFollow

    const offsetX = 1.5 * mouseX + (inHero ? .5 : 1.35) * travel
    const offsetY = 1.1 * mouseY + (inHero ? 5.6 : 2.1) * travel
    const pitch = .17 * mouseY + .23 * travel
    const yaw = .25 * mouseX - .17 * travel + .045 * Math.sin(elapsed * .65)
    const skyX = -scale * (2.4 * mouseX + 4 * travel)
    const skyY = -scale * (1.8 * mouseY + 6 * travel)
    skies[which].style.transform = `translate3d(${skyX}px, ${skyY}px, 0)`

    cursor.x = localX / scale - offsetX
    cursor.y = localY / scale - offsetY
    const idle = Math.max(0, now - pointer.movedAt - 150)
    cursor.strength = pointer.active && idle < 2000 ? Math.exp(-idle / 380) : 0
    const intro = inHero ? elapsed : 1
    const snap = (changed || !delta) && (!inHero || elapsed > 1)
    simulate(gpu, data, position, elapsed, delta, intro, cursor, snap)
    gpu.draw(offsetX, offsetY, pitch, yaw)
    raf = requestAnimationFrame(render)
  }

  await loadRenderer()
  resize()
  steps.forEach((article, i) => {
    gsap.fromTo(scroll, { step: i }, {
      step: i + 1, ease: 'none', immediateRender: false,
      onUpdate: () => { if (staticMode()) render() },
      scrollTrigger: {
        trigger: article, scrub: true, invalidateOnRefresh: true,
        start: () => i === 0 ? 'top bottom' : 'top ' + (small.matches ? '85%' : '76%'),
        end: () => i === 0 ? 'top 42%' : 'top ' + (small.matches ? '55%' : '30%'),
      },
    })
  })

  function trackPointer(event) {
    pointer.x = event.clientX
    pointer.y = event.clientY
    pointer.movedAt = performance.now()
    pointer.active = true
  }
  function releasePointer() {
    pointer.active = false
  }
  document.addEventListener('pointermove', trackPointer, { passive: true })
  document.addEventListener('pointerdown', trackPointer, { passive: true })
  document.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') releasePointer()
  })
  document.addEventListener('pointercancel', releasePointer)
  document.documentElement.addEventListener('pointerleave', releasePointer)
  window.addEventListener('blur', releasePointer)
  canvas.addEventListener('webglcontextlost', () => {
    gpu = null
    resize()
  })
  document.addEventListener('visibilitychange', render)
  reduced.addEventListener('change', async () => {
    await loadRenderer()
    resize()
  })
  const observer = new IntersectionObserver(render)
  const sizes = new ResizeObserver(resize)
  for (const el of [hero, walk]) {
    observer.observe(el)
    sizes.observe(el)
  }
  ScrollTrigger.refresh()
}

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

// A faint, stationary field behind the interactive cloud.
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
  const rand = generator(89)
  const start = []
  const meta = []
  const frames = Array.from({length:5},()=>[])
  for (let i=0;i<count;i++) {
    const t = (i+rand())/count
    const edge = rand()<.2
    const v = (rand()>.5?1:-1)*(edge ? .95+rand()*.05 : rand())
    const z = rand() * 2 - 1
    const phase = rand()*tau
    const dist = rand()**13*6
    const dx = Math.cos(phase)*dist, dy = Math.sin(phase)*dist
    const size = .95+rand()**2*2.2+(rand()>.95?1.5:0)
    const light = (.45+rand()*.55)*(edge?1.22:1)*(.98-dist*.09)
    const flecks = [0,0]
    for (let j=0;j<6;j++) flecks.push((rand()-.5)*(count<1000 ? 11 : 18))
    meta.push({t,phase,size,light,z,flecks})
    start.push([(rand()-.5)*63,(rand()-.5)*54])
    frames.forEach((frame,index)=>{
      const [x,y] = shape(index,t,v)
      const depth = index===0 ? ease(clamp((x*.48+y*.84+z*4-16)/12)) :
        index===2 ? (t<.25?1:t<.5?.55:0) : index===4 ? 0 : clamp((y+x-24)/30)
      const color = [mix(44,138,depth),mix(252,104,depth),mix(196,255,depth)]
      const shine = Math.max(0,(size-2.85)*.42)
      frame.push([x-16+dx,y-16+dy,...color.map(c=>mix(c,255,shine))])
    })
  }
  return { frames,meta,start }
}

export async function setupArt() {
  const hero = document.querySelector('.hero-art')
  const walk = document.querySelector('.walk-art')
  const steps = [...document.querySelectorAll('.steps article')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const small = matchMedia('(max-width: 760px)')
  const slots = [hero,walk].map(e=>e.querySelector('.art-slot'))
  const canvas = document.createElement('canvas')
  const context = !reduced.matches && canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false})
  let gpu
  if (context) {
    try {
      const { makeCloud } = await import('./cloud.js')
      gpu = makeCloud(canvas,context)
    } catch (err) {
      console.warn('Using static artwork',err)
    }
  }
  let data, count, progress = 0, intro = 0, region, raf, last
  let mouseX=0, mouseY=0, goalX=0, goalY=0
  let w,h,scale
  const staticMode = () => !gpu || reduced.matches
  function resize() {
    const next = small.matches?720:2600
    if (count!==next) {
      count = next
      data = generate(count)
      gpu?.allocate(count)
      document.querySelectorAll('.nebula').forEach(e=>drawSky(e,small.matches))
    }
    region = null
    render()
  }
  function render() {
    cancelAnimationFrame(raf)
    if (document.hidden) return
    const now = performance.now()
    const a = hero.getBoundingClientRect(), b = walk.getBoundingClientRect()
    const which = a.bottom>0 && a.top<innerHeight ? 0 : b.top<innerHeight && b.bottom>0 ? 1 : -1
    if (which<0) return
    const isStatic = staticMode()
    const position = which ? progress : 0
    const idx = Math.floor(position)
    const amount = position-idx
    const marker = isStatic ? Math.round(position) : -1
    if (region!==which || last!==marker) {
      const slot = slots[which]
      region = which
      last = marker
      w = slot.clientWidth
      h = slot.clientHeight
      scale = Math.min(w/42,h/44)
      if (!w || !h) return
      if (isStatic) {
        const still = document.createElement('canvas')
        still.width=w*2
        still.height=h*2
        const ctx = still.getContext('2d')
        ctx.scale(2,2)
        data.frames[marker].forEach(([x,y,r,g,b],i)=>{
          const { size,light,flecks } = data.meta[i]
          ctx.fillStyle = `rgba(${r},${g},${b},${light})`
          for (let j=0;j<4;j++) {
            ctx.beginPath()
            ctx.arc(w/2+x*scale+flecks[j*2],h/2+y*scale+flecks[j*2+1],j ? .85 : size*.72,0,tau)
            ctx.fill()
          }
        })
        slot.replaceChildren(still)
      } else {
        gpu.resize(w,h)
        slot.replaceChildren(canvas)
      }
    }
    if (isStatic) return
    mouseX += (goalX-mouseX)*.06
    mouseY += (goalY-mouseY)*.06
    const frame = data.frames[idx], dest = data.frames[Math.min(idx+1,4)]
    const fan = Math.sin(amount*Math.PI)
    for (let i=0;i<count;i++) {
      const {t,phase,size,light,z,flecks} = data.meta[i]
      const from=frame[i], to=dest[i]
      const entrance = which ? 1 : ease(clamp(intro*1.58-t*.58))
      const f = ease(clamp(amount*1.22-t*.22))
      const drift = Math.sin(now*.0013+phase)
      const x = mix(data.start[i][0],mix(from[0],to[0],f),entrance) + fan*z*5 + mouseX*z*.8 + drift*.055
      const y = mix(data.start[i][1],mix(from[1],to[1],f),entrance) - fan*(Math.sin(t*3.14)*6+Math.sin(phase)*3) + mouseY*z*.8 + drift*.075
      const brightness = light*(.95+drift*.15+Math.sin(now*.002-phase)*.1)*(.24+.76*entrance)
      gpu.set(i,x*scale,-y*scale,z,size*(which ? 1.1 : 1.32),brightness,
        mix(from[2],to[2],f),mix(from[3],to[3],f),mix(from[4],to[4],f),flecks)
    }
    gpu.draw()
    raf = requestAnimationFrame(render)
  }

  const formation = { value:0 }
  gsap.to(formation,{value:1,duration:1.1,ease:'power2.out',onUpdate:()=>{intro=formation.value}})
  const scroll = { step:0 }
  steps.forEach((article,i)=>{
    gsap.fromTo(scroll,{step:i},{step:i+1,ease:'none',immediateRender:false,
      onUpdate:()=>{ progress = scroll.step; if (staticMode()) render() },
      scrollTrigger:{trigger:article,scrub:true,invalidateOnRefresh:true,
        start:()=>i===0?'top bottom':'top '+(small.matches?'85%':'76%'),
        end:()=>i===0?'top 42%':'top '+(small.matches?'55%':'30%')}
    })
  })
  document.addEventListener('pointermove',e=>{
    goalX=e.clientX/innerWidth-.5
    goalY=e.clientY/innerHeight-.5
  },{passive:true})
  canvas.addEventListener('webglcontextlost',()=>{gpu=null;resize()})
  document.addEventListener('visibilitychange',render)
  reduced.addEventListener('change',resize)
  const observer = new IntersectionObserver(render)
  const sizes = new ResizeObserver(resize)
  for (const el of [hero,walk]) {observer.observe(el);sizes.observe(el)}
  resize()
  ScrollTrigger.refresh()
}

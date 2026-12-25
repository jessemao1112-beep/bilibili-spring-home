const $ = selector => document.querySelector(selector)
const banner = $('.bili-header__banner'), slot = $('.recommended-swipe-core')
const focusVideo = $('#focusMovie'), hero = document.createElement('video')
const settings = $('#settings section'), gear = $('#gear'), skip = $('#skipIntro')
const bannerSwitch = $('#bannerSwitch'), focusSwitch = $('#focusSwitch')
hero.id = 'bannerMovie'
hero.setAttribute('aria-label','版头视频')
hero.src = 'assets/测试视频2.mp4'
hero.loop = hero.muted = hero.playsInline = true
const stage = document.createElement('div')
stage.className = 'banner-stage'
stage.innerHTML = '<div class="festival-info"><span>进入B站春节频道，发现更多精彩内容</span><button type="button">立即围观</button></div>'
const videoViewport = document.createElement('div')
videoViewport.className = 'video-viewport'
videoViewport.append(hero)
stage.prepend(videoViewport)
const closeBanner = document.createElement('button')
closeBanner.type = 'button'
closeBanner.className = 'close-banner'
closeBanner.setAttribute('aria-label', '收起版头视频')
closeBanner.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 10.5 8 5.5 13 10.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>收起'
let resumeAfterFold = false
closeBanner.onclick = () => {
  if (!bannerSwitch.checked || intro) return
  resumeAfterFold = true
  bannerSwitch.click()
}
const leftCurtain = document.createElement('div')
leftCurtain.className = 'left-curtain'
banner.prepend(leftCurtain)
banner.append(stage, closeBanner)
banner.insertAdjacentHTML("beforeend", `
  <div class="spring-static">
    <div class="spring-greeting">B站春节频道</div>

  </div>
`)
const stageTitle = banner.querySelector('.spring-greeting').cloneNode(false)
stageTitle.append('B站', document.createElement('br'), '春节频道')
const friends = new Image()
friends.className = 'festival-friends'
friends.src = 'assets/festival-friends.png'
friends.alt = ''
stage.append(friends, stageTitle)
let intro = false, shrinking = false

let transferred = false, previousFocus = false
function movePlayer(toFocus) {
  const parent = toFocus ? document.body : videoViewport
  if (parent.moveBefore) parent.moveBefore(hero, parent.firstChild)
  else parent.prepend(hero)
  transferred = toFocus
  hero.classList.toggle('in-focus',toFocus)
  hero.controls = false
  hero.setAttribute('aria-label',toFocus ? '首焦视频' : '版头视频')
  if (!toFocus) {
    hero.removeAttribute('style')
    hero.muted = true
  }
  toggleFocus()
}
function resumeInFocus() {
  previousFocus = focusSwitch.checked
  focusSwitch.checked = true
  movePlayer(true)
}
function transferOnScroll() {
  if (banner.classList.contains("channel-open") || intro || banner.classList.contains('collapsing') || !bannerSwitch.checked || transferred || hero.getBoundingClientRect().bottom > 0) return
  const before = slot.getBoundingClientRect().top
  resumeInFocus()
  bannerSwitch.click()
  // Keep the feed anchored while removing the offscreen banner height.
  window.scrollBy({top:slot.getBoundingClientRect().top-before,behavior:'instant'})
}
window.addEventListener('scroll',transferOnScroll,{passive:true})

const focusCaption = document.createElement('button')
focusCaption.className = 'focus-caption'
focusCaption.hidden = true
focusCaption.innerHTML = '<canvas width="56" height="12" aria-hidden="true"></canvas><span>进入B站春节频道，发现更多精彩内容</span>'
const closeFocus = document.createElement('button')
closeFocus.type = 'button'
closeFocus.className = 'close-focus'
closeFocus.hidden = true
closeFocus.setAttribute('aria-label','关闭首焦视频，恢复静态首焦')
closeFocus.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
closeFocus.onclick = () => {
  previousFocus = false
  focusSwitch.checked = false
  toggleFocus()
}
document.body.append(focusCaption, closeFocus)
const tint = focusCaption.querySelector('canvas').getContext('2d')
let tintTimer
function refreshTint() {
  const video = transferred ? hero : focusVideo
  if (focusCaption.hidden || intro || document.hidden || banner.classList.contains('channel-open') || video.readyState < 2) return
  // Extend the lower edge of the current frame into the caption area.
  const h = video.videoHeight
  tint.drawImage(video,0,h*.74,video.videoWidth,h*.26,0,0,56,12)
}
function position() {
  if (intro) return
  const r = slot.getBoundingClientRect()
  const player = transferred ? hero : focusVideo
  const bounds = {
    left:r.left+scrollX+'px', top:r.top+scrollY+'px',
    width:r.width+'px', height:r.height+'px'
  }
  if (flight && transferred) {
    const {start,end,t} = flight
    for (const key of ['left','top','width','height']) {
      bounds[key] = start[key]+(end[key]-start[key])*t+'px'
    }
    hero.style.borderRadius = (16-8*t)+'px'
    focusCaption.style.opacity = Math.max(0,(t-.78)/.22)
  }
  Object.assign(player.style,bounds)
  Object.assign(focusCaption.style,bounds)
  focusCaption.hidden = player.hidden || banner.classList.contains('channel-open')
  closeFocus.hidden = !transferred || !!flight || focusCaption.hidden
  if (!closeFocus.hidden) {
    closeFocus.style.left = r.right + scrollX - 38 + 'px'
    closeFocus.style.top = r.top + scrollY + 10 + 'px'
  }
  focusCaption.style.setProperty('--blur-height', Math.max(62,r.height-r.width*9/16)+'px')
  if (focusCaption.hidden) {
    clearInterval(tintTimer)
    tintTimer = null
  } else if (!tintTimer) {
    refreshTint()
    tintTimer = setInterval(refreshTint,125)
  }
}
let collapseFrame, flight
function toggleBanner() {
  if (flight) {
    flight = null
    hero.style.removeProperty('border-radius')
    focusCaption.style.removeProperty('opacity')
  }
  if (bannerSwitch.checked) resumeAfterFold = false
  if (transferred && bannerSwitch.checked) {
    focusSwitch.checked = previousFocus
    movePlayer(false)
  }
  cancelAnimationFrame(collapseFrame)
  banner.classList.remove('collapsing')
  banner.style.removeProperty('--fold-height')
  banner.style.removeProperty('--fade-out')
  banner.style.removeProperty('--compact-height')
  banner.style.removeProperty('--reveal')
  const animate = !transferred && !bannerSwitch.checked && banner.classList.contains('playing') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (animate) {
    const from = banner.offsetHeight
    const pageBox = element => {
      const r = element.getBoundingClientRect()
      return {left:r.left+scrollX, top:r.top+scrollY, width:r.width, height:r.height}
    }
    const origin = resumeAfterFold && pageBox(hero)
    banner.classList.remove('playing')
    const to = banner.offsetHeight
    if (origin) {
      flight = {start:origin,end:pageBox(slot),t:0}
      resumeAfterFold = false
      resumeInFocus()
    }
    banner.style.setProperty('--compact-height', to+'px')
    banner.classList.add('playing', 'collapsing')
    const start = performance.now()
    function fold(now) {
      const phase = Math.min(1, Math.max(0, (now-start)/600))
      const shrink = Math.max(0, (phase-.18)/.82)
      const progress = 1 - (1-shrink)**3 * (1+3*shrink)
      const fade = Math.min(1, phase/.28)
      const reveal = Math.max(0, Math.min(1, (phase-.66)/.34))
      banner.style.setProperty('--reveal', reveal*reveal*(3-2*reveal))
      banner.style.setProperty('--fold-height', (from+(to-from)*progress)+'px')
      banner.style.setProperty('--fade-out', fade*fade*(3-2*fade))
      if (flight) flight.t = phase*phase*(3-2*phase)
      position()
      if (phase < 1) collapseFrame = requestAnimationFrame(fold)
      else {
        banner.classList.remove('playing')
        toggleBanner()
      }
    }
    fold(start)
    return
  }
  banner.classList.toggle('playing', bannerSwitch.checked)
  if (resumeAfterFold) {
    resumeAfterFold = false
    if (!intro) resumeInFocus()
  }
  if (transferred) return position()
  hero.hidden = !bannerSwitch.checked
  if(hero.hidden) hero.pause()
  else hero.play().catch(()=>{})
  position()
}
function toggleFocus() {
  if (transferred) {
    hero.hidden = !focusSwitch.checked
    if (hero.hidden) hero.pause()
    else hero.play().catch(()=>{})
  }
  focusVideo.hidden = transferred || !focusSwitch.checked
  slot.style.visibility = !focusSwitch.checked ? '' : 'hidden'
  if(focusVideo.hidden) focusVideo.pause()
  else focusVideo.play().catch(()=>{})
  position()
}
function placeSettings() {
  if (settings.hidden) return
  const rect=gear.getBoundingClientRect()
  const offset=Math.max(10,Math.min(rect.top,innerHeight-settings.offsetHeight-10))
  settings.style.top=(offset-rect.top)+'px'
}
window.addEventListener('scroll',placeSettings,{passive:true})
window.addEventListener('resize',placeSettings)
function panel(open) {
  settings.hidden = !open
  placeSettings()
  gear.setAttribute('aria-expanded', String(open))
}
gear.onclick = () => panel(settings.hidden)
bannerSwitch.onchange = toggleBanner
focusSwitch.onchange = toggleFocus
window.addEventListener('resize',position)
new ResizeObserver(position).observe(slot)
toggleBanner()
toggleFocus()

$('#launch').onclick = () => {
  panel(false)
  if (transferred) {
    hero.pause()
    hero.hidden = true
    movePlayer(false)
  }
  focusSwitch.checked = true
  toggleFocus()
  slot.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
  intro = true
  focusCaption.hidden = true
  document.documentElement.classList.add('locked')
  focusVideo.classList.add('intro')
  focusVideo.controls = false
  Object.assign(focusVideo.style,{left:'0',top:'0',width:'100vw',height:'100vh'})
  skip.hidden = false
  focusVideo.currentTime = 0
  focusVideo.play().catch(dock)
}
async function dock() {
  if(!intro || shrinking) return
  shrinking = true
  skip.hidden = true
  const r = slot.getBoundingClientRect()
  await focusVideo.animate([
    {left:'0px',top:'0px',width:innerWidth+'px',height:innerHeight+'px',borderRadius:'0px'},
    {left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:'8px'}
  ],{duration:800,easing:'cubic-bezier(.65,0,.2,1)'}).finished
  document.documentElement.classList.remove('locked')
  focusVideo.classList.remove('intro')
  focusVideo.controls = false
  intro = shrinking = false
  position()
}
focusVideo.ontimeupdate = () => {
  if(intro && focusVideo.currentTime >= 5) dock()
}
skip.onclick = dock
document.addEventListener('keydown',e=>{
  if(e.key === 'Escape') {panel(false);dock()}
})

// Cache small snow textures so soft edges and crystal branches cost one draw per flake.
const snowTextures = ['powder','flake','near','crystal'].map(kind=>{
  const tile=document.createElement('canvas')
  tile.width=tile.height=64
  const brush=tile.getContext('2d')
  brush.translate(32,32)
  const halo=brush.createRadialGradient(0,0,0,0,0,32)
  halo.addColorStop(0,'#fff')
  halo.addColorStop(.42,kind==='near'?'#f2f8ff94':'#f2fbffef')
  halo.addColorStop(.72,kind==='flake'?'#e0f4ffdf':'#d5eeff40')
  halo.addColorStop(1,'#daefff00')
  brush.fillStyle=halo
  brush.globalAlpha=kind==='crystal'?.28:1
  brush.fillRect(-32,-32,64,64)
  if(kind==='crystal'){
    brush.globalAlpha=1
    brush.strokeStyle='#f5fbff'
    brush.lineWidth=3.6
    brush.lineCap='round'
    for(let n=0;n<6;n++){
      brush.rotate(Math.PI/3)
      brush.beginPath()
      brush.moveTo(0,0);brush.lineTo(0,-28)
      brush.moveTo(-7,-21);brush.lineTo(0,-14);brush.lineTo(7,-21)
      brush.stroke()
    }
  }
  return tile
})

// Each banner keeps its own sky behind its lettering.
function setupSky(container, compact) {
  const snow = document.createElement('canvas')
  snow.className = 'snowfall'
  snow.setAttribute('aria-hidden', 'true')
  container.prepend(snow)
  const ctx = snow.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let width, height, flakes, frame, last = 0, visible = false
  let nextBurst, burst, right = Math.random() < .5
  function fireworks(time) {
    if (time >= nextBurst) {
      const side = (width-stage.offsetWidth)/2
      const x = compact ? width/2-height*(1.98+Math.random()*.16) : side*(.42+Math.random()*.31)
      right = !right
      const colors = ['#ff92cc','#ffc778','#acbaff']
      burst = {
        start:time, x:right ? width-x : x, y:compact ? height*(.419+Math.random()*.012) : 124+Math.random()*10,
        color:colors[Math.floor(Math.random()*colors.length)],
        sparks:Array.from({length:52},(_,i)=>{
          const angle = (i+Math.random()*.45)*Math.PI*2/52
          const speed = (i%3 ? 50 : 32)*(1+Math.random()*.22)
          return {dx:Math.cos(angle)*speed, dy:Math.sin(angle)*speed, life:1.1+Math.random()*.65}
        })
      }
      nextBurst = time+4200+Math.random()*3800
    }
    if (!burst) return
    const t = (time-burst.start)/1000
    if (t>1.8) {burst=null;return}
    ctx.save()
    ctx.translate(burst.x,burst.y)
    if (compact) {
      const scale = height * .00195
      ctx.scale(scale,scale)
    }
    ctx.globalCompositeOperation='lighter'
    const glow = ctx.createRadialGradient(0,0,0,0,0,65)
    glow.addColorStop(0,burst.color)
    glow.addColorStop(1,burst.color+'00')
    ctx.fillStyle=glow
    ctx.globalAlpha=.6*Math.exp(-3*t)
    ctx.fillRect(-65,-65,130,130)
    ctx.lineCap='round'
    for (const p of burst.sparks) {
      if (t>=p.life) continue
      const fade = 1-t/p.life
      for(let i=0;i<6;i++){
        const age = Math.max(0,t-i*.034)
        const d = 1-Math.exp(-3.2*age)
        const x = p.dx*d, y = p.dy*d+(compact ? 3 : 12)*age*age
        ctx.globalAlpha=fade*(1-i/6)
        ctx.strokeStyle=i===0?'#fff4ce':burst.color
        ctx.lineWidth=i===0?2.2:1.5
        if(i) ctx.lineTo(x,y)
        else {ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.1,y)}
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(x,y)
      }
    }
    ctx.restore()
  }
  function draw(time) {
    const dt = Math.min((time-last)/1000, .05)
    last = time
    ctx.clearRect(0,0,width,height)
    if (!compact && !reduced.matches && banner.classList.contains('channel-open')) fireworks(time)
    const wind = Math.sin(time*.00056)*12 + Math.sin(time*.00117)*5
    for (const f of flakes) {
      f.phase += dt*f.drift
      f.x += dt*(wind*f.depth + Math.sin(f.phase)*f.sway)
      f.y += dt*f.speed*(1+.09*Math.cos(f.phase*1.7))
      if(f.x>width+16) f.x=-16
      if(f.x< -16) f.x=width+16
      if(f.y>height+16) {f.y=-16;f.x=Math.random()*width}
      const r=f.radius
      const topFade=.35+.65*Math.min(1,Math.max(0,(f.y-36)/52))
      ctx.globalAlpha=f.alpha*topFade*(.86+.14*Math.sin(f.phase*2))
      if(f.kind===3){
        ctx.save()
        ctx.translate(f.x,f.y)
        ctx.rotate(f.phase*f.spin)
        ctx.drawImage(snowTextures[3],-r,-r,r*2,r*2)
        ctx.restore()
      } else {
        ctx.drawImage(snowTextures[f.kind],f.x-r,f.y-r,r*2,r*2)
      }
    }
    ctx.globalAlpha=1
    if (!reduced.matches) frame = requestAnimationFrame(draw)
  }
  function refresh() {
    if (!compact && banner.classList.contains("channel-resizing")) return
    cancelAnimationFrame(frame)
    const fullSky = bannerSwitch.checked || banner.classList.contains('channel-open')
    if (!visible || compact === fullSky || document.hidden) return
    width = container.clientWidth
    height = container.clientHeight
    const scale = Math.min(devicePixelRatio,2)
    snow.width = width*scale
    snow.height = height*scale
    ctx.setTransform(scale,0,0,scale,0,0)
    const density=Math.min(1.6,width*height/(1488*576))*(compact?1.28:1)
    const layers=[
      // count, radius, speed, opacity, horizontal drift
      [235, .8, 2.1, 12, 27, .34, .72, 7],
      [132, 1.8, 3.6, 28, 52, .55, .98, 15],
      [32, 4, 9, 50, 86, .28, .62, 24]
    ]
    const rand=(a,b)=>a+Math.random()*(b-a)
    flakes=layers.flatMap(([count,r0,r1,v0,v1,a0,a1,sway],layer)=>
      Array.from({length:Math.round(count*density)},()=>{
        const crystal=layer===1 && Math.random()<.14
        return {
          x:rand(0,width),y:rand(-16,height+16),kind:crystal?3:layer,
          radius:(crystal?rand(4,7):rand(r0,r1))*(compact?.7:1),
          speed:rand(v0,v1)*(compact?.68:1),alpha:rand(a0,a1),
          phase:rand(0,Math.PI*2),drift:rand(.55,1.35),depth:.45+.42*layer,
          sway:rand(.5,1.3)*sway,spin:rand(-1.2,1.2)
        }
      }))
    burst = null
    nextBurst = performance.now()+1500
    draw(performance.now())
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(container)
  new ResizeObserver(refresh).observe(container)
  reduced.addEventListener('change',refresh)
  document.addEventListener('visibilitychange',refresh)
  bannerSwitch.addEventListener('change',refresh)
  banner.addEventListener('channelsettled',refresh)
}

setupSky(banner, false)
setupSky($('.spring-static'), true)

// Drop from one randomly chosen edge at a time.
function setupCapSnow(target) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false, timer
  const random = (min,max)=>min+Math.random()*(max-min)
  function drop(side) {
    if (target.isMelted?.(side)) return
    const cluster = document.createElement('div')
    cluster.className = 'cap-snow '+(side<0?'left':'right')
    cluster.setAttribute('aria-hidden','true')
    target.append(cluster)
    const distance = Math.min(260,target.clientHeight*.58)
    const motions = []
    for(let i=0;i<14;i++) {
      const piece = document.createElement('i')
      const large = i===0
      if(large) piece.className='clump'
      piece.style.setProperty('--size',random(2,7)+'px')
      cluster.append(piece)
      const dx = side*(large ? random(16,27) : random(4,46))
      const dy = distance*random(.58,1)
      const spin = side*random(45,175)
      const frames=[0,.14,.24,.4,.6,.8,1].map(t=>{
        const fall=Math.max(0,(t-.14)/.86)
        const x=dx*fall+(large?0:Math.sin(fall*4+i)*5)
        const y=dy*fall*fall+4*t
        return {offset:t,opacity:t===0?0:Math.min(1,(1-t)*3),
          transform:'translate(-50%,-30%) translate('+x+'px,'+y+'px) rotate('+(spin*fall)+'deg) scale('+(1-.5*fall*fall)+')'}
      })
      motions.push(piece.animate(frames,{duration:large?910:random(850,1370),
        delay:large?0:random(0,180),fill:'both'}).finished)
    }
    Promise.allSettled(motions).then(()=>cluster.remove())
  }
  function schedule() {
    clearTimeout(timer)
    if(!visible || reduced.matches || document.hidden || intro || banner.classList.contains('collapsing')) {
      target.querySelectorAll('.cap-snow').forEach(el=>el.remove())
      return
    }
    timer=setTimeout(()=>{
      if (!target.querySelector(".cap-snow")) drop(Math.random()<.5?-1:1)
      schedule()
    },random(2000,4000))
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    schedule()
  }).observe(target)
  new MutationObserver(schedule).observe(banner,{attributes:true,attributeFilter:['class']})
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
  reduced.addEventListener('change',schedule)
  document.addEventListener('visibilitychange',schedule)
}

setupCapSnow(stage)

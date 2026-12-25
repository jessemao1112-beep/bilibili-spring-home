(() => {
  const fine = matchMedia('(any-pointer:fine)')
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const wand = document.createElement('div')
  wand.id='festival-wand'
  wand.setAttribute('aria-hidden','true')
  wand.innerHTML='<canvas></canvas><img src="assets/sparkler.svg" alt="">'
  document.body.append(wand)
  const canvas=wand.firstChild, tip=wand.lastChild
  const scale=Math.min(devicePixelRatio,2)
  canvas.width=canvas.height=240*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  const sparks=[]
  let x=0,y=0, frame, last=0, emitted=0, present=false, active=false
  function scatter(count) {
    for(let i=0;i<count;i++){
      const angle=Math.random()*Math.PI*2
      const speed=56+Math.random()*85
      const r=8+Math.random()*5
      sparks.push({x:x+r*Math.cos(angle),y:y+r*Math.sin(angle),
        vx:speed*Math.cos(angle),vy:speed*Math.sin(angle)-12,
        age:0,life:.21+Math.random()*.34,size:2.2+Math.random()*3.4,
        star:Math.random()<.29,color:['#fff5bc','#ffcb50','#ff9846','#fffbe6','#87efff'][Math.floor(Math.random()*5)]})
    }
  }
  const glow=ctx.createRadialGradient(120,120,0,120,120,34)
  glow.addColorStop(0,'#fff5b5dd')
  glow.addColorStop(.4,'#ffab3277')
  glow.addColorStop(1,'#ff732000')
  function draw(now) {
    const dt=Math.min(.045,(now-last)/1000)
    last=now
    ctx.clearRect(0,0,240,240)
    ctx.globalAlpha=.9+.1*Math.sin(now/80)
    ctx.fillStyle=glow
    ctx.fillRect(86,86,68,68)
    if(!reduced.matches && now-emitted>27){scatter(2);emitted=now}
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i]
      p.age+=dt
      if(p.age>=p.life){sparks.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=110*dt
      const u=p.x-x+120,v=p.y-y+120,r=p.size*(1-p.age/p.life)
      ctx.globalAlpha=Math.min(1,r*.9)
      ctx.fillStyle=ctx.strokeStyle=p.color
      ctx.beginPath()
      if(p.star){
        ctx.moveTo(u,v-r*1.5)
        ctx.quadraticCurveTo(u+.4,v-.4,u+r,v)
        ctx.quadraticCurveTo(u+.4,v+.4,u,v+r*1.5)
        ctx.quadraticCurveTo(u-.4,v+.4,u-r,v)
        ctx.quadraticCurveTo(u-.4,v-.4,u,v-r*1.5)
        ctx.fill()
      } else {
        ctx.lineWidth=Math.max(.6,r*.55)
        ctx.moveTo(u,v);ctx.lineTo(u-p.vx*r*.019,v-p.vy*r*.019);ctx.stroke()
      }
    }
    if(!reduced.matches) frame=requestAnimationFrame(draw)
  }
  const capImage = new Image()
  const surfaces = []
  let heatFrame, lastHeat = 0
  function wakeSnow() {
    if (!heatFrame && !document.hidden) heatFrame=requestAnimationFrame(heatSnow)
  }
  function heatSnow(now) {
    heatFrame=0
    const dt=Math.min(50,now-lastHeat)
    lastHeat=now
    let moving=false
    for(const surface of surfaces) {
      const rect=surface.target.getBoundingClientRect()
      if(!rect.width) continue
      const px=x-rect.left, py=y-rect.top
      const near=active && Math.abs(py)<75 && px>-90 && px<rect.width+90
      if(surface.draw(now,dt,px,py,near)) moving=true
    }
    if(moving) wakeSnow()
  }
  function addSurface(target) {
    const canvas=document.createElement('canvas')
    canvas.className='snow-surface'
    canvas.setAttribute('aria-hidden','true')
    target.append(canvas)
    const c=canvas.getContext('2d')
    const base=document.createElement('canvas')
    let depth,restore,width,height,dirty=false
    function resize() {
      width=target.clientWidth
      if(!width) return
      height=Math.round(width*30/690*(target===stage?1:1.65))
      const dpr=Math.min(devicePixelRatio,2)
      base.width=canvas.width=Math.round(width*dpr)
      base.height=canvas.height=Math.round(height*dpr)
      canvas.style.height=height+'px'
      base.getContext('2d').drawImage(capImage,0,0,base.width,base.height)
      depth=new Float32Array(width)
      restore=new Float64Array(width)
      c.drawImage(base,0,0)
      target.classList.add('has-snow-surface')
      dirty=false
      wakeSnow()
    }
    target.isMelted=side=>depth?.[Math.floor(width*(side<0?.012:.988))]>.4
    new ResizeObserver(resize).observe(target)
    resize()
    function draw(now,dt,px,py,near) {
      if(!width || (!dirty && !near)) return false
      c.clearRect(0,0,canvas.width,canvas.height)
      c.drawImage(base,0,0)
      let melting=false
      // Keep independent melt depths and recovery deadlines along the snow ridge.
      const ratio=canvas.width/width
      for(let i=0;i<width;i++) {
        const distance=near?Math.hypot(i-px,py*1.25):Infinity
        if(distance<49) {
          const strength=1-distance/49
          depth[i]=Math.min(1,depth[i]+dt*strength*strength/470)
          restore[i]=now+2300
        } else if(depth[i]>0 && now>restore[i]) {
          depth[i]=Math.max(0,depth[i]-dt/1600)
        }
        if(!depth[i]) continue
        melting=true
        const left=Math.round(i*ratio),w=Math.round((i+1)*ratio)-left
        c.clearRect(left,0,w,canvas.height)
        const h=canvas.height*(1-depth[i])
        if(h>0) c.drawImage(base,left,0,w,canvas.height,left,(canvas.height-h)*.56,w,h)
      }
      if(near) {
        const glow=c.createRadialGradient(px*ratio,canvas.height/2,0,px*ratio,canvas.height/2,85*ratio)
        glow.addColorStop(0,'#fff8b8')
        glow.addColorStop(.34,'#ffc64e')
        glow.addColorStop(.72,'#ff91347a')
        glow.addColorStop(1,'#ff913400')
        c.globalCompositeOperation='source-atop'
        c.globalAlpha=0.45*(1-Math.abs(py)/75)
        c.fillStyle=glow
        c.fillRect(0,0,canvas.width,canvas.height)
        c.globalAlpha=1
        c.globalCompositeOperation='source-over'
      }
      dirty=near||melting
      return dirty
    }
    surfaces.push({target,draw})
  }
  capImage.onload=()=>{
    addSurface(stage)
    addSurface(document.querySelector('.program-snow'))
  }
  capImage.src='assets/snow-cap.svg'
  function sync() {
    wakeSnow()
    const inside=present && fine.matches && tip.naturalWidth>0 && !focusVideo.classList.contains("intro") &&
      !document.hidden && !document.fullscreenElement && (banner.classList.contains('channel-open') ||
      (y>=banner.getBoundingClientRect().top && y<banner.getBoundingClientRect().bottom))
    if(inside===active)return
    active=inside
    document.documentElement.classList.toggle('wand-active',active)
    cancelAnimationFrame(frame)
    sparks.length=0
    if(active) draw(performance.now())
  }
  function track(e){
    present=e.pointerType==='mouse'
    x=e.clientX;y=e.clientY
    wand.style.transform='translate3d('+x+'px,'+y+'px,0)'
    sync()
  }
  function leave(){present=false;sync()}
  window.addEventListener('pointermove',track,true)
  window.addEventListener('pointerdown',e=>{
    track(e)
    if(active && !reduced.matches) scatter(12)
  },true)
  document.addEventListener('pointerleave',leave)
  window.addEventListener('blur',leave)
  window.addEventListener('scroll',sync,{passive:true})
  document.addEventListener('visibilitychange',sync)
  document.addEventListener('fullscreenchange',sync)
  tip.addEventListener('load',sync)
  new ResizeObserver(sync).observe(banner)
  new MutationObserver(sync).observe(banner,{attributes:true,attributeFilter:['class']})
  new MutationObserver(sync).observe(focusVideo,{attributes:true,attributeFilter:["class"]})
  reduced.addEventListener('change',()=>{cancelAnimationFrame(frame);sparks.length=0;if(active)draw(performance.now())})
})()

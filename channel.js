(() => {
  const main = hero.getAttribute('src')
  const chapters = [
    [0,1,'夜之城的清晨'],[5,6,'高楼之间的追逐'],[14,16,'信号中断'],
    [21,25,'车厢里的陌生人'],[30,35,'穿过霓虹走廊'],[40,44,'城市暗面'],
    [49,51,'危机逼近'],[59,62,'极速交锋'],[70,74,'蓝色幻境'],
    [81,84,'机械义体'],[91,95,'最后的抉择'],[103,105,'终幕与片尾']
  ].map(([start,cover,title],i,all)=>({start,cover,title,end:all[i+1]?.[0] ?? 126.5,src:main}))
  const landscapes = [['sun','落日山谷'],['night','星夜流光']].map(([cover,title])=>({
    src:'assets/'+cover+'.mp4',cover,title,start:0,end:12
  }))
  const full = {src:main,start:0,end:126.5,title:'赛博朋克：边缘行者 · 预告片',cover:1}
  const groups = [
    ['春节乐子台',[full,...landscapes,...chapters.slice(1)]],
    ['新春限免台',chapters],
    ['游戏整活台',[1,6,7,8,9,10].map(i=>chapters[i])],
    ['下饭美食台',[chapters[3],chapters[4],full,...landscapes]],
    ['云游世界台',[...landscapes,chapters[0],chapters[4]]],
    ['AI定制频道',[landscapes[1],chapters[8],full,landscapes[0],chapters[7]]]
  ]
  const details = stage.querySelector('button')
  details.setAttribute('aria-expanded','false')
  const section = document.createElement('section')
  section.className = 'channel-page'
  section.id = 'festival-channel'
  details.setAttribute('aria-controls',section.id)
  section.innerHTML = `
    <header><h2>B站春节频道</h2><nav aria-label="节目频道"></nav>
    </header>
    <aside class="programs">
      <h3>播放列表<small></small><button>下一条 <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2l9 6-9 6zM12 2h2v12h-2z"/></svg></button></h3>
      <div class="program-scroll"></div>
    </aside>
    <div class="program-snow" aria-hidden="true"></div>`
  banner.append(section)
  setupCapSnow(section.querySelector(".program-snow"))
  const nav = section.querySelector('nav'), list = section.querySelector('.program-scroll')
  const back = document.querySelector('.bili-header__menu .home-page-entry a')
  let group = 0, selected = full, opened = false, savedY = 0, savedX = 0
  const duration = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
  function update() {
    const items = groups[group][1]
    section.querySelector('small').textContent = (items.indexOf(selected)+1)+' / '+items.length
    Array.from(list.children).forEach((row,i)=>row.setAttribute('aria-current',items[i]===selected))
    const row = list.querySelector('[aria-current=true]')
    if(row.offsetTop < list.scrollTop || row.offsetTop+row.offsetHeight > list.scrollTop+list.clientHeight)
      list.scrollTop = row.offsetTop-8
  }
  const outgoing = document.createElement('canvas')
  outgoing.className='outgoing-frame'
  outgoing.setAttribute('aria-hidden','true')
  outgoing.hidden=true
  videoViewport.append(outgoing)
  let slides=[]
  function stopSlide() {
    for(const animation of slides) animation.cancel()
    slides=[]
    outgoing.hidden=true
  }
  function slide(direction) {
    const width=outgoing.width=hero.videoWidth
    const height=outgoing.height=hero.videoHeight
    outgoing.getContext('2d').drawImage(hero,0,0,width,height)
    outgoing.hidden=false
    const timing={duration:420,easing:'cubic-bezier(.32,.72,.25,1)',fill:'both'}
    const center={transform:'translateY(0%)'}
    const edge=sign=>({transform:'translateY('+sign*100+'%)'})
    slides=[
      outgoing.animate([center,edge(-direction)],timing),
      hero.animate([edge(direction),center],timing)
    ]
    const current=slides
    slides[1].onfinish=()=>{if(slides===current) stopSlide()}
  }
  function play(item,direction=0) {
    stopSlide()
    if(direction && hero.readyState>=2 && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      slide(direction)
    selected=item
    if(hero.getAttribute('src')!==item.src) hero.src=item.src
    hero.currentTime=item.start
    hero.play().catch(()=>{})
    update()
  }
  function stepVideo(direction,animate=true) {
    const items=groups[group][1]
    play(items[(items.indexOf(selected)+direction+items.length)%items.length],animate?direction:0)
  }
  const next = () => stepVideo(1,false)
  function render(index, keep=false) {
    group=index
    Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===group))
    list.replaceChildren()
    for(const item of groups[group][1]) {
      const row=document.createElement('button')
      row.innerHTML=`<span class="program-cover"><img alt="" src="assets/channel/${item.cover}.jpg"><time>${duration(item.end-item.start)}</time></span>
        <span class="program-name">${item.title}<small>${item===full?'完整预告':item.src===main?'动画片段 · '+duration(item.start):'山景放映'}</small></span>`
      row.onclick=()=>play(item)
      list.append(row)
    }
    list.scrollTop=0
    if(keep) update()
    else play(groups[group][1][0])
  }
  groups.forEach(([label],i)=>{
    const button=document.createElement('button')
    button.textContent=label
    button.onclick=()=>{if(i!==group) render(i)}
    nav.append(button)
  })
  let home, lastWheel = -Infinity, totalWheel = 0, wheelConsumed = false
  let entrance
  const entryAnimations = new Set()
  function revealPrograms() {
    const reveal = (element,delay,offset) => {
      const effect = element.animate([
        {opacity:0,transform:offset},
        {opacity:1,transform:'translate(0,0)'}
      ],{delay,duration:290,easing:'cubic-bezier(.2,.72,.25,1)',fill:'backwards'})
      entryAnimations.add(effect)
      effect.onfinish=effect.oncancel=()=>entryAnimations.delete(effect)
    }
    Array.from(nav.children).forEach((tab,i)=>reveal(tab,200+i*55,'translateX(-12px)'))
    const bottom=list.scrollTop+list.clientHeight
    const visible=Array.from(list.children).filter(row=>row.offsetTop<bottom)
    const interval=Math.min(65,440/Math.max(1,visible.length-1))
    visible.forEach((row,i)=>reveal(row,310+i*interval,'translateY(18px)'))
  }
  function setOpen(value, source=details) {
    if (!value) {
      for(const effect of entryAnimations) effect.cancel()
      entrance?.skipTransition?.()
      if (entrance instanceof Animation) entrance.cancel()
      return applyChannel(false)
    }
    if (opened || entrance || intro || banner.classList.contains('collapsing')) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return applyChannel(true,source)
    const edge=Math.max(0,Math.min(innerHeight,banner.getBoundingClientRect().bottom))
    const distance=innerHeight-edge
    const playerOrigin=source===details ? stage.getBoundingClientRect() : null
    if (document.startViewTransition) {
      // The old root contains the feed and any video playing in its first slot.
      const root=document.documentElement
      const menu=$('.bili-header__menu')
      root.style.setProperty('--feed-edge',edge+'px')
      root.style.setProperty('--feed-travel',distance+'px')
      if(playerOrigin) stage.style.viewTransitionName='festival-player'
      banner.style.viewTransitionName='home-curtain'
      menu.style.viewTransitionName='channel-menu'
      entrance=document.startViewTransition(()=>{
        banner.style.removeProperty('view-transition-name')
        applyChannel(true,source)
        revealPrograms()
      })
      entrance.finished.finally(()=>{
        if(playerOrigin) stage.style.removeProperty('view-transition-name')
        root.style.removeProperty('--feed-edge')
        root.style.removeProperty('--feed-travel')
        menu.style.removeProperty('view-transition-name')
        banner.style.removeProperty('view-transition-name')
        entrance=null
      })
    } else {
      const sheet=document.createElement('div')
      sheet.className='departing-feed'
      sheet.inert=true
      sheet.style.top=edge+'px'
      for(const el of [$('.bili-header__channel'),$('.bili-feed4-layout')]) {
        const rect=el.getBoundingClientRect()
        const copy=el.cloneNode(true)
        Object.assign(copy.style,{position:'absolute',left:rect.left+'px',top:rect.top-edge+'px',width:rect.width+'px',margin:0})
        sheet.append(copy)
      }
      document.body.append(sheet)
      applyChannel(true,source)
      revealPrograms()
      if(playerOrigin) {
        const target=stage.getBoundingClientRect()
        const box=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
        stage.animate([box(playerOrigin),box(target)],{duration:620,easing:'cubic-bezier(.42,0,.22,1)'})
      }
      entrance=sheet.animate([{transform:'translateY(0)'},{transform:'translateY(100%)'}],
        {duration:620,easing:'cubic-bezier(.42,0,.22,1)',fill:'both'})
      entrance.finished.catch(()=>{}).finally(()=>{sheet.remove();entrance=null})
    }
  }
  function applyChannel(value, source=details) {
    if(opened===value) return
    stopSlide()
    if(value) {
      if(intro || banner.classList.contains('collapsing')) return
      home = {source, transferred, compact:!bannerSwitch.checked, time:hero.currentTime,
        muted:hero.muted, focusTime:focusVideo.currentTime}
      if(transferred) movePlayer(false)
      hero.hidden=false
      banner.classList.add('playing')
      focusVideo.pause()
      lastWheel=-Infinity
      wheelConsumed=false
      totalWheel=0
      savedY=scrollY
      savedX=scrollX
      back.setAttribute('href','#')
      back.setAttribute('aria-label','首页')
    } else {
      back.removeAttribute('href')
      back.removeAttribute('aria-label')
    }
    opened=value
    document.documentElement.classList.toggle('channel-active',value)
    banner.classList.toggle('channel-open',value)
    details.setAttribute('aria-expanded',String(value))
    hero.controls=value
    hero.loop=!value
    if(value) {
      panel(false)
      selected=source===focusVideo ? landscapes[1] : full
      if(source===focusVideo) {
        hero.src=selected.src
        hero.currentTime=home.focusTime
      }
      hero.play().catch(()=>{})
      render(0,true)
      hero.setAttribute('aria-label','春节频道播放器')
      back.focus({preventScroll:true})
    } else {
      if(home.source===focusVideo && hero.getAttribute('src')===landscapes[1].src)
        focusVideo.currentTime=hero.currentTime
      if(hero.getAttribute('src')!==main || home.source===focusVideo) {
        hero.src=main
        hero.currentTime=home.time
      }
      hero.muted=home.muted
      hero.setAttribute('aria-label','版头视频')
      banner.classList.toggle('playing',!home.compact)
      if(home.transferred) movePlayer(true)
      else {
        hero.hidden=home.compact
        if(home.compact) hero.pause()
        else hero.play().catch(()=>{})
        toggleFocus()
      }
      window.scrollTo({left:savedX,top:savedY,behavior:'instant'})
      home.source.focus({preventScroll:true})
    }
    banner.dispatchEvent(new Event('channelsettled'))
    position()
  }
  details.onclick=()=>setOpen(true)
  const compactEntry=document.createElement('button')
  compactEntry.className='compact-entry'
  compactEntry.setAttribute('aria-label','进入春节频道')
  compactEntry.setAttribute('aria-controls',section.id)
  compactEntry.onclick=()=>setOpen(true,compactEntry)
  banner.querySelector('.spring-static').append(compactEntry)
  focusCaption.onclick=()=>setOpen(true,transferred ? hero : focusVideo)
  for(const video of [hero,focusVideo]) {
    video.addEventListener('click',e=>{
      if(opened || intro || (video===hero && !transferred)) return
      e.preventDefault()
      setOpen(true,video)
    })
  }
  stage.addEventListener('wheel',e=>{
    if(!opened || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return
    e.preventDefault()
    // A single scroll gesture can keep sending momentum events after the slide ends.
    const now=e.timeStamp
    if(now-lastWheel>200) {
      wheelConsumed=false
      totalWheel=0
    }
    lastWheel=now
    if(wheelConsumed) return
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
    if(totalWheel*delta<0) totalWheel=0
    totalWheel+=delta
    if(Math.abs(totalWheel)<24) return
    wheelConsumed=true
    stepVideo(Math.sign(totalWheel))
  },{passive:false})
  document.addEventListener('keydown',e=>{
    if(!opened || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey ||
       e.target.matches('input,textarea,[contenteditable=true]')) return
    const direction={ArrowDown:1,ArrowUp:-1,ArrowLeft:-1,ArrowRight:1}[e.key]
    if(!direction) return
    e.preventDefault()
    e.stopPropagation()
    if(e.repeat) return
    if(e.key==='ArrowUp'||e.key==='ArrowDown') stepVideo(direction)
    else {
      render((group+direction+groups.length)%groups.length)
      nav.children[group].scrollIntoView({block:'nearest',inline:'nearest'})
    }
  },true)
  back.onclick=e=>{e.preventDefault();setOpen(false)}
  section.querySelector('.programs h3 button').onclick=()=>stepVideo(1)
  hero.addEventListener('timeupdate',()=>{
    if(opened && outgoing.hidden && selected!==full && selected.src===main && !hero.seeking &&
       (hero.currentTime>=selected.end || hero.currentTime<selected.start)) {
      if(hero.currentTime>=selected.end && hero.currentTime<selected.end+.6 && selected!==chapters.at(-1)) next()
      else if(hero.currentTime<126.5) {
        selected=chapters.find(c=>hero.currentTime>=c.start && hero.currentTime<c.end)
        if(!groups[group][1].includes(selected)) play(groups[group][1].find(item=>item===full) || groups[group][1][0])
        else update()
      }
    }
  })
  hero.addEventListener('ended',()=>{if(opened) next()})
  bannerSwitch.addEventListener('change',()=>setOpen(false),true)
  $('#launch').addEventListener('click',()=>setOpen(false),true)
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && !document.fullscreenElement && !intro) setOpen(false)})
  new ResizeObserver(position).observe(banner)
})()

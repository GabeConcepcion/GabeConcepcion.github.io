(() => {
  'use strict'
  const project=document.getElementById('kinematics-project')
  const get=id=>project.querySelector('#'+id)
  const video=project.querySelector('video')
  const canvas=project.querySelector('canvas')
  const ctx=canvas.getContext('2d')
  const replay=get('replay'), sim=get('sim'), toggle=get('switchMode')
  // Open the write-up when a resume or profile links directly to the case study.
  function openCaseStudy(){
    if(location.hash!=='#goalie-case-study')return
    const study=get('goalie-case-study')
    study.open=true
    study.scrollIntoView({block:'start'})
  }
  window.addEventListener('hashchange',openCaseStudy)
  openCaseStudy()
  const assets={}
  for(const name of ['rink','player','keeper','save']){
    assets[name]=new Image()
    assets[name].src='assets/goalie/'+name+'.png'
  }
  function play(){video.play().catch(()=>get('pause').textContent='Play')}
  function pause(){if(video.paused)play();else video.pause()}
  video.onclick=get('pause').onclick=pause
  video.onplay=()=>get('pause').textContent='Pause'
  video.onpause=()=>get('pause').textContent='Play'
  video.ontimeupdate=()=>{
    get('seek').value=video.currentTime
    get('time').textContent='0:'+String(Math.floor(video.currentTime)).padStart(2,'0')+' / 0:21'
  }
  get('seek').oninput=e=>video.currentTime=Number(e.target.value)
  get('expand').onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen()
    else if(replay.requestFullscreen)replay.requestFullscreen()
    else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen()
  }
  video.muted=true
  // Start the walkthrough when the project first comes into view.
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        if(!entries[0].isIntersecting)return
        observer.disconnect()
        if(!replay.hidden)play()
      },{threshold:.15})
      observer.observe(replay)
    }else play()
  }
  let x=297,y=300,goalie=506,shot=null,last=0,resume=false
  const stats={on:{saves:0,total:0},off:{saves:0,total:0}}
  function percentage(saves,total){
    return total?Math.round(100*saves/total)+'%':'—'
  }
  function updateStats(){
    const saves=stats.on.saves+stats.off.saves
    const total=stats.on.total+stats.off.total
    get('goals').value=total-saves
    get('saves').value=saves
    get('rate').value=percentage(saves,total)
    for(const mode of ['on','off']){
      const record=stats[mode]
      get(mode+'Rate').value=percentage(record.saves,record.total)+' · '+record.saves+'/'+record.total
    }
  }
  get('reset').onclick=()=>{
    clearDiagnostics()
    for(const record of Object.values(stats)){
      record.saves=0
      record.total=0
    }
    get('result').value=''
    updateStats()
  }
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  let carrier=21, pass=null, animation
  // Cycle between the far circle and the slot, staggering depth with the carrier.
  // Start wide on the existing route, giving the goalie time to read the first pass.
  let routeTime=1, teammate=openLane(routeTime)
  function openLane(time){
    const side=carrier===21?1:-1
    const width=195+69*Math.sin(time*1.45)
    const depth=355+(345-y)*.28+58*Math.cos(time*1.45)
    return {x:506+side*width,y:clamp(depth,245,447)}
  }
  function moveReceiver(dt){
    routeTime+=dt/1000
    const lane=openLane(routeTime)
    const distance=Math.hypot(lane.x-teammate.x,lane.y-teammate.y)
    const blend=Math.min(dt/300,dt*.18/Math.max(1,distance))
    teammate.x+=(lane.x-teammate.x)*blend
    teammate.y+=(lane.y-teammate.y)*blend
  }
  function coverage(point,depth=50){
    return clamp(506+(point.x-506)*depth/(566-point.y),466,546)
  }
  const goalLine=566, padLine=544, puckRadius=5
  const leftPost=459, rightPost=553
  function shotX(depth){
    return shot.originX+(shot.target-shot.originX)*(depth-shot.originY)/(goalLine-shot.originY)
  }
  // Synthetic camera. Skater identity is supplied, while possession and blade side
  // are inferred from the measured blade, body and puck locations.
  const tick=1000/60
  let frames=[], nextSample=0, track=null, targetX=506, readout='Waiting', owner='', diving=false
  let logStart=performance.now(), lastRead='', drive=0
  const events=[]
  function logEvent(now,message){
    const seconds=(Math.max(0,now-logStart)/1000).toFixed(2)
    events.unshift(seconds.padStart(6)+'  '+message)
    events.length=Math.min(events.length,6)
    get('events').textContent=events.join('\n')
  }
  function clearDiagnostics(){
    logStart=performance.now()
    events.length=0
    lastRead=''
    get('events').textContent=''
    for(const id of ['outcome','forecast','pathX','errorX','latency','reaction','response']){
      get(id).textContent='—'
    }
  }
  function recordRead(now,frame,intercept){
    if(shot?.done)return
    const state=owner?owner.split(' ')[0]+' · '+readout:readout
    if(state!==lastRead){
      logEvent(now,state)
      lastRead=state
    }
    if(shot&&frame.time>=shot.start&&Number.isFinite(intercept)&&!shot.forecast){
      shot.forecast={time:now,x:intercept}
    }
  }
  function summarizeShot(label){
    const path=shotX(padLine)
    const forecast=shot.forecast
    const offset=value=>Math.round(value-506)+' px'
    const ms=value=>Math.round(value)+' ms'
    get('outcome').textContent=label
    get('forecast').textContent=forecast?offset(forecast.x):shot.mode==='off'?'Off':'No early read'
    get('pathX').textContent=offset(path)
    get('errorX').textContent=forecast?Math.abs(forecast.x-path).toFixed(1)+' px':'—'
    get('latency').textContent=ms(shot.delay)
    get('reaction').textContent=forecast?ms(forecast.time-shot.start):'—'
    get('response').textContent=forecast?.movement!=null?ms(forecast.movement-forecast.time):'—'
  }
  function resetVision(){
    frames=[]
    nextSample=0
    track=null
    targetX=506
    diving=false
    readout='Waiting'
    owner=''
  }
  function capture(now,px,py){
    if(now<nextSample)return
    if(now-nextSample>tick)nextSample=now
    nextSample+=tick
    const measure=value=>Math.round(value+(get('noise').checked?(Math.random()-.5)*10:0))
    function detection(id,bx,by){
      return {id,x:measure(bx),y:measure(by),bodyX:measure(bx+(id===21?-40:40))}
    }
    // Keep rendering data separate from the measurements available to the controller.
    const view={x,y,px,py,goalie,carrier,teammate:{...teammate},
      pass:pass?{...pass}:null,gesture:gesture?{...gesture}:null,
      scored:shot?.outcome==='Goal',post:shot?.outcome==='Post'}
    frames.push({view,time:now,puck:{x:measure(px),y:measure(py)},
      skaters:[detection(carrier,x,y),detection(carrier===21?22:21,teammate.x,teammate.y)]})
  }
  // Alpha-beta update adapted from the test harness, using pixels and seconds.
  function updateTrack({time,puck}){
    if(!track){
      track={...puck,time,vx:0,vy:0}
      return
    }
    const seconds=Math.max(.001,(time-track.time)/1000)
    track.time=time
    for(const axis of ['x','y']){
      const velocity='v'+axis
      const predicted=track[axis]+track[velocity]*seconds
      const error=puck[axis]-predicted
      track[axis]=predicted+(get('noise').checked ? .55:1)*error
      track[velocity]+=(get('noise').checked ? .25:1)*error/seconds
    }
  }
  function interpret(frame){
    let projectedX
    updateTrack(frame)
    owner=''
    diving=false
    const distance=s=>Math.hypot(s.x-track.x,s.y-track.y)
    const [near,far]=frame.skaters.sort((a,b)=>distance(a)-distance(b))
    const predict=get('predict').checked
    // Without a receiver forecast, stay closer to center to cover either post.
    let desired=coverage(track,predict?50:26)
    readout='Follow puck'
    if(distance(near)<20){
      const side=near.x>near.bodyX?'Left':'Right'
      owner='#'+near.id+' · '+side+' forehand'
      if(predict){
        // Once the carrier settles, ease off the near post to cover a far-side release.
        if(!track.hold||track.hold.id!==near.id||
            Math.hypot(near.x-track.hold.x,near.y-track.hold.y)>12){
          track.hold={...near,since:frame.time}
        }
        const settled=clamp((frame.time-track.hold.since-500)/500,0,1)
        desired=coverage(track,50-7*settled)
        const risk=clamp((far.y-240)/200,0,1)
        // Leave room for a quick cross-slot play as a wide shooter approaches.
        const wide=clamp((Math.abs(track.x-506)-80)/80,0,1)
        const passWeight=.08+.10*risk+.06*risk*wide*(1-settled)
        desired+=(coverage(far)-desired)*passWeight
        readout='Cover pass to #'+far.id
      }
    }else{
      track.hold=null
      const seconds=(padLine-track.y)/track.vy
      const intercept=track.x+track.vx*seconds
      if(track.vy>170&&seconds>=0&&seconds<1.3&&Math.abs(intercept-506)<115){
        if(predict){
          desired=intercept
          projectedX=intercept
          readout='Projected shot'
        }
        diving=seconds<.24
      }else if(predict&&Math.abs(track.vx)>220){
        const receiver=frame.skaters.find(s=>{
          const eta=(s.x-track.x)/track.vx
          return eta>0&&eta<1&&Math.abs(track.y+track.vy*eta-s.y)<85
        })
        if(receiver){
          readout='Pass toward #'+receiver.id
          desired=coverage(receiver)
        }
      }
    }
    desired=clamp(desired,466,546)
    if(Math.abs(targetX-desired)>2.5)targetX=desired
    return projectedX
  }
  function observe(now,px,py){
    capture(now,px,py)
    const cutoff=now-Number(get('delay').value)
    let latest
    while(frames.length&&frames[0].time<=cutoff){
      const {view,...measurements}=frames.shift()
      const intercept=interpret(measurements)
      recordRead(now,measurements,intercept)
      latest=view
    }
    if(latest)renderFrame(latest)
  }
  function showVision(){
    if(!get('lab').open)return
    get('knob').style.transform='translateX('+(drive*21)+'px)'
    get('drive').textContent='Left stick X  '+drive.toFixed(2)
    ctx.beginPath()
    ctx.arc(track.x,track.y,17,0,2*Math.PI)
    ctx.strokeStyle='#007763'
    ctx.lineWidth=3
    ctx.stroke()
    const speed=Math.round(Math.hypot(track.vx,track.vy))+' px/s'
    get('tracking').textContent=['Tracked',speed,owner].filter(Boolean).join(' · ')
    get('decision').textContent=readout+' · Target '+Math.round(targetX-506)+' px from center'
  }
  function moveCarrier(nextX,nextY){
    x=carrier===21?clamp(nextX,140,446):clamp(nextX,566,875)
    y=clamp(nextY,135,445)
  }
  function aim(e){
    if(shot||pass)return
    const rect=canvas.getBoundingClientRect()
    moveCarrier((e.clientX-rect.left)*1000/rect.width,(e.clientY-rect.top)*660/rect.height)
  }
  function controls(){
    get('predict').disabled=!!(pass||shot)
    get('pass').disabled=!!(shot||pass)
    get('pass').textContent=pass?'Passing...':'Pass to #'+(carrier===21?22:21)
    get('shoot').disabled=!!(shot||pass?.queued)
    get('shoot').textContent=pass?(pass.queued?'Queued!':'One-timer'):'Shoot puck'
  }
  let gesture=null
  function insideNet(requested){
    const origin=pass?pass.destination:{x,y}
    const depth=goalLine-origin.y
    // Project puck and post clearance onto the line, accounting for oblique shots.
    const span=Math.max(Math.abs(origin.x-leftPost),Math.abs(origin.x-rightPost))
    const nearSide=(requested-506)*(origin.x-506)>0
    const inset=Math.max(nearSide?14:13,(puckRadius+4)*Math.hypot(depth,span)/depth)
    return clamp(requested,leftPost+inset,rightPost-inset)
  }
  function nearPost(){
    const shooter=pass?pass.destination.x:x
    return insideNet(shooter<506?474:538)
  }
  function passPuck(){
    if(shot||pass||gesture)return
    const distance=Math.hypot(teammate.x-x,teammate.y-y)
    const duration=clamp(distance*.94,290,550)
    const lane=openLane(routeTime+duration/1000)
    const destination={
      x:teammate.x+clamp(lane.x-teammate.x,-duration*.12,duration*.12),
      y:teammate.y+clamp(lane.y-teammate.y,-duration*.12,duration*.12)
    }
    pass={start:performance.now(),duration,queued:false,from:{...teammate},destination}
    controls()
  }
  function shoot(target=nearPost()){
    if(shot||pass?.queued)return
    if(pass){
      pass.queued=true
      pass.target=target
    }else launch(false,target)
    controls()
  }
  function launch(oneTimer,target){
    get('result').value=''
    // At full speed a wrist shot leaves only a brief window for a lateral correction.
    const speed=Number(get('speed').value)
    const duration=oneTimer?(900-6*speed)*.42:135+8.5*(100-speed)
    shot={start:performance.now(),duration,target,oneTimer,
          delay:Number(get('delay').value),
          originX:x,originY:y,depth:y,mode:get('predict').checked?'on':'off'}
    logEvent(shot.start,oneTimer?'One-timer released':'Shot released')
  }
  function finishShot(outcome,now){
    shot.done=true
    shot.outcome=outcome
    shot.finishedAt=now
    if(outcome==='Save'||outcome==='Goal'){
      const record=stats[shot.mode]
      record.total++
      if(outcome==='Save')record.saves++
      updateStats()
    }
    const label=shot.oneTimer&&outcome==='Goal'?'One-timer goal':outcome
    logEvent(now,label)
    summarizeShot(label)
    get('result').value=outcome==='Post'?'Hit post':label
  }
  function advanceShot(now,previousGoalie){
    if(shot.done)return
    // Keep the puck on the aim ray until it hits something or fully clears the line.
    const elapsed=Math.max(0,now-shot.start)
    const from=shot.depth
    const to=Math.min(goalLine+puckRadius+1,shot.originY+(padLine-shot.originY)*elapsed/shot.duration)
    // Sample relative travel at pixel intervals so fast one-timers cannot skip the pads.
    const travel=Math.hypot(shotX(to)-shotX(from),to-from)+Math.abs(goalie-previousGoalie)
    const steps=Math.max(1,Math.ceil(travel))
    for(let i=1;i<=steps;i++){
      const fraction=i/steps
      shot.depth=from+(to-from)*fraction
      const puckX=shotX(shot.depth)
      const keeperX=previousGoalie+(goalie-previousGoalie)*fraction
      const padGap=Math.max(0,Math.abs(puckX-keeperX)-22)
      if(Math.hypot(padGap,shot.depth-padLine)<=puckRadius+5){
        goalie=keeperX
        return finishShot('Save',now)
      }
      const postGap=Math.min(Math.abs(puckX-leftPost),Math.abs(puckX-rightPost))
      if(Math.hypot(postGap,shot.depth-goalLine)<=puckRadius+2){
        return finishShot('Post',now)
      }
      if(shot.depth>goalLine+puckRadius){
        const inside=shot.target>leftPost&&shot.target<rightPost
        return finishShot(inside?'Goal':'Wide',now)
      }
    }
  }
  function receive(){
    const previous={x,y}
    x=pass.destination.x
    y=pass.destination.y
    teammate=previous
    carrier=carrier===21?22:21
    if(pass.queued||gesture){
      launch(true,pass.queued?pass.target:gesture.target)
      gesture=null
    }
    pass=null
    controls()
  }
  function beginAim(e){
    if(shot||pass?.queued||gesture||e.button!==0)return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture={id:e.pointerId,start:e.clientX,target:nearPost(),dragging:false}
  }
  function adjustAim(e){
    if(gesture?.id!==e.pointerId)return
    const distance=e.clientX-gesture.start
    if(Math.abs(distance)>5)gesture.dragging=true
    if(gesture.dragging){
      const travel=e.pointerType==='mouse'?85:42
      gesture.target=insideNet(506+34*clamp(distance/travel,-1,1))
    }
  }
  function releaseShot(e){
    if(gesture?.id!==e.pointerId)return
    adjustAim(e)
    const target=gesture.target
    gesture=null
    shoot(target)
  }
  function cancelAim(e){
    if(gesture?.id===e.pointerId)gesture=null
  }
  const shootButton=get('shoot')
  for(const surface of [canvas,shootButton]){
    surface.oncontextmenu=e=>e.preventDefault()
    surface.onpointerup=releaseShot
    surface.onlostpointercapture=cancelAim
    surface.onpointercancel=cancelAim
  }
  shootButton.onpointerdown=beginAim
  shootButton.onpointermove=adjustAim
  shootButton.onclick=e=>{if(e.detail===0)shoot()}
  canvas.onpointermove=e=>{
    if(gesture)adjustAim(e)
    else if(e.pointerType==='mouse'||canvas.hasPointerCapture(e.pointerId))aim(e)
  }
  canvas.onpointerdown=e=>{
    if(gesture||!e.isPrimary)return
    aim(e)
    if(e.button===2)passPuck()
    else if(e.pointerType==='mouse')beginAim(e)
    else canvas.setPointerCapture(e.pointerId)
  }
  project.addEventListener('keydown',e=>{
    if(sim.hidden||gesture||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.target.closest('details')||e.target===toggle)return
    if(e.key.toLowerCase()==='p'||e.key===' '){
      if(e.target===toggle||e.target.tagName==='SUMMARY'||e.target.type==='checkbox'||e.target===get('reset'))return
      e.preventDefault()
      if(!e.repeat){
        if(e.key===' ')shoot()
        else passPuck()
      }
    }else if(e.target===canvas&&!shot&&!pass&&e.key.startsWith('Arrow')){
      e.preventDefault()
      moveCarrier(x+25*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),
                  y+20*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
    }
  })
  get('pass').onclick=passPuck

  function skater(id,stickX,stickY){
    const left=id===21
    const center=stickX+(left?-40:40)
    ctx.save()
    ctx.translate(center,stickY-19)
    if(left)ctx.scale(-1,1)
    ctx.drawImage(assets.player,-60,-60,120,120)
    ctx.restore()
    ctx.fillStyle='#0c1927'
    ctx.beginPath()
    ctx.roundRect(center-47,stickY-92,94,25,5)
    ctx.fill()
    ctx.fillStyle='white'
    ctx.textAlign='center'
    ctx.font='17px Consolas, monospace'
    ctx.fillText(id+(left?'  L-FH':'  R-FH'),center,stickY-74)
  }
  for(const id of ['speed','delay'])get(id).oninput=e=>get(id+'Text').value=e.target.value
  function draw(now){
    if(sim.hidden)return
    const dt=Math.min(40,now-last)
    last=now
    if(!pass&&!shot)moveReceiver(dt)
    if(pass&&now-pass.start>=pass.duration)receive()
    const flight=pass?clamp((now-pass.start)/pass.duration,0,1):0
    if(pass){
      teammate.x=pass.from.x+(pass.destination.x-pass.from.x)*flight
      teammate.y=pass.from.y+(pass.destination.y-pass.from.y)*flight
    }
    const target=targetX
    const slideStep=dt*.09
    const previousGoalie=goalie
    drive=slideStep>0?clamp((target-goalie)/slideStep,-1,1):0
    goalie+=drive*slideStep
    if(shot?.forecast&&!shot.done&&drive!==0&&shot.forecast.movement==null){
      shot.forecast.movement=now
      logEvent(now,drive<0?'Slide left':'Slide right')
    }
    if(shot)advanceShot(now,previousGoalie)
    const px=shot?shotX(shot.depth):pass?x+(pass.destination.x-x)*flight:x
    const py=shot?shot.depth:pass?y+(pass.destination.y-y)*flight:y
    observe(now,px,py)
    if(shot?.done&&now-shot.finishedAt>(shot.outcome==='Goal'?1550:750)){
      shot=null
      resetVision()
      controls()
    }
    animation=requestAnimationFrame(draw)
  }
  function renderFrame({x,y,px,py,goalie,carrier,teammate,pass,gesture,scored,post}){
    const target=targetX
    if(!Object.values(assets).every(image=>image.naturalWidth))return
    ctx.drawImage(assets.rink,0,0)
    ctx.textAlign='center'
    ctx.font='bold 22px Consolas, monospace'
    const prediction=get('predict').checked
    ctx.fillStyle=prediction?'#006651':'#625365'
    ctx.fillText('PASS PREDICTION  '+(prediction?'ON':'OFF'),506,54)
    if(post){
      ctx.strokeStyle='#bd5700'
      ctx.lineWidth=5
      ctx.beginPath()
      ctx.arc(px<506?leftPost:rightPost,goalLine,21,0,2*Math.PI)
      ctx.stroke()
      ctx.fillStyle='#983f00'
      ctx.font='bold 30px system-ui'
      ctx.fillText('HIT POST',506,130)
    }
    if(scored){
      ctx.fillStyle='#c42238'
      ctx.beginPath()
      ctx.roundRect(397,93,206,66,12)
      ctx.fill()
      ctx.fillStyle='white'
      ctx.font='bold 38px system-ui'
      ctx.textAlign='center'
      ctx.fillText('GOAL',500,140)
      ctx.fillStyle='#e42a4340'
      ctx.fillRect(461,566,90,32)
      ctx.strokeStyle='#d51f3a'
      ctx.lineWidth=5
      ctx.strokeRect(460,566,92,33)
    }
    ctx.beginPath()
    ctx.lineWidth=3
    if(pass){
      ctx.moveTo(x,y)
      ctx.lineTo(px,py)
      ctx.strokeStyle='#bc7200'
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(px,py)
      ctx.lineTo(pass.destination.x,pass.destination.y)
      ctx.setLineDash([10,7])
      ctx.strokeStyle='#007763'
      ctx.stroke()
      ctx.setLineDash([])
    }else{
      ctx.moveTo(459,566)
      ctx.lineTo(x,y)
      ctx.lineTo(553,566)
      ctx.fillStyle='#ff9b7026'
      ctx.fill()
      ctx.strokeStyle='#ca481a'
      ctx.stroke()
    }
    skater(carrier,x,y)
    skater(carrier===21?22:21,teammate.x,teammate.y)
    if(gesture||pass?.queued){
      const aimX=gesture?gesture.target:pass.target
      const origin=pass?pass.destination:{x,y}
      ctx.beginPath()
      ctx.moveTo(origin.x,origin.y)
      ctx.lineTo(aimX,566)
      ctx.setLineDash([9,7])
      ctx.strokeStyle='#10263d'
      ctx.lineWidth=3
      ctx.stroke()
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.arc(aimX,566,13,0,2*Math.PI)
      ctx.fillStyle='#ffffff'
      ctx.fill()
      ctx.strokeStyle='#b41b35'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(aimX,566,6,0,2*Math.PI)
      ctx.fillStyle='#b41b35'
      ctx.fill()
    }
    ctx.drawImage(diving?assets.save:assets.keeper,goalie-60,484,120,120)
    ctx.fillStyle='#aa2060'
    ctx.fillRect(target-8,513,16,3)
    ctx.fillRect(target-1,506,3,17)
    ctx.beginPath()
    ctx.arc(px,py,5,0,2*Math.PI)
    ctx.fillStyle='#10151c'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(px,py,10,0,2*Math.PI)
    ctx.strokeStyle=scored?'#c42238':'#bc7200'
    ctx.stroke()
    showVision()
  }
  toggle.onclick=()=>{
    const opening=sim.hidden
    replay.hidden=opening
    sim.hidden=!opening
    toggle.setAttribute('aria-expanded',String(opening))
    toggle.textContent=opening?'← Back to replay':'Try interactive simulator →'
    if(opening){
      resume=!video.paused
      video.pause()
      pass=null
      shot=null
      resetVision()
      controls()
      animation=requestAnimationFrame(draw)
      canvas.focus({preventScroll:true})
    }else{
      gesture=null
      cancelAnimationFrame(animation)
      if(resume)play()
    }
    const active=opening?sim:replay
    if(opening||active.getBoundingClientRect().top<0)active.scrollIntoView({block:'start'})
  }
  // Open the interactive view on the dedicated LinkedIn landing page.
  if(location.pathname === '/simulator/' && !location.hash){
    toggle.click()
  }
})()

(()=>{
 const room=document.querySelector('#catRoom'),form=document.querySelector('#request')
 function cat(x,y,size,side,coat,delay){
  const [fur,stripe,tail,cream,eyes,whiskers]={
   orange:['#ff9f3e','#cf5b20','#e17a30','#fff2da','#522c25','#9a512e'],
   tuxedo:['#292b39','none','#1c1e29','#fff','#fff','#c9cbd5'],
   grey:['#9da6b6','#596677','#727e91','#f7f9ff','#25283a','#414b61']
  }[coat]
  return `<g class="tabby" transform="translate(${x} ${y}) scale(${size})" style="--wait:${delay}ms" fill="${fur}">
   <ellipse cx="${side*31}" rx="81" ry="8" fill="#452b46" opacity=".17"/>
   <g transform="scale(${side} 1)">
    <g class="back"><path d="M-16-4C-13-81 99-80 105-25Q108 0 77 0Z"/>
    <path d="M40-59q2 27 10 28t1-28M64-56q0 23 10 23t1-19M84-46q-1 14 8 16l3-6" fill="${stripe}" opacity=".65"/></g>
    <path d="M98-25Q119 4 53-4" fill="none" stroke="${tail}" stroke-width="17" stroke-linecap="round"/>
    <path d="M64-4H51" fill="none" stroke="${cream}" stroke-width="17" stroke-linecap="round"/>
   </g>
   <ellipse cy="-14" rx="30" ry="17" fill="${cream}"/>
   <g class="lift">
    ${coat==='tuxedo'?`<path d="M-34-11Q0 7 34-11" fill="none" stroke="#ed233c" stroke-width="10" stroke-linecap="round"/>
    <circle cy="4" r="6" fill="#ffda57" stroke="#b97520" stroke-width="1.5"/><path d="M-3 5h6M0 5v4" stroke="#99511e" stroke-width="1.6"/>`:''}
    <path d="M-41-38Q-50-84-38-80L-15-65Q0-69 15-65L38-80Q50-84 41-38C62 12-62 12-41-38"/>
    <path d="M-37-50L-39-71-23-61M37-50L39-71 23-61" fill="#ffaba0"/>
    <path d="M-16-64Q-12-38-8-66M-5-66Q0-31 5-66M8-66Q12-38 16-64M-44-30l13 4-13 3M44-30l-13 4 13 3" fill="${stripe}" opacity=".75"/>
    <path d="M-39-14Q-38-24-20-20Q-7-19 0-${coat==='tuxedo'?49:36}Q7-19 20-20Q38-24 39-14C28 4-28 4-39-14" fill="${cream}"/>
    <g class="face">
     <g class="closed" fill="none" stroke="${eyes}" stroke-width="4" stroke-linecap="round"><path d="M-26-33q8 8 16 0M10-33q8 8 16 0"/></g>
     <g class="open" fill="white"><circle cx="-18" cy="-33" r="11"/><circle cx="18" cy="-33" r="11"/>
      <g class="gaze" fill="#312236"><circle cx="-18" cy="-33" r="8"/><circle cx="18" cy="-33" r="8"/><path stroke="white" stroke-width="4.5" stroke-linecap="round" d="M-20-36h.1M16-36h.1"/></g></g>
     <path d="M-5-24Q0-27 5-24L0-18Z" fill="#a34b48"/><path d="M-9-17q4 5 9-1 5 6 9 1" fill="none" stroke="#6d3b2c" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <path d="M-29-20l-23-4m23 9-21 3M29-20l23-4m-23 9 21 3" stroke="${whiskers}" stroke-width="2" stroke-linecap="round"/>
   </g>
   <g fill="${cream}" stroke="${fur}" stroke-width="1.5"><ellipse cx="-21" cy="-1" rx="14" ry="8"/><ellipse cx="21" cy="-1" rx="14" ry="8"/></g>
   <path class="nap" d="M-31-91h11l-11 11h11m5-29h16l-16 15H1" stroke="#5274af" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`
 }
 room.innerHTML=`<svg viewBox="0 0 600 262" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="couch" x2="0" y2="1"><stop stop-color="#83bcff"/><stop offset="1" stop-color="#3675e6"/></linearGradient></defs>
 <rect x="362" y="12" width="157" height="110" rx="16" fill="#b9dfff" stroke="white" stroke-width="9"/>
 <circle cx="477" cy="44" r="17" fill="#ffda7f"/><path fill="white" d="M362 70q14-21 31-14c6-30 40-19 40 1q22-3 24 13Z"/>
 <path d="M440 11v110M362 81h157" stroke="white" stroke-width="7"/>
 <ellipse cx="296" cy="198" rx="289" ry="28" fill="#d8e7fc"/>
 <path d="M67 165v30m218-30v30" stroke="#70544c" stroke-width="15" stroke-linecap="round"/>
 <rect x="42" y="50" width="270" height="119" rx="34" fill="url(#couch)"/>
 <path d="M177 58v73" stroke="#5995ee" stroke-width="4"/>
 <rect x="218" y="66" width="69" height="67" rx="14" transform="rotate(12 252 100)" fill="#b4f0e2"/>
 <rect x="32" y="127" width="287" height="51" rx="17" fill="#275ac4"/><rect x="47" y="129" width="253" height="25" rx="12" fill="#97c6ff"/>
 <rect x="16" y="104" width="48" height="71" rx="18" fill="url(#couch)"/><rect x="287" y="104" width="48" height="71" rx="18" fill="url(#couch)"/>
 ${cat(130,132,1.06,1,'orange',0)}
 <path stroke="#aa6b49" stroke-width="14" stroke-linecap="round" d="M414 131l-9 66m143-66 9 66"/>
 <rect x="378" y="119" width="206" height="25" rx="12" fill="#c58254"/><rect x="378" y="115" width="206" height="17" rx="9" fill="#ffd397"/>
 ${cat(514,115,.92,-1,'grey',110)}
 <ellipse cx="300" cy="222" rx="181" ry="35" fill="#79cfc9"/><ellipse cx="300" cy="219" rx="181" ry="34" fill="#aff0e2"/><ellipse cx="300" cy="219" rx="158" ry="24" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="13 7"/>
 ${cat(265,225,1,1,'tuxedo',210)}
 <g class="mouseRun" transform="translate(492 245)">
  <ellipse rx="25" ry="3" fill="#343050" opacity=".14"/>
  <path class="mouseTail" d="M-15-9C-31 3-35-20-51-9" stroke="#d98991" fill="none" stroke-width="3" stroke-linecap="round"/>
  <g stroke="#bc6c79" stroke-width="4" stroke-linecap="round" fill="none">
   <path class="stride" d="M-12-9l-4 8h5M10-9l3 8h4"/>
   <path class="stride" stroke="#ffa6ab" d="M-12-9l3 8h5M10-9l-4 8h4"/>
  </g>
  <g class="mouseBody">
   <path d="M-20-10C-20-25 1-29 13-14L12-6Q-17 2-20-10" fill="#827789"/>
   <path d="M-11-6Q0-12 13-9L11-5Q-1-1-11-6" fill="#ffede1"/>
   <g class="sniffer">
    <circle cx="12" cy="-24" r="6" fill="#77667e"/>
    <path d="M1-7Q-1-26 12-23Q19-22 26-12Q24-2 1-7" fill="#998ba0"/>
    <path d="M6-9Q16-9 26-13Q24-2 6-6" fill="#ffede1"/>
    <circle cy="-23" r="9" fill="#998ba0"/><circle cy="-23" r="6" fill="#ffb3b9"/>
    <circle cx="15" cy="-16" r="3.5" fill="#261c31"/><circle cx="16" cy="-17" r="1.3" fill="white"/>
    <circle cx="26" cy="-12" r="3" fill="#bd5465"/>
   </g>
  </g>
 </g>
 </svg>`
 const mouse=room.querySelector('.mouseRun'),motion=matchMedia('(prefers-reduced-motion: no-preference)')
 const legs=mouse.querySelectorAll('.stride'),body=mouse.querySelector('.mouseBody'),nose=mouse.querySelector('.sniffer')
 let visible=false,frame
 function run(time){
  const right=time%8000<4000,t=time%4000
  const distance=t<800?208*(1-(1-t/800)**2):208+512*Math.min(1,Math.max(0,(t-1800)/1500))**1.35
  const x=right?distance-60:660-distance
  const y=238+19*Math.exp(-((x-300)**2)/13000)
  const phase=distance*Math.PI/26,step=Math.sin(phase)
  mouse.setAttribute('transform',`translate(${x} ${y}) scale(${right?1:-1} 1)`)
  legs.forEach((leg,i)=>{
   const dir=i?1:-1
   leg.setAttribute('transform',`translate(${dir*step*6} ${-Math.max(0,dir*Math.cos(phase))*3*step*step})`)
  })
  body.setAttribute('transform',`translate(0 ${-2.8*step*step})`)
  const sniff=t>800&&t<1800?Math.sin((t-800)*Math.PI/1000)**2:0
  nose.setAttribute('transform',`rotate(${-sniff*(24+7*Math.sin(t/50))} 3 -10)`)
  frame=requestAnimationFrame(run)
 }
 function syncMouse(){
  cancelAnimationFrame(frame)
  if(visible&&motion.matches)frame=requestAnimationFrame(run)
  else mouse.setAttribute('transform','translate(492 245)')
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncMouse()}).observe(room)
 motion.addEventListener('change',syncMouse)
 const measure=document.createElement('canvas').getContext('2d')
 const faces=room.querySelectorAll('.face')
 let timer
 function watch(input){
  const box=input.getBoundingClientRect(),style=getComputedStyle(input)
  measure.font=style.fontSize+' '+style.fontFamily
  const width=measure.measureText(input.value.slice(0,input.selectionStart)).width
  const x=box.left+Math.min(box.width-14,Math.max(14,14+width-input.scrollLeft))
  const y=box.top+box.height/2
  faces.forEach(face=>{
   const rect=face.closest('.tabby').getBoundingClientRect()
   const dx=x-rect.left-rect.width/2,dy=y-rect.top-rect.height/2
   const d=Math.max(60,Math.hypot(dx,dy))
   face.style.transform=`translate(${4*dx/d}px,${4*dy/d}px)`
   face.querySelector('.gaze').style.transform=`translate(${3*dx/d}px,${3*dy/d}px)`
  })
  room.classList.add('awake')
  clearTimeout(timer);timer=setTimeout(()=>room.classList.remove('awake'),2000)
 }
 for(const field of [form.elements.customer,form.elements.phone]){
  field.addEventListener('input',()=>watch(field))
 }
})()

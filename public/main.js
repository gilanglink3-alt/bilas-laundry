const menu=$('#menu')
if(menu){
 menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true')
 document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.setAttribute('aria-expanded','false')})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){menu.setAttribute('aria-expanded','false');menu.focus()}})
 document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu.setAttribute('aria-expanded','false')})
}
for(const a of document.querySelectorAll('[data-pickup]'))a.href=wa(businessWA,pickupText)
for(const a of document.querySelectorAll('[data-help]'))a.href=wa(businessWA,'Halo Bilas, saya belum menerima atau kehilangan kode nota. Nama saya: ')
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement&&!e.target.src.endsWith('logo.svg'))e.target.src='logo.svg'},true)
let rates=[],days=[]
function renderPrices(){
 const box=$('#prices');if(!box)return
 if(box.querySelector('article')){
  box.querySelectorAll('.price').forEach((el,i)=>el.innerHTML=priceLabel(i));return
 }
 box.innerHTML=items.map((it,ix)=>`<article class="price-card"><img src="asset/${it.photo}.webp" alt="" width="800" height="600"><div class="price-head"><h3>${it.name}</h3><small>per ${it.unit}</small></div><ul>${itemPlans[ix].map(i=>{
  const s=services[i]
  return `<li><strong>${s.treatment}</strong><span class="price">${priceLabel(i)}</span></li>`
 }).join('')}</ul><button class="primary" data-item="${ix}">Order ${it.name.toLowerCase()}</button></article>`).join('')
 setupSlides(box)
}
function priceLabel(i){
 const s=services[i]
 return (rates[i]?rupiah(rates[i]):'<small>Tanya via WA</small>')+`<small class="eta">± ${days[i]||s.days} hari</small>`
}
function setupSlides(box){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),stage=$('.showcase')
 const header=document.querySelector('header')
 const glass=()=>header.classList.toggle('glass',scrollY>8)
 addEventListener('scroll',glass,{passive:true});glass()
 let current=0,busy=false
 const slots=[-1,0,1].map(()=>{
  const fig=document.createElement('figure'),cap=document.createElement('figcaption'),media=document.createElement('div')
  media.className='media';cap.append(document.createElement('span'),document.createElement('small'))
  fig.append(cap,media);stage.append(fig);return {fig,cap,media}
 })
 async function show(){
  if(busy)return
  busy=true
  const frames=slots.map((slot,i)=>{
   const it=items[(current+i-1+items.length)%items.length],img=document.createElement('img')
   img.src=`asset/${it.photo}.webp`;img.width=600;img.height=500
   return {slot,it,img}
  })
  await Promise.allSettled(frames.map(f=>f.img.decode()))
  frames.forEach(({slot,it,img})=>{
   slot.cap.firstChild.textContent=it.name
   slot.cap.lastChild.textContent='per '+it.unit
   if(!img.naturalWidth)return
   const old=slot.media.lastChild
   slot.media.append(img)
   if(!old){img.animate([{opacity:0,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:600,easing:'cubic-bezier(.2,.8,.2,1)'})}
   else if(reduce.matches)old.remove()
   else{
    const fade=old.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.03)'}],{duration:700,easing:'ease-in-out',fill:'forwards'})
    fade.onfinish=()=>old.remove()
    img.animate([{opacity:0,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:700,easing:'cubic-bezier(.2,.8,.2,1)'})
   }
  })
  busy=false
 }
 show()
 const width=()=>box.children[1].offsetLeft-box.children[0].offsetLeft
 const index=()=>Math.round(box.scrollLeft/width())
 const end=()=>Math.round((box.scrollWidth-box.clientWidth)/width())
 function move(i){
  if(i>end()&&!reduce.matches){
   const fade=box.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards'})
   fade.onfinish=()=>{box.scrollLeft=0;fade.cancel();box.animate([{opacity:0},{opacity:1}],{duration:360})}
  }else box.scrollTo({left:(i>end()?0:i)*width(),behavior:reduce.matches?'instant':'smooth'})
 }
 let timer,heroTimer,holding=false
 const visible=new Set()
 function scheduleHero(){
  clearInterval(heroTimer)
  if(!reduce.matches&&!document.hidden&&visible.has(stage))heroTimer=setInterval(()=>{current=(current+1)%items.length;show()},2000)
 }
 function schedule(){
  clearTimeout(timer)
  if(reduce.matches||document.hidden||!visible.has(box))return
  timer=setTimeout(()=>{
   if(!holding&&!box.querySelector('button:focus-visible'))move(index()+1)
   schedule()
  },6000)
 }
 const dots=$('#dots')
 function mark(){
  const active=Math.max(0,Math.min(index(),dots.childElementCount-1))
  const old=dots.querySelector('[aria-current]'),next=dots.children[active]
  if(old!==next){old?.removeAttribute('aria-current');next?.setAttribute('aria-current','true')}
 }
 function layout(){
  const stops=end()+1
  if(dots.childElementCount!==stops){
   dots.replaceChildren()
   items.slice(0,stops).forEach((item,i)=>{
    const dot=document.createElement('button')
    dot.title=items.slice(i,i+items.length-stops+1).map(it=>it.name).join(', ')
    dot.setAttribute('aria-label','Tampilkan '+dot.title)
    dot.onclick=()=>{move(i);schedule()};dots.append(dot)
   })
  }
  mark()
 }
 new ResizeObserver(layout).observe(box);layout()
 box.onscroll=()=>{mark();schedule()}
 box.onpointerdown=()=>{holding=true}
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{if(holding){holding=false;schedule()}})
 reduce.onchange=()=>{scheduleHero();schedule()}
 document.addEventListener('visibilitychange',()=>{schedule();scheduleHero()})
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   e.isIntersecting?visible.add(e.target):visible.delete(e.target)
   if(e.target===stage)scheduleHero();else schedule()
  }
 },{threshold:.2})
 observer.observe(stage);observer.observe(box)
}
const form=$('#lookup'),out=$('#status')
let connection,stop=()=>{},serial=0
if(form){
 const showFromHash=()=>{const code=cleanCode(location.hash.slice(1));if(code){form[0].value=code;form.requestSubmit()}}
 form.onsubmit=async e=>{
  e.preventDefault();stop();const v=++serial,id=cleanCode(form[0].value)
  if(!codePattern.test(id)){out.textContent='Kode nota terdiri dari 8 huruf dan angka. Salin seluruh kode dari WhatsApp.';return}
  form[0].value=id;out.textContent='Mencari nota…'
  const failed=()=>{if(v===serial)out.textContent='Status belum bisa dimuat. Coba lagi atau hubungi Bilas di WhatsApp.'}
  const timeout=setTimeout(failed,12000)
  try{
   connection??=connect();const {f,db}=await connection;if(v!==serial)return
   stop=f.onSnapshot(f.doc(db,'tracking',id),{includeMetadataChanges:true},snap=>{
    if(v!==serial||snap.metadata.fromCache)return
    clearTimeout(timeout);const o=snap.data()
    if(!o){out.textContent='Nota belum ditemukan. Periksa kode atau tanyakan ke Bilas.';return}
    if(!services[o.service]||!Number.isInteger(o.step)){failed();return}
    const step=Math.max(0,Math.min(stages.length-1,o.step))
    const fmt=d=>d?new Date(d+'T12:00').toLocaleDateString('id-ID',{dateStyle:'long'}):''
    const due=fmt(o.due),pickup=fmt(o.pickup)
    const svc=services[o.service]
    out.innerHTML=`<div class="status-head"><img src="asset/${svc.photo}.webp" alt=""><div><small>Nota ${id}</small><h3>${svc.name}</h3></div></div>
    <p class="status-now">${stages[step]} <small>Tahap ${step+1} dari ${stages.length}</small></p>
    <ol class="progress">${stages.map((x,i)=>`<li ${i===step?'aria-current="step"':''} class="${i<step?'done':i===step?'now':''}">${x}</li>`).join('')}</ol>
    ${step<3&&due?`<p>Estimasi selesai: <b>${due}</b></p>`:''}${step<4&&pickup?`<p>Rencana diambil: ${pickup}</p>`:''}${step===3?'<p class="status-ready">Cucian sudah siap diambil. Tunjukkan kode nota ini saat mengambil.</p>':''}${step===4?'<p class="status-ready">Cucian sudah diambil. Terima kasih sudah memakai Bilas.</p>':''}<small>${o.updated?'Diperbarui '+new Date(o.updated).toLocaleString('id-ID'):''}</small>`
   },()=>{clearTimeout(timeout);failed()})
  }catch{clearTimeout(timeout);connection=null;failed()}
 }
 form[0].oninput=()=>{serial++;stop();out.textContent=''}
 addEventListener('hashchange',showFromHash);showFromHash()
}else if(location.hash.startsWith('#cek/'))location.replace('cek.html#'+cleanCode(location.hash.slice(5)))
async function profile(){
 connection??=connect();const {f,db}=await connection
 const info=(await f.getDoc(f.doc(db,'store','public'))).data()
 if(info){
  rates=services.map((s,i)=>Number(info.rates?.[i])||0)
  days=services.map((s,i)=>Number(info.days?.[i])||s.days)
 }
 renderPrices()
 const addr=$('#address'),hours=$('#hours')
 if(info?.address&&addr){addr.textContent=info.address;addr.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(info.address)}
 if(info?.hours&&hours)hours.textContent=info.hours
}
renderPrices();profile().catch(()=>{})
if($('#order')){
 const request=$('#request'),f=request.elements,error=$('#orderError')
 let category=''
 $('#orderNow').onclick=()=>{category='';$('#orderTitle span').textContent='laundry'}
 $('#prices').onclick=e=>{
  const button=e.target.closest('[data-item]');if(!button)return
  category=items[button.dataset.item].name
  $('#orderTitle span').textContent=category.toLowerCase()
  location.hash='order'
  $('#order').focus({preventScroll:true});$('#order').scrollIntoView()
 }
 request.oninput=()=>{error.textContent=''}
 request.onchange=()=>{$('#handoff').textContent=f.delivery.value==='pickup'?'Kirim alamat dan sepakati waktu jemput dengan admin lewat WhatsApp.':'Bawa cucian langsung ke gerai. Konfirmasi waktu kedatangan lewat WhatsApp.'}
 request.onsubmit=e=>{
  e.preventDefault()
  const phone=f.phone.value.replace(/[ ()-]/g,'').replace(/^(0|\+62)/,'62')
  const name=f.customer.value.trim()
  if(!name){error.textContent='Isi nama kamu dulu.';f.customer.focus();return}
  if(!/^628\d{8,11}$/.test(phone)){error.textContent='Periksa nomor WhatsApp. Gunakan awalan 08 atau +628.';f.phone.focus();return}
  const lines=['Halo Bilas, saya mau order laundry.',`Nama: ${name}`,`WhatsApp: ${phone}`]
  if(category)lines.push('Cucian: '+category)
  lines.push(f.delivery.value==='pickup'?'Saya ingin minta jemput. Kapan bisa dijemput?':'Saya akan antar sendiri ke gerai.')
  window.open(wa(businessWA,lines.join('\n')),'_blank','noopener')
 }
}

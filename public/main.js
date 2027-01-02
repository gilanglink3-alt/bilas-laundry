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
 let current=0
 const deck=items.map(it=>{
  const card=document.createElement('figure')
  card.innerHTML=`<figcaption>${it.name}<small>per ${it.unit}</small></figcaption><img src="asset/${it.photo}.webp" alt="" width="600" height="500">`
  stage.append(card);return card
 })
 function show(){
  deck.forEach((card,i)=>{
   const offset=(i-current+items.length+2)%items.length-2
   card.dataset.slot=Math.min(3,offset)
  })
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
    const ids=Array.isArray(o.services)&&o.services.length?o.services:[o.service]
    if(!ids.length||!ids.every(i=>Number.isInteger(i)&&services[i])||!Number.isInteger(o.step)){failed();return}
    const {flow:steps,step}=stageState({...o,services:ids})
    const fmt=d=>d?new Date(d+'T12:00').toLocaleDateString('id-ID',{dateStyle:'long'}):''
    const due=fmt(o.due),pickup=fmt(o.pickup),last=steps.length-1
    const total=Number.isSafeInteger(o.total)&&o.total>=0?rupiah(o.total):''
    const payment=o.paid===true?'':o.paid===false?`
     <div class="bill-summary">Belum lunas <strong>${total}</strong></div>
     <p>Bayar dengan tunai, QRIS, atau transfer bank.</p>`:
     `<p>Untuk cek pembayaran, <a href="${wa(businessWA,'Halo Bilas, berapa total dan bagaimana status pembayaran nota '+id+'?')}">hubungi Bilas</a>.</p>`
    const expanded=out.querySelector('details')?.open
    out.innerHTML=`<div class="status-head">Nota <b>${id}</b>${o.paid===true?'<span>Lunas</span>':''}</div>
    <ol class="progress" aria-label="Tahapan cucian">${steps.map((x,i)=>`<li ${i===step?'aria-current="step"':''} class="${i<step?'done':i===step?'now':''}">${x}${i===step?`<small>Tahap ${step+1} dari ${steps.length}</small>`:''}</li>`).join('')}</ol>
    ${payment?`<div class="bill-payment">${payment}</div>`:''}
    <details ${expanded?'open':''}><summary>Rincian cucian</summary><ul class="wash-list">${ids.map((i,index)=>{
     const s=services[i],qty=Array.isArray(o.quantities)&&o.quantities.length===ids.length?o.quantities[index]:null
     const amount=Number.isFinite(qty)&&qty>0?`<strong>${qty.toLocaleString('id-ID')} ${s.unit}</strong>`:''
     return `<li><b>${items[s.item].name}</b>${amount}<span>${s.treatment}</span></li>`
    }).join('')}</ul></details>
    ${step<last-1&&due?`<p>Estimasi selesai: <b>${due}</b></p>`:''}${step<last&&pickup?`<p>Jadwal ambil atau antar: ${pickup}</p>`:''}${step===last-1?'<p class="status-ready">Cucian sudah siap. Jika mengambil di gerai, tunjukkan kode nota ini. Untuk pesanan antar, tunggu kabar dari gerai.</p>':''}${step===last?'<p class="status-ready">Pesanan selesai. Terima kasih sudah memakai Bilas.</p>':''}<small>${o.updated?'Diperbarui '+new Date(o.updated).toLocaleString('id-ID'):''}</small>`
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
 const socials=$('#kontak .socials')
 if(socials)for(const [key,name] of Object.entries(socialNames)){
  const url=socialURL(key,info?.[key]);if(!url)continue
  const link=document.createElement('a'),icon=document.createElement('img')
  link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.title=name
  link.setAttribute('aria-label',`${name} Bilas Laundry`)
  icon.src=`asset/${key}.svg`;icon.alt='';icon.width=icon.height=22
  link.append(icon);socials.append(link)
 }
 if(info?.address&&addr){addr.textContent=info.address;addr.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(info.address)}
 if(info&&hours){
  const {closedDays,closedDates}=storeClosures(info)
  const text=info.hours||hours.textContent
  hours.textContent=closedDays.length||closedDates.length?text.replace(/\bsetiap hari\b[ ,:]*/i,'').trim():text
  const extra=[]
  if(closedDays.length)extra.push('Libur setiap '+closedDays.map(i=>weekNames[i]).join(', '))
  if(closedDates.length)extra.push('Libur tanggal '+closedDates.map(d=>new Date(d+'T12:00').toLocaleDateString('id-ID',{dateStyle:'medium'})).join(', '))
  for(const line of extra)hours.append(document.createElement('br'),line)
 }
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
 function clearError(){
  const field=request.querySelector('[aria-invalid]')
  if(field){field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby')}
  error.textContent=''
 }
 function invalid(field,message){
  field.after(error);error.textContent=message
  field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',error.id);field.focus()
 }
 request.oninput=e=>{if(e.target.hasAttribute('aria-invalid'))clearError()}
 request.onchange=()=>{$('#handoff').textContent=f.delivery.value==='pickup'?'Kirim alamat dan atur waktu jemput di WhatsApp':'Tanyakan jam buka gerai lewat WhatsApp sebelum berangkat'}
 request.onsubmit=e=>{
  e.preventDefault()
  const phone=f.phone.value.replace(/[ ()-]/g,'').replace(/^(0|\+62)/,'62')
  const name=f.customer.value.trim().replace(/[.\s…]+$/u,'')
  clearError()
  if(!name)return invalid(f.customer,'Isi nama kamu dulu')
  if(!/^628\d{8,11}$/.test(phone))return invalid(f.phone,'Masukkan nomor yang diawali 08 atau +628')
  const pickup=f.delivery.value==='pickup'
  const lines=['Halo Kak Bilas 👋',pickup?'Saya mau pesan laundry dengan layanan jemput':'Saya mau mengantar cucian langsung ke gerai','','*Nama:* '+name,'*WhatsApp:* +'+phone]
  if(category)lines.push('*Jenis cucian:* '+category)
  lines.push('',pickup?'Kapan cucian saya bisa dijemput, Kak? Saya bisa kirim lokasi di sini':'Hari ini gerainya buka sampai jam berapa, Kak?', '', 'Terima kasih 🙏')
  window.open(wa(businessWA,lines.join('\n')),'_blank','noopener')
 }
}

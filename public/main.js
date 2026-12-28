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
 box.innerHTML=items.map((it,ix)=>`<article class="price-card"><div class="price-head"><img src="asset/${it.photo}.webp" alt="" width="640" height="480" loading="lazy"><div><h3>${it.name}</h3><small>per ${it.unit}</small></div></div><ul>${itemPlans[ix].map(i=>{
  const s=services[i],price=Number(rates[i])||0,d=Number(days[i])||s.days
  return `<li><div><strong>${s.treatment}${s.express?' <em>Ekspres</em>':''}</strong><small>${s.info}</small></div><span class="price">${price?rupiah(price)+`<small>per ${s.unit}</small>`:'<small>Tanya via WA</small>'}<small class="eta">± ${d} hari</small></span></li>`
 }).join('')}</ul></article>`).join('')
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
    out.innerHTML=`<div class="status-head"><small>Kode nota ${id}</small><h3>${services[o.service].name}</h3><p class="status-now">Status sekarang: <b>${stages[step]}</b></p></div><ol class="progress">${stages.map((x,i)=>`<li class="${i<step?'done':i===step?'now':''}">${x}${i<step?' ✓':i===step?' · sekarang':''}</li>`).join('')}</ol>${step<3&&due?`<p>Estimasi selesai: <b>${due}</b></p>`:''}${step<3&&pickup?`<p>Rencana diambil: ${pickup}</p>`:''}${step===3?'<p class="status-ready">Cucian sudah siap diambil. Tunjukkan kode nota ini saat mengambil.</p>':''}${step===4?'<p class="status-ready">Cucian sudah diambil. Terima kasih sudah memakai Bilas.</p>':''}<small>${o.updated?'Diperbarui '+new Date(o.updated).toLocaleString('id-ID'):''}</small>`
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

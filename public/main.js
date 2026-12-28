const booking=$('#booking'), fields=booking.elements, menu=$('#menu')
menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.setAttribute('aria-expanded','false')})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){menu.setAttribute('aria-expanded','false');menu.focus()}})
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu.setAttribute('aria-expanded','false')})
let rates=[],durations=[],selectedItem=0,day=null
const cart=new Map(),basket=$('#basket')
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement&&!e.target.src.endsWith('logo.svg'))e.target.src='logo.svg'},true)
$('#items').innerHTML=items.map((it,i)=>`<button data-item="${i}"><img alt="" src="asset/${it.photo}.webp"><strong>${it.name}</strong></button>`).join('')
$('#items').onclick=e=>{const btn=e.target.closest('button');if(btn){selectedItem=Number(btn.dataset.item);renderSteps();$('#treatments').scrollIntoView({block:'nearest'})}}
function estimate(){
 let total=0,complete=true
 for(const [,{service,qty}] of cart){if(!rates[service]||!Number(qty))complete=false;else total+=rates[service]*Number(qty)}
 $('#estimate').textContent=!cart.size?'Pilih barang dan perlakuannya dulu.':complete?'Perkiraan total '+rupiah(total):'Konfirmasi berat dan tarif lewat WhatsApp.'
 $('#sent').hidden=true;$('#send').disabled=!cart.size
}
function renderSteps(){
 const it=items[selectedItem],chosen=cart.get(selectedItem)
 for(const btn of $('#items').children)btn.setAttribute('aria-pressed',Number(btn.dataset.item)===selectedItem)
 $('#stepName').textContent=it.name
 $('#stepHint').textContent=chosen?'Sedang dipilih: '+services[chosen.service].treatment:'Pilih satu perlakuan untuk '+it.name.toLowerCase()
 $('#treatments').innerHTML=itemPlans[selectedItem].map(i=>{
  const s=services[i],on=chosen?.service===i,dur=durations[i],price=rates[i]
  return `<button data-service="${i}" aria-pressed="${on}"><span class="tick" aria-hidden="true"></span><div><strong>${s.treatment}${s.express?' <em>Ekspres</em>':''}</strong><p>${s.info}</p><small>${price?rupiah(price)+' / '+s.unit:'Tarif / '+s.unit}${dur?' · '+dur:''}</small></div></button>`
 }).join('')
 estimate()
}
$('#treatments').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return
 const service=Number(btn.dataset.service),prev=cart.get(selectedItem)
 cart.set(selectedItem,{service,qty:prev?.qty??(services[service].unit==='kg'?'':'1')})
 renderCart();$(`[data-service="${service}"]`).focus({preventScroll:true})
}
function renderCart(){
 $('#cart').replaceChildren()
 for(const [item,{service,qty}] of cart){
  const s=services[service],kg=s.unit==='kg',row=document.createElement('div');row.className='item'
  row.innerHTML=`<div class="row"><strong>${items[item].name} · ${s.treatment}</strong><button aria-label="Hapus ${s.name}">Hapus</button></div><div class="row"><small>${kg?'Perkiraan kg':s.unit}</small><div class="qty"><button aria-label="Kurangi ${s.name}">−</button><input form="booking" aria-label="Jumlah ${s.name}" type="number" inputmode="${kg?'decimal':'numeric'}" step="${kg?0.01:1}" min="${kg?0.01:1}" max="999" ${kg?'':'required'} placeholder="Nanti"><button aria-label="Tambah ${s.name}">+</button></div></div>`
  const input=row.querySelector('input'),[del,minus,plus]=row.querySelectorAll('button');input.value=qty
  input.oninput=()=>{cart.get(item).qty=input.value;estimate()}
  for(const [btn,inc] of [[minus,-1],[plus,1]])btn.onclick=()=>{const next=Math.round((Number(input.value)+inc)*100)/100;input.value=next<=0&&kg?'':Math.min(999,Math.max(1,next));input.oninput()}
  del.onclick=()=>{cart.delete(item);renderCart()};$('#cart').append(row)
 }
 basket.textContent=`Lihat pesanan · ${cart.size} barang →`;renderSteps();toggleBasket()
}
function toggleBasket(){const box=$('#layanan').getBoundingClientRect();basket.hidden=!cart.size||box.bottom<120||box.top>innerHeight*.8||$('#pesan').getBoundingClientRect().top<innerHeight*.78}
addEventListener('scroll',toggleBasket,{passive:true});addEventListener('resize',toggleBasket)
renderCart()
const dialog=$('#calendar'),local=d=>d.toLocaleDateString('id-ID',{dateStyle:'full'})
function date(offset=0){const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()+offset,12)}
let month=date();month.setDate(1)
function choose(d){
 day=d;$('#sent').hidden=true;$('#resetDate').hidden=!day
 $('#quick').innerHTML=['Hari ini','Besok','Lusa'].map((label,i)=>`<button type="button" data-offset="${i}" aria-pressed="${+day===+date(i)}">${label}<small>${date(i).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</small></button>`).join('')
 $('#custom').textContent=d?local(d):'Pilih tanggal lain';dialog.close()
}
function calendar(){
 const y=month.getFullYear(),m=month.getMonth();$('#month').textContent=month.toLocaleDateString('id-ID',{month:'long',year:'numeric'})
 $('#prev').disabled=month<=date();$('#days').innerHTML='Sen Sel Rab Kam Jum Sab Min'.split(' ').map(x=>`<small>${x}</small>`).join('')
 for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
  const d=new Date(y,m,i,12),btn=document.createElement('button');btn.textContent=i;btn.disabled=d<date();btn.setAttribute('aria-label',local(d));btn.setAttribute('aria-pressed',+d===+day);if(i===1)btn.style.gridColumnStart=(d.getDay()+6)%7+1;btn.onclick=()=>choose(d);$('#days').append(btn)
 }
}
$('#quick').onclick=e=>{const btn=e.target.closest('button');if(btn)choose(date(+btn.dataset.offset))}
$('#custom').onclick=()=>{month=new Date(day||date());month.setDate(1);calendar();dialog.showModal()}
$('#prev').onclick=()=>{month.setMonth(month.getMonth()-1);calendar()};$('#next').onclick=()=>{month.setMonth(month.getMonth()+1);calendar()}
$('#resetDate').onclick=()=>choose(null);$('#cancel').onclick=()=>dialog.close();choose(null)
booking.onsubmit=e=>{
 e.preventDefault();if(!cart.size)return
 if(day&&day<date()){choose(null);$('#custom').click();return}
 const lines=Array.from(cart,([item,{service,qty}])=>`• ${services[service].name}: ${qty?qty+' '+services[service].unit:'timbang di gerai'}`)
 const text=[`Halo Bilas, saya ${fields.customer.value.trim()}. Saya mau pesan:`,...lines,day&&'Rencana datang: '+local(day),fields.memo.value.trim()&&'Catatan: '+fields.memo.value.trim(),'Boleh konfirmasi tarif, lokasi, dan jadwal selesai?'].filter(Boolean).join('\n')
 const url=wa(businessWA,text);$('#retry').href=url;$('#sent').hidden=false;window.open(url,'_blank','noopener')
}
booking.addEventListener('input',()=>$('#sent').hidden=true)
const form=$('#lookup'),out=$('#status')
let connection,stop=()=>{},serial=0
form.onsubmit=async e=>{
 e.preventDefault();stop();const v=++serial,id=form[0].value.replace(/\s/g,'').toUpperCase()
 if(!/^[0-9A-F]{24}$/.test(id)){out.textContent='Kode nota terdiri dari 24 karakter. Salin seluruh kode dari WhatsApp.';return}
 out.textContent='Mencari nota…'
 const failed=()=>{if(v===serial)out.textContent='Status belum bisa dimuat. Coba lagi atau hubungi Bilas di WhatsApp.'}
 const timeout=setTimeout(failed,12000)
 try{
  connection??=connect();const {f,db}=await connection;if(v!==serial)return
  stop=f.onSnapshot(f.doc(db,'tracking',id),{includeMetadataChanges:true},snap=>{
   if(v!==serial||snap.metadata.fromCache)return
   clearTimeout(timeout);const o=snap.data()
   if(!o){out.textContent='Nota belum ditemukan. Periksa kode atau tanyakan ke Bilas.';return}
   const states=steps(o.service)
   if(!services[o.service]||!Number.isInteger(o.step)||!states[o.step])return failed()
   out.innerHTML=`<h3>${services[o.service].name} · ${states[o.step]}</h3><ol>${states.map((s,i)=>`<li class="${i<=o.step?'done':''}">${s}${i<o.step?' ✓':i===o.step?' (sekarang)':''}</li>`).join('')}</ol><p id="eta"></p><small>Diperbarui ${new Date(o.updated).toLocaleString('id-ID')}</small>`
   if(o.due&&o.step<states.length-2)$('#eta').textContent='Perkiraan selesai: '+new Date(o.due+'T12:00').toLocaleDateString('id-ID',{dateStyle:'long'})
  },()=>{clearTimeout(timeout);failed()})
 }catch{clearTimeout(timeout);connection=null;failed()}
}
form[0].oninput=()=>{serial++;stop();out.textContent=''}
function link(){
 if(location.hash.startsWith('#cek/')){form[0].value=location.hash.slice(5);form.requestSubmit();$('#cek').scrollIntoView()}
 else if(location.hash==='#cek')form[0].focus({preventScroll:true})
}
addEventListener('hashchange',link);link()
async function profile(){
 connection??=connect();const {f,db}=await connection
 const info=(await f.getDoc(f.doc(db,'store','public'))).data();if(!info)return
 rates=services.map((s,i)=>Number(info.rates?.[i])||0);durations=info.durations||[];renderSteps()
 if(info.address){$('#address').textContent=info.address;$('#address').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(info.address)}
 if(info.hours)$('#hours').textContent=info.hours
}
profile().catch(()=>{})
